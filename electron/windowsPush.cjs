// Notifications while Zam is quit, on Windows. The Windows Push Notification
// Services (WNS) start our helper, native/push-wake/zam-push.exe, for each
// push. It hands the push to the running Zam over a named pipe, or starts
// `Zam --push-wake` first, and pushWake.cjs shows it.
//
// Same interface as desktopPush.cjs, which is the Linux side. The Matrix
// gateway is the project's Sygnal (sygnal/zam_wns_pushkin.py), which the page
// knows, so none is reported here.

const { execFile } = require("child_process");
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
// CO_E_SERVER_EXEC_FAILURE: Windows' own push process crashed as it started,
// which it now and then does. The next try starts it anew.
const SERVER_CRASHED = "0x80080005";
// With nothing registered, Windows' push process leaves about 5 s later, even
// if something registers meanwhile, and pushes then go nowhere.
const SETTLE_MS = 7000;
// WNS carries at most 5000 bytes.
const MAX_PUSH_BYTES = 16 * 1024;

// The Windows App Runtime, which most PCs lack in the form an unpackaged app
// needs. Pinned: this file and no other is run.
const RUNTIME_URL =
    "https://download.microsoft.com/download/712421b4-6f72-47fc-acb8-2ebf030b2260/WindowsAppRuntimeInstall-x64.exe";
const RUNTIME_SHA256 =
    "b8cda840267ab72797f654f801f9a064ab6d9e508cedee3df79f772f104db6d6";
const RUNTIME_TIMEOUT_MS = 10 * 60_000;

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

/** Download the runtime's installer, check it and run it. */
async function installRuntime({ dir, fetch: fetchFn, run = runFile }) {
    const res = await fetchFn(RUNTIME_URL, {
        signal: AbortSignal.timeout(RUNTIME_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`runtime download: HTTP ${res.status}`);
    fs.mkdirSync(dir, { recursive: true });
    // A folder of its own: an installer loads DLLs from beside itself.
    const own = fs.mkdtempSync(path.join(dir, "zam-runtime-"));
    const file = path.join(own, "WindowsAppRuntimeInstall-x64.exe");
    try {
        const hash = crypto.createHash("sha256");
        const out = await fs.promises.open(file, "wx");
        try {
            for await (const chunk of res.body) {
                hash.update(chunk);
                await out.writeFile(chunk);
            }
        } finally {
            await out.close();
        }
        if (hash.digest("hex") !== RUNTIME_SHA256)
            throw new Error("runtime download: wrong checksum");
        const { err } = await run(file, ["--quiet"], RUNTIME_TIMEOUT_MS);
        if (err) throw err;
    } finally {
        fs.rmSync(own, { recursive: true, force: true });
    }
}

/**
 * @param {object} deps
 * @param {import("electron").App} deps.app
 * @param {typeof fetch} deps.fetch
 * @param {(status: object) => void} deps.onStatus the registration changed
 * @param {(message: Buffer) => void} deps.onMessage
 * @param {(args: string[]) => Promise<{ err: Error | null, stdout: string }>}
 *   [deps.runHelper]
 * @param {() => Promise<void>} [deps.install]
 * @param {number} [deps.settleMs]
 */
function createWindowsPush({
    app,
    fetch: fetchFn,
    onStatus,
    onMessage,
    runHelper = (args) => runFile(helperPath(app), args, HELPER_TIMEOUT_MS),
    install = () =>
        installRuntime({ dir: app.getPath("temp"), fetch: fetchFn }),
    settleMs = SETTLE_MS,
}) {
    const userData = app.getPath("userData");
    const statePath = path.join(userData, STATE_FILE);
    const pipe = pipeName(userData);
    let state = {};
    try {
        const saved = JSON.parse(fs.readFileSync(statePath, "utf8"));
        if (saved && typeof saved === "object") state = saved;
    } catch {
        // Never switched on.
    }
    let error = null;
    let installing = false;
    let server = null;
    let renewTimer = null;
    let unregisteredAt = -Infinity;
    // setEnabled, start and the renewals run one at a time.
    let queue = Promise.resolve();
    const serial = (fn) => (queue = queue.catch(() => {}).then(fn));

    function save(changes) {
        state = { ...state, ...changes };
        fs.writeFileSync(statePath, JSON.stringify(state), { mode: 0o600 });
    }
    const status = () => ({
        enabled: !!state.enabled,
        distributor: null,
        distributors: [],
        endpoint: state.enabled ? (state.endpoint ?? null) : null,
        gateway: null,
        installing,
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

    async function helper(args) {
        const result = await runHelper(args);
        return result.stdout.includes(SERVER_CRASHED)
            ? runHelper(args)
            : result;
    }

    async function requestChannel() {
        const command = [
            app.getPath("exe"),
            ...(app.isPackaged ? [] : [app.getAppPath()]),
        ].map(quoteArg);
        const { err, stdout } = await helper([
            "register",
            REMOTE_ID,
            pipe,
            [...command, PUSH_WAKE_FLAG].join(" "),
        ]);
        try {
            return JSON.parse(stdout);
        } catch {
            throw err || new Error("the push helper said nothing");
        }
    }

    /** @param {boolean} mayInstall the user just switched this on */
    async function register(mayInstall) {
        error = null;
        try {
            await listen();
            const settle = unregisteredAt + settleMs - Date.now();
            if (settle > 0) await new Promise((r) => setTimeout(r, settle));
            let result = await requestChannel();
            if (result.error === "NO_RUNTIME" && mayInstall) {
                installing = true;
                changed();
                try {
                    await install();
                } finally {
                    installing = false;
                }
                result = await requestChannel();
            }
            if (typeof result.uri === "string") {
                save({ endpoint: result.uri });
                return;
            }
            console.error("[push] no channel:", result);
            error = result.error || "FAILED";
            // Offline, say: the channel we have still works.
        } catch (err) {
            console.error("[push] registration failed:", err);
            error = "FAILED";
        }
    }

    function renewDaily() {
        clearInterval(renewTimer);
        renewTimer = setInterval(() => {
            void serial(async () => {
                if (!state.enabled) return;
                await register(false);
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
                await register(false);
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
                    await register(true);
                    renewDaily();
                } else if (state.enabled) {
                    clearInterval(renewTimer);
                    save({ enabled: false, endpoint: null });
                    error = null;
                    const { err } = await helper(["unregister"]);
                    unregisteredAt = Date.now();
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

module.exports = { createWindowsPush, installRuntime, pipeName, quoteArg };
