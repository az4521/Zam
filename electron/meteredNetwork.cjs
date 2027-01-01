// Whether the computer's current connection is metered (a phone hotspot, a
// mobile modem, or a network the user marked as metered), so a background
// update check can hold back the download. Chromium only reports this on
// Android and ChromeOS, so the system is asked:
//   - Windows: the connection cost Windows itself uses to hold back updates.
//   - Linux: the desktop portal's NetworkMonitor (also works in the Flatpak),
//     else NetworkManager through busctl.
//   - macOS: no command or portal reports it, so it always counts as unmetered.
// Anything that fails or takes too long counts as unmetered too: not knowing
// must not stop updates.

const { execFile } = require("child_process");
const { connectStream } = require("./portalShortcuts.cjs");

const TIMEOUT_MS = 5000;

const WINDOWS_COST_COMMAND =
    "[Windows.Networking.Connectivity.NetworkInformation,Windows.Networking.Connectivity,ContentType=WindowsRuntime]" +
    "::GetInternetConnectionProfile().GetConnectionCost().NetworkCostType.ToString()";

/** Windows NetworkCostType: Unknown, Unrestricted, Fixed or Variable. */
function parseWindowsCost(out) {
    return /^\s*(Fixed|Variable)\s*$/i.test(out);
}

/** NetworkManager's NMMetered as busctl prints it ("u 1"): 1 yes, 3 guessed yes. */
function parseNetworkManagerMetered(out) {
    return /^\s*u\s+(1|3)\s*$/.test(out);
}

function run(file, args) {
    return new Promise((resolve, reject) => {
        execFile(
            file,
            args,
            { windowsHide: true, timeout: TIMEOUT_MS },
            (err, stdout) => (err ? reject(err) : resolve(String(stdout))),
        );
    });
}

/**
 * org.freedesktop.portal.NetworkMonitor.GetMetered on the session bus.
 * @param {{ busAddress?: string, authMethods?: string[] }} [opts] tests only
 */
function portalMetered(opts = {}) {
    return new Promise((resolve, reject) => {
        const dbus = require("@homebridge/dbus-native");
        const bus = dbus.createClient({
            stream: connectStream(
                opts.busAddress || process.env.DBUS_SESSION_BUS_ADDRESS,
            ),
            direct: true,
            ...(opts.authMethods ? { authMethods: opts.authMethods } : {}),
        });
        let settled = false;
        const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            fn(value);
            bus.connection.end();
        };
        const fail = (err) =>
            finish(
                reject,
                err instanceof Error
                    ? err
                    : new Error(err?.message || String(err)),
            );
        const timer = setTimeout(
            () => fail(new Error("portal timed out")),
            TIMEOUT_MS,
        );
        bus.connection.on("error", fail);
        bus.connection.on("end", () => fail(new Error("D-Bus closed")));
        bus.invokeDbus({ member: "Hello" }, (helloErr) => {
            if (helloErr) return fail(helloErr);
            bus.invoke(
                {
                    destination: "org.freedesktop.portal.Desktop",
                    path: "/org/freedesktop/portal/desktop",
                    interface: "org.freedesktop.portal.NetworkMonitor",
                    member: "GetMetered",
                },
                (err, metered) =>
                    err ? fail(err) : finish(resolve, !!metered),
            );
        });
    });
}

/**
 * @param {{ platform?: string, run?: typeof run, portal?: () => Promise<boolean> }} [deps]
 * @returns {Promise<boolean>} never rejects
 */
async function isMeteredNetwork({
    platform = process.platform,
    run: exec = run,
    portal = portalMetered,
} = {}) {
    try {
        if (platform === "win32")
            return parseWindowsCost(
                await exec("powershell.exe", [
                    "-NoProfile",
                    "-NonInteractive",
                    "-Command",
                    WINDOWS_COST_COMMAND,
                ]),
            );
        if (platform !== "linux") return false;
        try {
            return await portal();
        } catch {
            return parseNetworkManagerMetered(
                await exec("busctl", [
                    "--system",
                    "get-property",
                    "org.freedesktop.NetworkManager",
                    "/org/freedesktop/NetworkManager",
                    "org.freedesktop.NetworkManager",
                    "Metered",
                ]),
            );
        }
    } catch {
        return false;
    }
}

module.exports = {
    isMeteredNetwork,
    portalMetered,
    parseWindowsCost,
    parseNetworkManagerMetered,
};
