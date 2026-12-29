// Notifications while Zam is quit, on the desktop. Linux: a UnifiedPush
// distributor (unifiedPush.cjs) starts `zam --push-wake` for each push, and
// pushWake.cjs shows it.
//
// The choice and the registration live here, in userData, because a push can
// start Zam with no page to ask. The page registers the Matrix pusher for
// whatever endpoint this reports (src/lib/push.ts).
//
// Every account has a registration, and so an endpoint, of its own: with a
// shared one, two accounts on a homeserver have the same pushkey and it can
// tell that they are one person's. The page sets each account's pusher
// (src/lib/otherAccountPushers.ts for those that are not open).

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
 * @param {(url: string, init: object, userId: string) => Promise<Response>} deps.fetch
 *   makes the request as that account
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
    // { enabled, distributor, accounts: { [userId]: { token, endpoint,
    // gateway } } }, plus `token`: the registration all accounts shared before
    // each had its own. That one stays until every account has moved off it.
    let state = {};
    try {
        const saved = JSON.parse(fs.readFileSync(statePath(), "utf8"));
        if (saved && typeof saved === "object") state = saved;
    } catch {
        // Never switched on.
    }
    if (!state.accounts || typeof state.accounts !== "object")
        state.accounts = {};
    // The account that is open, and all that are signed in, as the page says.
    let current = null;
    let signedIn = null;
    let error = null;
    let distributors = [];
    // Everything that registers or unregisters runs one at a time.
    let queue = Promise.resolve();
    const serial = (fn) => (queue = queue.catch(() => {}).then(fn));

    function save(changes) {
        state = { ...state, ...changes };
        fs.writeFileSync(statePath(), JSON.stringify(state), { mode: 0o600 });
    }

    const accountOf = (token) =>
        Object.keys(state.accounts).find(
            (userId) => state.accounts[userId].token === token,
        );
    const saveAccount = (userId, changes) =>
        save({
            accounts: {
                ...state.accounts,
                [userId]: { ...state.accounts[userId], ...changes },
            },
        });
    const newRegistration = () => ({
        token: crypto.randomUUID(),
        endpoint: null,
        gateway: null,
    });

    /** The endpoint and gateway are those of the account that is open. */
    const status = () => {
        const own = (state.enabled && state.accounts[current]) || {};
        return {
            enabled: !!state.enabled,
            userId: current,
            distributor: state.distributor ?? null,
            distributors,
            endpoint: own.endpoint ?? null,
            gateway: own.gateway ?? null,
            accounts: state.enabled
                ? Object.entries(state.accounts)
                      .filter(([, a]) => a.endpoint && a.gateway)
                      .map(([userId, a]) => ({
                          userId,
                          endpoint: a.endpoint,
                          gateway: a.gateway,
                      }))
                : [],
            error,
        };
    };
    const changed = () => onStatus(status());

    const connector = supported
        ? createConnector({
              serviceName: SERVICE_NAME,
              // Whose it is, the push says itself (its push tag).
              onMessage: (token, message) => {
                  if (!state.enabled || !token) return;
                  if (token === state.token || accountOf(token))
                      onMessage(message);
              },
              onEndpoint: (token, endpoint) => {
                  const userId = accountOf(token);
                  if (userId) void takeEndpoint(userId, token, endpoint);
              },
              onUnregistered: (token) => {
                  if (!state.enabled || !token) return;
                  if (token === state.token) save({ token: null });
                  const userId = accountOf(token);
                  if (!userId) return;
                  saveAccount(userId, { endpoint: null, gateway: null });
                  if (userId !== current) return;
                  error = "UNREGISTERED";
                  changed();
              },
          })
        : null;

    async function takeEndpoint(userId, token, endpoint) {
        if (!/^https?:\/\//.test(endpoint)) return;
        const gateway = await discoverGateway(endpoint, (url, init) =>
            fetchFn(url, init, userId),
        );
        // Switched off, signed out or re-registered meanwhile.
        if (!state.enabled || state.accounts[userId]?.token !== token) return;
        saveAccount(userId, { endpoint, gateway });
        if (userId === current) error = null;
        changed();
        void serial(dropShared);
    }

    async function drop(token) {
        if (!token || !state.distributor) return;
        await connector
            .unregister(state.distributor, token)
            .catch((err) => console.warn("[push] could not unregister:", err));
    }

    /** The shared registration goes once every account has its own endpoint. */
    async function dropShared() {
        const { token } = state;
        if (!token || !signedIn) return;
        if (!signedIn.every((id) => state.accounts[id]?.endpoint)) return;
        save({ token: null, endpoint: undefined, gateway: undefined });
        await drop(token);
    }

    async function dropAccount(userId) {
        const token = state.accounts[userId]?.token;
        if (!token) return;
        const { [userId]: _gone, ...accounts } = state.accounts;
        save({ accounts });
        await drop(token);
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
            if (wanted !== state.distributor)
                save({
                    distributor: wanted,
                    token: null,
                    accounts: Object.fromEntries(
                        Object.keys(state.accounts).map((id) => [
                            id,
                            newRegistration(),
                        ]),
                    ),
                });
            for (const id of signedIn ?? [])
                if (!state.accounts[id]) saveAccount(id, newRegistration());
            const own = state.accounts[current]?.token;
            const others = Object.values(state.accounts)
                .map((a) => a.token)
                .concat(state.token || [])
                .filter((token) => token !== own);
            // The distributor shows this name, so it says nothing of whose.
            if (own) await connector.register(wanted, own, "Zam");
            for (const token of others)
                try {
                    await connector.register(wanted, token, "Zam");
                } catch (err) {
                    // At a start no account is open yet, and Settings should
                    // still say why.
                    if (!own) throw err;
                    console.warn("[push] registration failed:", err);
                }
        } catch (err) {
            console.error("[push] registration failed:", err);
            error = err.reason || "FAILED";
        }
    }

    async function unregister() {
        const tokens = Object.values(state.accounts)
            .map((a) => a.token)
            .concat(state.token || []);
        save({ enabled: false, token: null, accounts: {} });
        error = null;
        // One that stays, the distributor drops itself once D-Bus can't start
        // us.
        for (const token of tokens) await drop(token);
        await connector
            .releaseName()
            .catch((err) => console.warn("[push] still named:", err));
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
        /** `userId` is open, and `accounts` are all that are signed in. */
        account(userId, accounts) {
            if (!supported) return Promise.resolve(status());
            return serial(async () => {
                current = userId;
                signedIn = [...new Set([userId, ...accounts])];
                for (const id of Object.keys(state.accounts))
                    if (!signedIn.includes(id)) await dropAccount(id);
                if (state.enabled) {
                    if (signedIn.some((id) => !state.accounts[id]?.endpoint))
                        await register();
                    await dropShared();
                }
                changed();
                return status();
            });
        },
        /** Signed out, or its notifications switched off on this device. */
        forget(userId) {
            if (!supported) return Promise.resolve();
            return serial(async () => {
                if (current === userId) current = null;
                signedIn = signedIn?.filter((id) => id !== userId) ?? null;
                await dropAccount(userId);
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
