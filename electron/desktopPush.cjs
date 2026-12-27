// Notifications while Zam is quit, on the desktop. Linux: a UnifiedPush
// distributor (unifiedPush.cjs) starts `zam --push-wake` for each push, and
// pushWake.cjs shows it.
//
// The choice and the registration live here, in userData, because a push can
// start Zam with no page to ask. The page registers the Matrix pusher for
// whatever endpoint this reports (src/lib/push.ts).

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createUnifiedPush } = require("./unifiedPush.cjs");

const PUSH_WAKE_FLAG = "--push-wake";
// Under the app id, so a Flatpak may own it and export its service file
// (flatpak/moe.crafty.matrix.UnifiedPush.service).
const SERVICE_NAME = "moe.crafty.matrix.UnifiedPush";
const STATE_FILE = "desktop-push.json";

// For push servers without a Matrix gateway of their own. Mirrors
// FALLBACK_GATEWAY in UnifiedPushService.java.
const FALLBACK_GATEWAY =
    "https://matrix.gateway.unifiedpush.org/_matrix/push/v1/notify";
const DISCOVERY_TIMEOUT_MS = 5000;

/** One argument of a D-Bus service file's Exec line: shell quoting, then the
 *  key file's own backslash escaping. */
function quoteServiceArg(arg) {
    return `'${arg.replace(/'/g, "'\\''")}'`.replace(/\\/g, "\\\\");
}

function serviceFile(command) {
    return [
        "[D-BUS Service]",
        `Name=${SERVICE_NAME}`,
        `Exec=${[...command, PUSH_WAKE_FLAG].map(quoteServiceArg).join(" ")}`,
        "",
    ].join("\n");
}

/**
 * The Matrix gateway to pair with an endpoint: the push server's own when it
 * says it has one (ntfy does), else the public one. Mirrors
 * UnifiedPushService.discoverGateway on Android.
 */
async function discoverGateway(endpoint, fetchFn) {
    try {
        const candidate = `${new URL(endpoint).origin}/_matrix/push/v1/notify`;
        const res = await fetchFn(candidate, {
            redirect: "manual",
            signal: AbortSignal.timeout(DISCOVERY_TIMEOUT_MS),
        });
        if (res.status === 200) {
            const body = await res.json();
            if (body?.unifiedpush?.gateway === "matrix") return candidate;
        }
    } catch {
        // Unreachable, a redirect, not JSON: it has no gateway.
    }
    return FALLBACK_GATEWAY;
}

/**
 * @param {object} deps
 * @param {import("electron").App} deps.app
 * @param {boolean} deps.inFlatpak
 * @param {typeof fetch} deps.fetch
 * @param {(status: object) => void} deps.onStatus the registration changed
 * @param {(message: Buffer) => void} deps.onMessage
 * @param {NodeJS.ProcessEnv} [deps.env]
 * @param {NodeJS.Platform} [deps.platform]
 * @param {typeof createUnifiedPush} [deps.createConnector]
 */
function createDesktopPush({
    app,
    inFlatpak,
    fetch: fetchFn,
    onStatus,
    onMessage,
    env = process.env,
    platform = process.platform,
    createConnector = createUnifiedPush,
}) {
    const supported = platform === "linux";
    const statePath = () => path.join(app.getPath("userData"), STATE_FILE);
    let state = {};
    try {
        const saved = JSON.parse(fs.readFileSync(statePath(), "utf8"));
        if (saved && typeof saved === "object") state = saved;
    } catch {
        // Never switched on.
    }
    let error = null;
    let distributors = [];
    // setEnabled and start run one at a time.
    let queue = Promise.resolve();
    const serial = (fn) => (queue = queue.catch(() => {}).then(fn));

    function save(changes) {
        state = { ...state, ...changes };
        fs.writeFileSync(statePath(), JSON.stringify(state), { mode: 0o600 });
    }

    const status = () => ({
        enabled: !!state.enabled,
        distributor: state.distributor ?? null,
        distributors,
        endpoint: state.enabled ? (state.endpoint ?? null) : null,
        gateway: state.enabled ? (state.gateway ?? null) : null,
        error,
    });
    const changed = () => onStatus(status());

    const connector = supported
        ? createConnector({
              serviceName: SERVICE_NAME,
              onMessage: (token, message) => {
                  if (state.enabled && token === state.token)
                      onMessage(message);
              },
              onEndpoint: (token, endpoint) => {
                  if (token === state.token) void takeEndpoint(token, endpoint);
              },
              onUnregistered: (token) => {
                  if (!state.enabled || token !== state.token) return;
                  save({ endpoint: null, gateway: null });
                  error = "UNREGISTERED";
                  changed();
              },
          })
        : null;

    async function takeEndpoint(token, endpoint) {
        if (!/^https?:\/\//.test(endpoint)) return;
        const gateway = await discoverGateway(endpoint, fetchFn);
        // Switched off or re-registered meanwhile.
        if (!state.enabled || token !== state.token) return;
        error = null;
        save({ endpoint, gateway });
        changed();
    }

    // The file D-Bus starts Zam from. A Flatpak ships its own.
    const servicePath = () =>
        path.join(
            env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share"),
            "dbus-1",
            "services",
            `${SERVICE_NAME}.service`,
        );
    async function writeServiceFile() {
        if (inFlatpak) return;
        // An AppImage runs from a temporary mount; APPIMAGE is the file itself.
        const exe = env.APPIMAGE || app.getPath("exe");
        const text = serviceFile(
            app.isPackaged ? [exe] : [exe, app.getAppPath()],
        );
        const file = servicePath();
        try {
            if (fs.readFileSync(file, "utf8") === text) return;
        } catch {
            // Not there yet.
        }
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
        await connector.reloadServices().catch(() => {});
    }

    async function register() {
        error = null;
        try {
            // Before registering: the distributor drops apps D-Bus can't start.
            await writeServiceFile();
            await connector.claimName();
            distributors = await connector.distributors();
            const wanted = distributors.some(
                (d) => d.name === state.distributor,
            )
                ? state.distributor
                : distributors[0]?.name;
            if (!wanted) {
                error = "NO_DISTRIBUTOR";
                return;
            }
            // Another distributor is another registration.
            if (wanted !== state.distributor || !state.token)
                save({
                    distributor: wanted,
                    token: crypto.randomUUID(),
                    endpoint: null,
                    gateway: null,
                });
            await connector.register(wanted, state.token, "Zam");
        } catch (err) {
            console.error("[push] registration failed:", err);
            error = err.reason || "FAILED";
        }
    }

    async function unregister() {
        const { distributor, token } = state;
        save({
            enabled: false,
            token: null,
            endpoint: null,
            gateway: null,
        });
        error = null;
        try {
            if (distributor && token)
                await connector.unregister(distributor, token);
            await connector.releaseName();
        } catch (err) {
            // The distributor drops it itself once D-Bus can't start us.
            console.warn("[push] could not unregister:", err);
        }
        if (!inFlatpak) fs.rmSync(servicePath(), { force: true });
    }

    return {
        /** What Settings shows, with the distributor list read anew. */
        async info() {
            if (supported) {
                try {
                    distributors = await connector.distributors();
                } catch (err) {
                    console.warn("[push] no session bus:", err);
                }
            }
            return status();
        },
        /** Every normal start: take the name and register again. */
        start() {
            if (!supported || !state.enabled) return Promise.resolve();
            return serial(async () => {
                await register();
                changed();
            });
        },
        /** A push started this process: only take delivery. */
        async listen() {
            if (!supported || !state.enabled) return false;
            await connector.claimName();
            return true;
        },
        setEnabled(enabled, distributor) {
            if (!supported) return Promise.resolve(status());
            return serial(async () => {
                if (enabled) {
                    if (
                        state.enabled &&
                        distributor &&
                        distributor !== state.distributor
                    )
                        await unregister();
                    save({
                        enabled: true,
                        ...(distributor ? { distributor } : {}),
                    });
                    await register();
                } else if (state.enabled) await unregister();
                changed();
                return status();
            });
        },
        status,
        close: () => connector?.close(),
    };
}

module.exports = {
    createDesktopPush,
    discoverGateway,
    serviceFile,
    FALLBACK_GATEWAY,
    PUSH_WAKE_FLAG,
    SERVICE_NAME,
};
