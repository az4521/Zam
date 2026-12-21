// Settings > General > Desktop: run Zam when the user logs in. Each packaging
// needs its own mechanism:
//
//   Windows, macOS    Electron's login items.
//   Linux (AppImage)  an XDG autostart entry, which Electron doesn't manage.
//   Flatpak           the Background portal, since the sandbox can't reach the
//                     host's autostart folder (portalBackground.cjs). A portal
//                     can only be told, not asked, so the answer is kept in
//                     userData.
//
// A login launch carries AUTOSTART_FLAG (macOS reports it instead), so "Start
// minimised to tray" can keep that launch in the tray while a launch the user
// starts by hand still opens the window.
//
// Only packaged builds offer it: an unpackaged run would register a bare
// Electron binary that has no app to open.

const fs = require("fs");
const os = require("os");
const path = require("path");
const { requestPortalAutostart } = require("./portalBackground.cjs");

const APP_ID = "moe.crafty.matrix";
const LOGIN_ITEM_NAME = "Zam";
const AUTOSTART_FLAG = "--autostart";
const PREFS_FILE = "startup.json";

/** A desktop entry's Exec argument: quoted for the Exec field, then escaped
 *  again as a desktop entry string, as the spec has it. */
function quoteExecArg(arg) {
    const quoted = arg.replace(/["`$\\]/g, "\\$&");
    return `"${quoted.replace(/\\/g, "\\\\").replace(/%/g, "%%")}"`;
}

function desktopEntry(exe) {
    return [
        "[Desktop Entry]",
        "Type=Application",
        "Name=Zam",
        "Comment=Chat on Matrix",
        `Exec=${quoteExecArg(exe)} ${AUTOSTART_FLAG}`,
        "Terminal=false",
        "X-GNOME-Autostart-enabled=true",
        "",
    ].join("\n");
}

function xdgBackend({ app, env }) {
    const file = path.join(
        env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"),
        "autostart",
        `${APP_ID}.desktop`,
    );
    // An AppImage runs from a temporary mount; APPIMAGE is the file itself.
    const entry = () => desktopEntry(env.APPIMAGE || app.getPath("exe"));
    const read = () => {
        try {
            return fs.readFileSync(file, "utf8");
        } catch {
            return null;
        }
    };
    const write = () => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, entry());
    };
    return {
        isEnabled() {
            const text = read();
            // Desktop settings apps turn an entry off with Hidden=true.
            return text !== null && !/^Hidden=true$/m.test(text);
        },
        set(enabled) {
            if (enabled) write();
            else fs.rmSync(file, { force: true });
        },
        // AppImages move and get renamed by updates; follow the running one.
        refresh() {
            if (this.isEnabled() && read() !== entry()) write();
        },
    };
}

function loginItemBackend({ app, env, platform }) {
    const target = {
        // A portable build runs from a temporary folder; this is its .exe.
        path: env.PORTABLE_EXECUTABLE_FILE || app.getPath("exe"),
        name: LOGIN_ITEM_NAME,
        // Windows only; macOS reports a login launch itself.
        ...(platform === "win32" ? { args: [AUTOSTART_FLAG] } : {}),
    };
    // Windows matches the Run entry on path and arguments; an entry from
    // before AUTOSTART_FLAG has none.
    const { args: _args, ...legacy } = target;
    const enabledFor = (t) => {
        const item = app.getLoginItemSettings(t);
        // Task Manager can switch off an entry that is still registered.
        return platform === "win32"
            ? item.executableWillLaunchAtLogin
            : item.openAtLogin;
    };
    return {
        isEnabled() {
            return enabledFor(target);
        },
        set(enabled) {
            app.setLoginItemSettings({ ...target, openAtLogin: enabled });
        },
        // Entries registered before AUTOSTART_FLAG existed start without it:
        // registered again (same name, so the same Run value) with it.
        refresh() {
            if (platform !== "win32") return;
            if (!enabledFor(target) && enabledFor(legacy)) this.set(true);
        },
        launchedAtLogin(argv) {
            if (argv.includes(AUTOSTART_FLAG)) return true;
            if (platform !== "darwin") return false;
            try {
                return !!app.getLoginItemSettings().wasOpenedAtLogin;
            } catch {
                return false;
            }
        },
    };
}

function flatpakBackend({ app, requestPortal }) {
    const prefsPath = () =>
        path.join(app.getPath("userData"), "autostart.json");
    const read = () => {
        try {
            return JSON.parse(fs.readFileSync(prefsPath(), "utf8"));
        } catch {
            return null;
        }
    };
    return {
        isEnabled() {
            return !!read()?.enabled;
        },
        async set(enabled) {
            const granted = await requestPortal(enabled);
            fs.writeFileSync(
                prefsPath(),
                JSON.stringify({ enabled: granted, flag: true }),
            );
        },
        // Entries registered before AUTOSTART_FLAG existed start without it.
        refresh() {
            const saved = read();
            if (saved?.enabled && !saved.flag) {
                this.set(true).catch((err) =>
                    console.error("autostart portal refresh failed:", err),
                );
            }
        },
    };
}

/**
 * @param {object} deps
 * @param {import("electron").App} deps.app
 * @param {boolean} deps.inFlatpak
 * @param {NodeJS.ProcessEnv} [deps.env]
 * @param {NodeJS.Platform} [deps.platform]
 * @param {(enabled: boolean) => Promise<boolean>} [deps.requestPortal]
 */
function createAutostart({
    app,
    inFlatpak,
    env = process.env,
    platform = process.platform,
    requestPortal = requestPortalAutostart,
}) {
    let backend = null;
    if (app.isPackaged) {
        if (inFlatpak) backend = flatpakBackend({ app, requestPortal });
        else if (platform === "linux") backend = xdgBackend({ app, env });
        else backend = loginItemBackend({ app, env, platform });
    }
    const prefsPath = () => path.join(app.getPath("userData"), PREFS_FILE);
    const startMinimized = () => {
        try {
            return !!JSON.parse(fs.readFileSync(prefsPath(), "utf8"))
                .startMinimized;
        } catch {
            return false;
        }
    };
    const info = () => ({
        available: !!backend,
        enabled: !!backend?.isEnabled(),
        startMinimized: startMinimized(),
    });
    return {
        info,
        async set(enabled) {
            await backend?.set(!!enabled);
            return info();
        },
        setStartMinimized(on) {
            fs.writeFileSync(
                prefsPath(),
                JSON.stringify({ startMinimized: !!on }),
            );
            return info();
        },
        /** This launch came from the login entry and should stay in the tray. */
        startHidden(argv = process.argv) {
            if (!backend || !startMinimized()) return false;
            return backend.launchedAtLogin
                ? backend.launchedAtLogin(argv)
                : argv.includes(AUTOSTART_FLAG);
        },
        refresh() {
            try {
                backend?.refresh();
            } catch (err) {
                console.error("autostart refresh failed:", err);
            }
        },
    };
}

module.exports = { createAutostart, quoteExecArg, AUTOSTART_FLAG };
