// Whether this computer has an NPU that Chromium's WebNN can use. WebNN gets
// to one through Windows ML (Windows 11 24H2 on) and Core ML (macOS 14.4 on,
// Apple silicon, which always has one); everywhere else an "npu" context
// quietly runs on the CPU, and the page can't tell. ZAM_WEBNN=1 skips the
// check, for testing.
const os = require("node:os");
const { execFile } = require("node:child_process");

/** The system's WebNN could use an NPU, whether or not there is one. */
function webnnReachesNpus({
    platform = process.platform,
    arch = process.arch,
    release = os.release(),
    env = process.env,
} = {}) {
    if (env.ZAM_WEBNN === "1") return true;
    const v = release.split(".").map(Number);
    if (platform === "win32") return v[0] >= 10 && v[2] >= 26100;
    // Darwin 23.4 is macOS 14.4.
    if (platform === "darwin")
        return arch === "arm64" && (v[0] > 23 || (v[0] === 23 && v[1] >= 4));
    return false;
}

// NPU drivers use the ComputeAccelerator device class. Only devices that are
// there and working; the class name is the same in every language.
const LIST_NPUS =
    "[Console]::OutputEncoding=[Text.Encoding]::UTF8;" +
    "Get-PnpDevice -Class ComputeAccelerator -PresentOnly -Status OK " +
    "-ErrorAction SilentlyContinue | ForEach-Object FriendlyName";

/** The NPU's name, or null without one WebNN can use. Never rejects. */
async function findNpu(system = {}, run = execFile) {
    if (!webnnReachesNpus(system)) return null;
    if ((system.env ?? process.env).ZAM_WEBNN === "1") return "ZAM_WEBNN";
    if ((system.platform ?? process.platform) === "darwin")
        return "Apple Neural Engine";
    return new Promise((resolve) => {
        run(
            "powershell.exe",
            ["-NoProfile", "-NonInteractive", "-Command", LIST_NPUS],
            { windowsHide: true, timeout: 20_000 },
            // PowerShell exits with 1 when the class has no devices.
            (_err, stdout) => {
                const names = String(stdout ?? "").split(/\r?\n/);
                resolve(names.map((n) => n.trim()).find(Boolean) ?? null);
            },
        );
    });
}

module.exports = { webnnReachesNpus, findNpu };
