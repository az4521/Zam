// Notifications while Zam is quit, on Windows. Our helper,
// native/push-wake/zam-push.exe, keeps running and waits for pushes from the
// Windows Push Notification Services (WNS). It hands each to the running Zam
// over a named pipe, or starts `Zam --push-wake` first, and pushWake.cjs shows
// it.
//
// Same interface as desktopPush.cjs, which is the Linux side. The Matrix
// gateway is the project's Sygnal (sygnal/zam_wns_pushkin.py), which the page
// knows, so none is reported here.

const { execFile, spawn } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const net = require("net");
const path = require("path");
const { PUSH_WAKE_FLAG } = require("./desktopPush.cjs");

const STATE_FILE = "desktop-push.json";
const HELPER = "zam-push.exe";
// The enterprise application of the Entra app whose secret the pushkin holds.
// Not a secret itself.
const REMOTE_ID = "662663db-01dd-47e1-af4f-b097f27e9de2";
// Channels last 30 days, and Zam can stay open longer than that.
const RENEW_MS = 24 * 60 * 60_000;
const HELPER_TIMEOUT_MS = 60_000;
const RETEXT_TIMEOUT_MS = 5_000;
// WNS carries at most 5000 bytes.
const MAX_PUSH_BYTES = 16 * 1024;

/** One argument of a Windows command line (CommandLineToArgvW's rules). */
function quoteArg(arg) {
    return `"${arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, "$1$1")}"`;
}

/** Per profile, so a development build does not take a release's pushes. */
function pipeName(userData) {
    const id = crypto.createHash("sha256").update(userData).digest("hex");
    return `zam-push-${id.slice(0, 24)}`;
}

function runFile(file, args, timeout) {
    return new Promise((resolve) => {
        execFile(file, args, { timeout, windowsHide: true }, (err, stdout) =>
            resolve({ err, stdout: String(stdout || "") }),
        );
    });
}

/** The process that waits for pushes. It outlives Zam, and a second one for the
 *  same pipe leaves at once. */
function startListener(file, pipe) {
    const child = spawn(file, ["listen", pipe], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
        cwd: process.env.SystemRoot,
    });
    child.on("error", (err) => console.warn("[push] listener:", err));
    child.unref();
}

/**
 * @param {object} deps
 * @param {import("electron").App} deps.app
 * @param {(status: object) => void} deps.onStatus the registration changed
 * @param {(message: Buffer) => void} deps.onMessage
 * @param {(args: string[]) => Promise<{ err: Error | null, stdout: string }>}
 *   [deps.runHelper]
 * @param {(pipe: string) => void} [deps.runListener]
 */
function createWindowsPush({
    app,
    onStatus,
    onMessage,
    runHelper = (args) => runFile(helperPath(app), args, HELPER_TIMEOUT_MS),
    runListener = (name) => startListener(helperPath(app), name),
}) {
    const userData = app.getPath("userData");
    const statePath = path.join(userData, STATE_FILE);
    const pipe = pipeName(userData);
    let state = {};
    try {
        const saved = JSON.parse(fs.readFileSync(statePath, "utf8"));
        if (saved && typeof saved === "object") state = saved;
    } catch {
        // First start.
    }
    // On until the user switches it off. A development build would leave a
    // registration behind that starts it.
    const isOn = () => state.enabled ?? app.isPackaged;
    let error = null;
    let server = null;
    let renewTimer = null;
    // setEnabled, start and the renewals run one at a time.
    let queue = Promise.resolve();
    const serial = (fn) => (queue = queue.catch(() => {}).then(fn));

    function save(changes) {
        state = { ...state, ...changes };
        fs.writeFileSync(statePath, JSON.stringify(state), { mode: 0o600 });
    }
    const status = () => ({
        enabled: isOn(),
        distributor: null,
        distributors: [],
        endpoint: state.enabled ? (state.endpoint ?? null) : null,
        gateway: null,
        error,
    });
    const changed = () => onStatus(status());

    /** Take pushes from the helper. One connection is one push. */
    function listen() {
        if (server) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const s = net.createServer((socket) => {
                const chunks = [];
                let size = 0;
                socket.on("error", () => {});
                socket.on("data", (chunk) => {
                    size += chunk.length;
                    if (size > MAX_PUSH_BYTES) socket.destroy();
                    else chunks.push(chunk);
                });
                socket.on("end", () => {
                    socket.end();
                    if (size && size <= MAX_PUSH_BYTES)
                        onMessage(Buffer.concat(chunks));
                });
            });
            s.once("error", reject);
            s.listen(`\\\\.\\pipe\\${pipe}`, () => {
                s.off("error", reject);
                s.on("error", (err) => console.warn("[push] pipe:", err));
                server = s;
                resolve();
            });
        });
    }

    async function requestChannel() {
        const command = [
            app.getPath("exe"),
            ...(app.isPackaged ? [] : [app.getAppPath()]),
        ].map(quoteArg);
        const { err, stdout } = await runHelper([
            "register",
            pipe,
            REMOTE_ID,
            [...command, PUSH_WAKE_FLAG].join(" "),
            // Have the listener back after a restart of the PC, too.
            ...(app.isPackaged ? ["login"] : []),
        ]);
        try {
            return JSON.parse(stdout);
        } catch {
            throw err || new Error("the push helper said nothing");
        }
    }

    async function register() {
        error = null;
        try {
            await listen();
            const result = await requestChannel();
            if (typeof result.uri === "string") {
                save({ endpoint: result.uri });
            } else {
                console.error("[push] no channel:", result);
                error = result.error || "FAILED";
            }
        } catch (err) {
            console.error("[push] registration failed:", err);
            error = "FAILED";
        }
        // Also after a failure: offline, say, the channel we have still works.
        if (state.endpoint) runListener(pipe);
    }

    function renewDaily() {
        clearInterval(renewTimer);
        renewTimer = setInterval(() => {
            void serial(async () => {
                if (!state.enabled) return;
                await register();
                changed();
            });
        }, RENEW_MS);
        renewTimer.unref?.();
    }

    return {
        info: async () => status(),
        /** Every normal start: a fresh channel, as Microsoft asks for. */
        start() {
            if (!state.enabled) return Promise.resolve();
            renewDaily();
            return serial(async () => {
                await register();
                changed();
            });
        },
        /** An account is signed in with notifications on: set up what being on
         *  by default takes. */
        signedIn() {
            return serial(async () => {
                if (!isOn() || state.endpoint) return;
                if (!state.enabled) save({ enabled: true });
                await register();
                renewDaily();
                changed();
            });
        },
        /** A push started this process: only take delivery. */
        async listen() {
            if (!state.enabled) return false;
            await listen();
            return true;
        },
        setEnabled(enabled) {
            return serial(async () => {
                if (enabled) {
                    save({ enabled: true });
                    await register();
                    renewDaily();
                } else if (isOn()) {
                    clearInterval(renewTimer);
                    save({ enabled: false, endpoint: null });
                    error = null;
                    const { err } = await runHelper(["unregister", pipe]);
                    // It forgets how to start Zam before anything can fail.
                    if (err) console.warn("[push] could not unregister:", err);
                }
                changed();
                return status();
            });
        },
        status,
        close() {
            clearInterval(renewTimer);
            server?.close();
            server = null;
        },
    };
}

function helperPath(app) {
    return app.isPackaged
        ? path.join(process.resourcesPath, HELPER)
        : path.join(__dirname, "..", "native", "push-wake", "build", HELPER);
}

/** Set {more} in a toast that is up (wakeToast.cjs), keeping what is being typed
 *  into it. Resolves to whether it worked. The text goes over stdin: other
 *  programs can read a command line. */
function setToastText(app, { appId, tag, group, text }) {
    return new Promise((resolve) => {
        const child = execFile(
            helperPath(app),
            ["retext", appId, tag, group],
            { timeout: RETEXT_TIMEOUT_MS, windowsHide: true },
            (err) => resolve(!err),
        );
        // Not started, or gone already: the callback above has the outcome.
        child.stdin?.on("error", () => {});
        child.stdin?.end(text);
    });
}

module.exports = { createWindowsPush, pipeName, quoteArg, setToastText };
