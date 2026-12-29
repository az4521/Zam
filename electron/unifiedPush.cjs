// UnifiedPush on the Linux desktop: talks to the user's distributor
// (KUnifiedPush on KDE) over the session bus. The distributor keeps the one
// connection to the push server and hands each push to us, starting Zam
// through D-Bus activation when it is not running (desktopPush.cjs writes the
// service file; the Flatpak ships one).
//
// Spec: unifiedpush.org/developers/spec/dbus. Version 2 passes everything in
// a{sv} maps. Version 1 is kept for older distributors; the version a
// distributor uses towards us follows the Register call we made.

const net = require("net");

const DISTRIBUTOR_PREFIX = "org.unifiedpush.Distributor.";
const KDE_DISTRIBUTOR = "org.unifiedpush.Distributor.kde";
const DISTRIBUTOR_PATH = "/org/unifiedpush/Distributor";
const CONNECTOR_PATH = "/org/unifiedpush/Connector";
const CALL_TIMEOUT_MS = 10_000;
// RequestName: fail rather than queue behind another owner.
const DO_NOT_QUEUE = 4;
const PRIMARY_OWNER = 1;
const ALREADY_OWNER = 4;

/** A stream to the session bus. dbus-native's own parser can't reach
 *  abstract sockets without a native module; Node can on Linux. */
function connectStream(address) {
    for (const addr of (address || "").split(";")) {
        const colon = addr.indexOf(":");
        if (colon === -1) continue;
        const family = addr.slice(0, colon);
        const params = Object.fromEntries(
            addr
                .slice(colon + 1)
                .split(",")
                .map((kv) => {
                    const eq = kv.indexOf("=");
                    return [
                        kv.slice(0, eq),
                        decodeURIComponent(kv.slice(eq + 1)),
                    ];
                }),
        );
        if (family === "unix" && params.path)
            return net.createConnection(params.path);
        if (family === "unix" && params.abstract)
            return net.createConnection(`\0${params.abstract}`);
        if (family === "tcp" && params.port)
            return net.createConnection(
                Number(params.port),
                params.host || "localhost",
            );
    }
    throw new Error("no session bus address");
}

/** An a{sv} as dbus-native unmarshals it: variants are [signatureTree, [value]]. */
function readVardict(entries) {
    const out = {};
    for (const [k, v] of entries || []) out[k] = Array.isArray(v) ? v[1][0] : v;
    return out;
}

/** An a{sv} of strings for dbus-native. */
const stringDict = (obj) => Object.entries(obj).map(([k, v]) => [k, ["s", v]]);

/** KDE's distributor first, then by name. */
function sortDistributors(names) {
    return [...new Set(names)]
        .filter((n) => n.startsWith(DISTRIBUTOR_PREFIX))
        .sort(
            (a, b) =>
                Number(b === KDE_DISTRIBUTOR) - Number(a === KDE_DISTRIBUTOR) ||
                a.localeCompare(b),
        );
}

function distributorLabel(name) {
    if (name === KDE_DISTRIBUTOR) return "KDE";
    return name.slice(DISTRIBUTOR_PREFIX.length) || name;
}

/** The distributor lacks this interface version, as opposed to failing. */
const isUnknownInterface = (err) =>
    /\.Unknown(Interface|Method|Object)$/.test(err?.dbusName || "");

/**
 * @param {object} opts
 * @param {string} opts.serviceName the bus name the distributor activates
 * @param {(token: string, message: Buffer) => void} opts.onMessage
 * @param {(token: string, endpoint: string) => void} opts.onEndpoint
 * @param {(token: string) => void} opts.onUnregistered
 * @param {() => void} [opts.onClosed] the bus went away
 * @param {string} [opts.busAddress] defaults to DBUS_SESSION_BUS_ADDRESS
 * @param {string[]} [opts.authMethods] tests only
 */
function createUnifiedPush(opts) {
    let bus = null;
    let ready = null;

    function call(msg) {
        return new Promise((resolve, reject) => {
            if (!bus) return reject(new Error("not on the session bus"));
            const timer = setTimeout(
                () => reject(new Error(`${msg.member} timed out`)),
                CALL_TIMEOUT_MS,
            );
            bus.invoke(msg, (err, ...res) => {
                clearTimeout(timer);
                if (!err) return resolve(res);
                const failure = new Error(
                    `${err.name || "Error"}: ${err.message || ""}`,
                );
                failure.dbusName = err.name;
                reject(failure);
            });
        });
    }
    const busCall = (member, signature, body) =>
        call({
            destination: "org.freedesktop.DBus",
            path: "/org/freedesktop/DBus",
            interface: "org.freedesktop.DBus",
            member,
            signature,
            body,
        });

    function exportConnector() {
        const handle = (version, member, reply, fn) =>
            bus.setMethodCallHandler(
                CONNECTOR_PATH,
                `org.unifiedpush.Connector${version}`,
                member,
                [fn, reply],
            );
        handle(2, "Message", "a{sv}", (raw) => {
            const args = readVardict(raw);
            opts.onMessage(String(args.token), Buffer.from(args.message || []));
            // Returning the id acknowledges the push.
            return args.id ? stringDict({ id: String(args.id) }) : [];
        });
        handle(2, "NewEndpoint", "a{sv}", (raw) => {
            const args = readVardict(raw);
            opts.onEndpoint(String(args.token), String(args.endpoint || ""));
            return [];
        });
        handle(2, "Unregistered", "a{sv}", (raw) => {
            opts.onUnregistered(String(readVardict(raw).token));
            return [];
        });
        handle(1, "Message", "", (token, message) => {
            opts.onMessage(token, Buffer.from(message || []));
        });
        handle(1, "NewEndpoint", "", (token, endpoint) => {
            opts.onEndpoint(token, endpoint);
        });
        // An empty token confirms our own Unregister.
        handle(1, "Unregistered", "", (token) => {
            if (token) opts.onUnregistered(token);
        });
    }

    async function connect() {
        const dbus = require("@homebridge/dbus-native");
        bus = dbus.createClient({
            stream: connectStream(
                opts.busAddress || process.env.DBUS_SESSION_BUS_ADDRESS,
            ),
            direct: true,
            ...(opts.authMethods ? { authMethods: opts.authMethods } : {}),
        });
        const mine = bus;
        const closed = new Promise((_, reject) => {
            const gone = (err) => {
                if (bus === mine) {
                    bus = null;
                    ready = null;
                    opts.onClosed?.();
                }
                reject(err instanceof Error ? err : new Error("D-Bus closed"));
            };
            mine.connection.on("error", gone);
            mine.connection.on("end", gone);
        });
        closed.catch(() => {});
        exportConnector();
        await Promise.race([busCall("Hello"), closed]);
    }

    return {
        /** Connect to the bus, once. */
        connect() {
            ready ??= connect().catch((err) => {
                this.close();
                throw err;
            });
            return ready;
        },

        /** Take the name pushes are delivered to. Handlers are already in
         *  place, so a push that started this process finds them. */
        async claimName() {
            await this.connect();
            const [reply] = await busCall("RequestName", "su", [
                opts.serviceName,
                DO_NOT_QUEUE,
            ]);
            if (reply !== PRIMARY_OWNER && reply !== ALREADY_OWNER)
                throw new Error(`${opts.serviceName} is already owned`);
        },

        async releaseName() {
            if (bus) await busCall("ReleaseName", "s", [opts.serviceName]);
        },

        /** Have the bus re-read its service files (dbus-broker needs asking). */
        async reloadServices() {
            await this.connect();
            await busCall("ReloadConfig");
        },

        /** Installed distributors, running or not. */
        async distributors() {
            await this.connect();
            const [[running], [activatable]] = await Promise.all([
                busCall("ListNames"),
                busCall("ListActivatableNames"),
            ]);
            return sortDistributors([...running, ...activatable]).map(
                (name) => ({ name, label: distributorLabel(name) }),
            );
        },

        /** Ask for an endpoint; it arrives through onEndpoint. Repeating it
         *  with the same token is how the spec wants every start to go. With
         *  `vapid`, only the holder of that key may send to it. */
        async register(distributor, token, description, vapid = null) {
            await this.connect();
            const msg = {
                destination: distributor,
                path: DISTRIBUTOR_PATH,
                member: "Register",
            };
            let result;
            let reason;
            try {
                const [raw] = await call({
                    ...msg,
                    interface: "org.unifiedpush.Distributor2",
                    signature: "a{sv}",
                    body: [
                        stringDict({
                            service: opts.serviceName,
                            token,
                            description,
                            ...(vapid ? { vapid } : {}),
                        }),
                    ],
                });
                ({ success: result, reason } = readVardict(raw));
            } catch (err) {
                if (!isUnknownInterface(err)) throw err;
                [result, reason] = await call({
                    ...msg,
                    interface: "org.unifiedpush.Distributor1",
                    signature: "sss",
                    body: [opts.serviceName, token, description],
                });
            }
            if (result !== "REGISTRATION_SUCCEEDED") {
                const err = new Error(reason || "REGISTRATION_FAILED");
                err.reason = reason || "REGISTRATION_FAILED";
                throw err;
            }
        },

        async unregister(distributor, token) {
            await this.connect();
            const msg = {
                destination: distributor,
                path: DISTRIBUTOR_PATH,
                member: "Unregister",
            };
            try {
                await call({
                    ...msg,
                    interface: "org.unifiedpush.Distributor2",
                    signature: "a{sv}",
                    body: [stringDict({ token })],
                });
            } catch (err) {
                if (!isUnknownInterface(err)) throw err;
                await call({
                    ...msg,
                    interface: "org.unifiedpush.Distributor1",
                    signature: "s",
                    body: [token],
                });
            }
        },

        close() {
            const old = bus;
            bus = null;
            ready = null;
            old?.connection.end();
        },
    };
}

module.exports = { createUnifiedPush, sortDistributors, distributorLabel };
