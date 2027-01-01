// Electron desktop wrapper for the (SvelteKit, static) Matrix client.
//
// The built site lives in ../build. We serve it over a localhost HTTP server
// rather than file:// so that absolute asset paths (/_app/…), client-side
// routing, and the media-auth service worker (which needs a secure context —
// 127.0.0.1 qualifies) all work exactly as in a normal web deployment.
//
// Closing the window does NOT quit the app — it hides to the system tray and
// keeps running, with a tray icon to restore or quit.

const {
    app,
    BrowserWindow,
    Tray,
    Menu,
    nativeImage,
    shell,
    ipcMain,
    session,
    desktopCapturer,
    clipboard,
    ClipboardItem,
    Notification,
    screen,
    powerMonitor,
    net,
    contentTracing,
    dialog,
} = require("electron");
const { autoUpdater } = require("electron-updater");
const { detectInstallSource } = require("./installSource.cjs");
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync } = require("child_process");
const {
    resolveStaticPath,
    isSafeExternalUrl,
    isSignInUrl,
} = require("./serverGuards.cjs");
const { createBundleUpdater } = require("./bundleUpdater.cjs");
const { PACK_PATH, openTwemojiPack } = require("./twemojiPack.cjs");
const { BUNDLE_PUBLIC_KEY } = require("./bundleKey.cjs");
const { createWidgetSurfaces } = require("./widgetSurfaces.cjs");
const { syncPageFullscreen } = require("./fullscreenSync.cjs");
const {
    installPermissionHandlers,
    displayRequesterOrigin,
} = require("./permissions.cjs");
const { writeClipboardImage } = require("./clipboardImage.cjs");
const {
    clipboardFilesSupported,
    createClipboardFiles,
} = require("./clipboardFile.cjs");
const { parseWindowState, fitToDisplays } = require("./windowState.cjs");
const { registerPluginNative } = require("./pluginNative.cjs");
const { registerPluginFrames } = require("./pluginFrames.cjs");
const { registerPluginSockets } = require("./pluginSockets.cjs");
const { registerPluginFetch } = require("./pluginFetch.cjs");
const { registerGlobalHotkeys } = require("./globalHotkeys.cjs");
const { createUpdateSchedule } = require("./updateSchedule.cjs");
const { isMeteredNetwork } = require("./meteredNetwork.cjs");
const { createCallPriority } = require("./callPriority.cjs");
const { createGameGpuPause } = require("./gameGpuPause.cjs");
const { webnnReachesNpus, findNpu } = require("./webnn.cjs");
const { createProxyManager } = require("./proxy.cjs");
const { registerAccountRequests } = require("./accountRequests.cjs");
const { createAutostart } = require("./autostart.cjs");
const { createDesktopPush, PUSH_WAKE_FLAG } = require("./desktopPush.cjs");
const { createWindowsPush, setToastText } = require("./windowsPush.cjs");
const { randomUUID } = require("crypto");
const { createPushWake } = require("./pushWake.cjs");
const {
    TOAST_START_FLAG,
    wakeToastXml,
    parseActivation,
} = require("./wakeToast.cjs");
const { createRichPresence } = require("./richPresence.cjs");
const { createPresenceImages } = require("./presenceImages.cjs");
const { linuxExeIconAsync, windowsSteamIcon } = require("./exeIcon.cjs");
const { createAppAudio } = require("./appAudio.cjs");
const { createNativeShare } = require("./nativeShare.cjs");
const { createObsHook } = require("./obsHook.cjs");
const {
    resolveShareAudio,
    macSystemAudio,
    macHasSystemPicker,
} = require("./shareAudio.cjs");
const { createFileLog } = require("./fileLog.cjs");
const { createVault } = require("./vault.cjs");
const { fetchLinkPage, netRequestFetch } = require("./linkPage.cjs");
const dns = require("dns");
const { createUpdateGuard } = require("./updateGuard.cjs");
const {
    createRestartWindowState,
    windowMode,
} = require("./restartWindowState.cjs");
const {
    createFlatpakShellUpdate,
    AFTER_UPDATE_FLAG,
} = require("./flatpakShellUpdate.cjs");
const {
    encodeCrashCounts,
    recordEncodeCrashAttempt,
    gpuDriverKey,
    encodeCrashApplies,
} = require("./encodeCrash.cjs");
const {
    VIDEO_TRACK_COUNT_FUNCTION,
    findVideoCaptureService,
} = require("./videoCaptureReaper.cjs");
const {
    createMemoryGuard,
    formatMemoryBreakdown,
} = require("./gpuMemoryGuard.cjs");
const { createGpuDebug } = require("./gpuDebug.cjs");
const {
    idleInSight,
    heapBytes,
    worthCollecting,
} = require("./idleCollect.cjs");

// userData/main.log: what a packaged app would otherwise lose (crashes, renderer
// and GPU exits). Capped at start by fileLog.cjs.
const mainLog = createFileLog(path.join(app.getPath("userData"), "main.log"));
// With a handler installed Electron no longer shows its own error dialog. Log
// every failure; before the app is ready there is no window to fail quietly
// under, so show the error box ourselves. Exit behaviour is unchanged.
process.on("uncaughtException", (err) => {
    mainLog.error("uncaught exception", err);
    if (!app.isReady()) dialog.showErrorBox("Zam", String(err?.stack ?? err));
});
process.on("unhandledRejection", (reason) => {
    mainLog.error("unhandled rejection", reason);
});

const BUILD_DIR = path.join(__dirname, "..", "build");
// What the local server serves: the site packed in the app, or a newer web
// bundle that was downloaded without a reinstall (bundleUpdater.cjs). Set once
// at launch, and again when a bundle is applied to the running app.
let webRoot = BUILD_DIR;
// Hand-sized icon set (scripts/gen-icons.py): the .ico carries a real frame per
// size so Windows never has to scale a 1024px PNG down for the taskbar/title
// bar, and the tray glyphs are white-with-black-outline silhouettes.
// nativeImage reads through Chromium, not Node's fs, so it cannot see inside
// app.asar: packaged builds load the icons from the asarUnpack'd copy.
const APP_USER_MODEL_ID = "moe.crafty.matrix";
const ICONS_DIR = path
    .join(__dirname, "icons")
    .replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`);
// window.open name of the call's floating video; see setWindowOpenHandler.
const CALL_PIP_FRAME = "zam-call-pip";
const callPipWindows = new Set();
// window.open name of the call's pop-out window (src/lib/stores/callPopout.svelte.ts).
const CALL_POPOUT_FRAME = "zam-call-popout";
const callPopoutWindows = new Set();
// window.open names of a room widget's own window: "zam-widget-popout-N" or
// "zam-widget-pip-N" (src/lib/stores/widgetWindows.svelte.ts). The page adds
// the counter, so every window has its own name.
const WIDGET_FRAME_RE = /^zam-widget-(popout|pip)-\d+$/;
const widgetWindows = new Set();
// The same windows by frame name, for placing widget surfaces in them.
const widgetWindowsByName = new Map();
// Size the page asked for before opening the pop-out (call-pip:spawn-size),
// used once by the next open; null keeps the default.
let pendingCallPipSize = null;
// While the page drags the pop-out with the cursor, its grab point inside the
// window; the window does not dock back during that drag.
let callPipFollowTimer = null;
let callPipDockTimer = null;
const CALL_PIP_FOLLOW_MAX_MS = 60000;
const CALL_PIP_DOCK_SETTLE_MS = 150;
const ICON_PATH = path.join(
    ICONS_DIR,
    process.platform === "win32" ? "icon.ico" : "icon.png",
);

let mainWindow = null;
// Widgets in the desktop app live in movable views (widgetSurfaces.cjs).
const widgetSurfaces = createWidgetSurfaces({
    getMainWindow: () => mainWindow,
    findWidgetWindow: (name) => widgetWindowsByName.get(name) ?? null,
    openExternal: (url) => openExternalSafely(url),
    backgroundColor: "#313338",
});
// The loopback origin the app page is served from (set in createWindow). The
// permission handlers read it at request time (permissions.cjs).
let appServerOrigin = null;
const appOrigins = () => (appServerOrigin ? [appServerOrigin] : []);
// Whether a webContents belongs to one of the app's own windows or surfaces,
// as opposed to a frame the page navigated to or embedded.
function isAppWebContents(wc) {
    if (!wc || wc.isDestroyed()) return false;
    if (
        mainWindow &&
        !mainWindow.isDestroyed() &&
        mainWindow.webContents === wc
    )
        return true;
    for (const win of [
        ...widgetWindows,
        ...callPopoutWindows,
        ...callPipWindows,
    ]) {
        if (!win.isDestroyed() && win.webContents === wc) return true;
    }
    return widgetSurfaces.hasWebContents(wc);
}
let tray = null;
let isQuitting = false;

// Device-local "minimise to tray on close" preference, seeded from the renderer
// at boot (tray:set-minimize-to-close) and updated when the user toggles it.
// Default ON = today's behaviour (close hides to tray). See the hide-vs-close
// contract in src/lib/utils/trayClose.ts (resolveWindowCloseAction) — this file
// is plain CommonJS required as-is and cannot import that TS util, so it mirrors
// the same branch inline.
let minimizeToTrayOnClose = true;

// Voice keybinds while the window isn't focused (globalHotkeys.cjs).
const globalHotkeys = registerGlobalHotkeys(() => mainWindow);

const MIME = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".wasm": "application/wasm",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".map": "application/json",
    ".txt": "text/plain",
};

const SSO_DONE_PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Zam</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font-family:system-ui,sans-serif;background:#313338;color:#f2f3f5;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center}p{color:#b5bac1}</style>
</head><body><div><h1>Signed in</h1><p>You can close this tab and return to Zam.</p></div></body></html>`;

// Forward an SSO redirect (path + query from the local server) to the renderer
// and bring the window forward so the user lands back in the app.
function handleSsoCallback(reqUrl) {
    if (!mainWindow) return;
    mainWindow.webContents.send("sso:callback", reqUrl);
    showWindow("sign-in finished");
}

// The renderer opens its sign-in page (OAuth or SSO) here. The general link
// guard (openExternalSafely) refuses localhost and LAN hosts, but a
// self-hosted homeserver's provider often lives there, so this path accepts
// them. It takes only http(s) URLs from the main window, never other links.
ipcMain.on("sso:open-external", (e, rawUrl) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) return;
    if (isSignInUrl(rawUrl)) shell.openExternal(rawUrl);
});

// The system's page for one of Zam's permissions. The page names the permission
// and never a URL, so it can't open anything else.
const PERMISSION_SETTINGS = {
    win32: {
        microphone: "ms-settings:privacy-microphone",
        camera: "ms-settings:privacy-webcam",
    },
    darwin: {
        microphone:
            "x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone",
        camera: "x-apple.systempreferences:com.apple.preference.security?Privacy_Camera",
    },
};
ipcMain.on("permission-settings:open", (e, permission) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) return;
    const pages = PERMISSION_SETTINGS[process.platform];
    if (pages && Object.hasOwn(pages, permission))
        shell.openExternal(pages[permission]);
});

// The Twemoji pack of the site being served, opened on first use and again
// when a web bundle changes webRoot (twemojiPack.cjs).
let twemojiPack = { root: null, pack: null };
function packedTwemoji(urlPath) {
    const m = /^\/twemoji\/svg\/([0-9a-f-]+)\.svg$/.exec(urlPath);
    if (!m) return null;
    if (twemojiPack.root !== webRoot) {
        twemojiPack = {
            root: webRoot,
            pack: openTwemojiPack(path.join(webRoot, ...PACK_PATH.split("/"))),
        };
    }
    return twemojiPack.pack?.get(m[1]) ?? null;
}

// A blank page on the app's origin for a push-started Zam to reach the service
// worker from, without loading the app (pushWakePreload.cjs).
const PUSH_PAGE_PATH = "/zam-push-page";

// Minimal static server for ../build with SPA fallback to index.html.
function startServer() {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            // SSO sign-in finishes in the SYSTEM browser (the IdP page is opened
            // externally), and the homeserver redirects it back here with a
            // one-time loginToken. Hand the full callback URL to the renderer,
            // which checks its own sso_state nonce before redeeming the token,
            // and tell the browser tab it can be closed.
            if ((req.url || "").startsWith("/sso-callback")) {
                handleSsoCallback(req.url);
                res.writeHead(200, {
                    "Content-Type": "text/html; charset=utf-8",
                    "Cache-Control": "no-store",
                });
                res.end(SSO_DONE_PAGE);
                return;
            }
            const urlPath = (req.url || "/").split("?")[0];
            if (urlPath === PUSH_PAGE_PATH) {
                res.writeHead(200, { "Content-Type": MIME[".html"] });
                res.end("<!doctype html><title>Zam</title>");
                return;
            }
            if (urlPath.startsWith("/twemoji/svg/")) {
                // The desktop app ships Twemoji packed, not as loose files.
                const svg = packedTwemoji(urlPath);
                if (svg) {
                    res.writeHead(200, {
                        "Content-Type": MIME[".svg"],
                        "Cache-Control": "public, max-age=3600",
                    });
                    res.end(svg);
                    return;
                }
            }
            // Safely resolve and validate the requested path.
            let filePath = resolveStaticPath(webRoot, req.url || "/");
            if (!filePath) {
                // Malformed URL or path traversal attempt.
                res.writeHead(400);
                res.end();
                return;
            }
            let stat = null;
            try {
                stat = fs.statSync(filePath);
            } catch {
                /* not found */
            }
            if (stat && stat.isDirectory()) {
                filePath = path.join(filePath, "index.html");
                stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
            }
            const isFallback = !stat;
            if (isFallback) {
                // SPA fallback — the static adapter writes the fallback to index.html.
                filePath = path.join(webRoot, "index.html");
            }
            fs.readFile(filePath, (err, data) => {
                if (err) {
                    res.writeHead(404);
                    res.end("Not found");
                    return;
                }
                const ext = path.extname(filePath).toLowerCase();
                const headers = {
                    "Content-Type": MIME[ext] || "application/octet-stream",
                };
                if (!isFallback && urlPath.startsWith("/_app/immutable/")) {
                    headers["Cache-Control"] =
                        "public, max-age=31536000, immutable";
                }
                res.writeHead(200, headers);
                res.end(data);
            });
        });
        // localStorage — which holds the Matrix session — is keyed by origin
        // (scheme://host:port). Listening on port 0 hands out a fresh random
        // port every launch, so the origin changes and the session is wiped on
        // EVERY restart (and every update). Persist the chosen port in userData
        // and reuse it so the origin — and the login — survive restarts.
        const portFile = path.join(app.getPath("userData"), ".server-port");
        let preferred = 0;
        try {
            preferred = parseInt(fs.readFileSync(portFile, "utf8"), 10) || 0;
        } catch {
            /* first run — no saved port yet */
        }
        // After an update the old process can still hold the port for a
        // moment while the new one starts. Falling back to a random port at
        // that point would change the origin and sign the user out, so wait
        // for the port to free up before giving up on it.
        const PORT_RETRY_MS = 250;
        const PORT_RETRY_LIMIT = 40; // ~10 s
        let retries = 0;
        let fellBack = false;
        const onListening = () => {
            const { port } = server.address();
            // A fallback port is for this run only: keeping the saved one
            // lets the next launch get its origin (and login) back.
            if (!fellBack) {
                try {
                    fs.writeFileSync(portFile, String(port));
                } catch {
                    /* best-effort: an unpersisted port still works this session */
                }
            }
            resolve(`http://127.0.0.1:${port}`);
        };
        server.on("error", (e) => {
            if (e.code === "EADDRINUSE" && preferred !== 0) {
                if (retries++ < PORT_RETRY_LIMIT) {
                    setTimeout(
                        () =>
                            server.listen(preferred, "127.0.0.1", onListening),
                        PORT_RETRY_MS,
                    );
                    return;
                }
                // Still taken (another program has it): this run only gets
                // a different origin, so a login made now won't carry over.
                fellBack = true;
                server.listen(0, "127.0.0.1", onListening);
            } else {
                reject(e);
            }
        });
        server.listen(preferred, "127.0.0.1", onListening);
    });
}

/** `why` goes to the log, for "Zam took the focus by itself" reports. */
function showWindow(why) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainLog.info("window brought up", why);
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
}

// The renderer asks for this when a call notification is clicked while the
// window is hidden in the tray.
ipcMain.on("show-window", () => showWindow("the page asked"));

// The call's pop-out (preload callPip). Sizes are clamped to what a pop-out
// can sensibly be; anything else is ignored.
function sanePopSize(size) {
    const w = Number(size?.width);
    const h = Number(size?.height);
    if (!Number.isFinite(w) || !Number.isFinite(h)) return null;
    return {
        width: Math.round(Math.min(Math.max(w, 160), 1200)),
        height: Math.round(Math.min(Math.max(h, 90), 800)),
    };
}

function latestCallPipWindow() {
    let found = null;
    for (const w of callPipWindows) if (!w.isDestroyed()) found = w;
    return found;
}

function stopCallPipFollow() {
    clearInterval(callPipFollowTimer);
    callPipFollowTimer = null;
}

ipcMain.on("call-pip:spawn-size", (_e, size) => {
    pendingCallPipSize = sanePopSize(size);
});

// Keep the pop-out's grab point under the cursor until the page says the
// button came up (or the safety limit runs out, if that message was lost).
ipcMain.on("call-pip:follow", (_e, grab) => {
    stopCallPipFollow();
    const ox = Number(grab?.x);
    const oy = Number(grab?.y);
    if (!Number.isFinite(ox) || !Number.isFinite(oy)) return;
    const started = Date.now();
    callPipFollowTimer = setInterval(() => {
        const win = latestCallPipWindow();
        if (!win || Date.now() - started > CALL_PIP_FOLLOW_MAX_MS) {
            stopCallPipFollow();
            return;
        }
        const p = screen.getCursorScreenPoint();
        const b = win.getBounds();
        const x = Math.round(p.x - ox);
        const y = Math.round(p.y - oy);
        if (x !== b.x || y !== b.y) win.setPosition(x, y);
    }, 16);
});

// After the user drags a pop-out, once it has stopped for a moment: if its
// centre is over the app's window, tell the page to dock it there. Ignored
// while the page is carrying it with the cursor.
function scheduleCallPipDockCheck(win) {
    if (callPipFollowTimer) return;
    clearTimeout(callPipDockTimer);
    callPipDockTimer = setTimeout(() => {
        if (win.isDestroyed() || !mainWindow || mainWindow.isDestroyed())
            return;
        if (mainWindow.isMinimized() || !mainWindow.isVisible()) return;
        const b = win.getBounds();
        const m = mainWindow.getBounds();
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const over =
            cx >= m.x && cx < m.x + m.width && cy >= m.y && cy < m.y + m.height;
        if (over)
            mainWindow.webContents.send("call-pip:docked", { x: cx, y: cy });
    }, CALL_PIP_DOCK_SETTLE_MS);
}

// Plugins' native code (zam.native), after the user agrees.
registerPluginNative(ipcMain, () => mainWindow);

// Plugins' scripts for the pages embedded in the window (zam.frames).
registerPluginFrames(app, ipcMain, () => mainWindow);

// Plugins' raw TCP/UDP sockets (zam.network).
registerPluginSockets(ipcMain);

// Plugins' HTTP requests (zam.network.fetch).
registerPluginFetch(ipcMain, net);

// --- Auto-updater (packaged desktop app only) -----------------------------
//
// electron-updater is the single authority for check → download → install.
// It is a complete no-op in dev (`app.isPackaged` is false) — every entry
// point below returns early so running unpackaged never touches the updater
// nor throws. The renderer drives it via `window.desktop.updates.*` and
// observes streamed `updates:status` events shaped
// `{ phase, percent?, version?, message? }`.

// Persisted "automatic updates" preference, seeded from the renderer at boot
// (updates:set-auto). It governs ONLY the background launch check: when ON that
// check may auto-download. Every user-initiated check from Settings is manual
// and never auto-downloads — the renderer offers a "Download & install" choice
// and only then asks for the download.
let autoUpdatePref = false;
// Whether that check may also download on a metered connection
// (meteredNetwork.cjs). Off unless the user turned it on.
let autoUpdateMeteredPref = false;

// Inside Flatpak electron-updater has nothing it can replace (it only updates
// AppImages on Linux). The web UI updates through bundles as everywhere else,
// and a new shell comes from our Flatpak repo through the Flatpak portal
// (flatpakShellUpdate.cjs), or `flatpak update` where the portal can't.
const IN_FLATPAK = !!process.env.FLATPAK_ID;

// A portable build (the single .exe, run from a temporary folder) cannot be
// replaced by the installer: that would put a second copy in place and leave
// the one the user launched on the old version. electron-builder sets
// PORTABLE_EXECUTABLE_FILE for portable builds (autostart.cjs relies on it too).
// Like Flatpak, such a build is told about new releases and sent to the
// release page instead of installing one.
const IS_PORTABLE = !!process.env.PORTABLE_EXECUTABLE_FILE;

// Installed by a package manager (winget, Scoop, …; installSource.cjs): it owns
// upgrades, so the installer path stays off like it does for a portable build.
const INSTALL_SOURCE = detectInstallSource({
    exeDir: path.dirname(app.getPath("exe")),
});
const IS_MANAGED = INSTALL_SOURCE.managed;
const NO_SHELL_INSTALL = IS_PORTABLE || IS_MANAGED;

// Logs for the installer path (userData/updater.log) and the failed-install
// record that keeps a broken installer from looping (updateGuard.cjs).
const updaterLog = createFileLog(
    path.join(app.getPath("userData"), "updater.log"),
);
const updateGuard = createUpdateGuard({
    userDataDir: app.getPath("userData"),
    currentVersion: app.getVersion(),
    log: (level, text) => updaterLog[level](text),
});
// Opens the window after a self-restart the way it was before (in the tray,
// minimised), so an update does not pop Zam up (restartWindowState.cjs).
const restartWindowState = createRestartWindowState({
    userDataDir: app.getPath("userData"),
});
const recordRestartWindow = () =>
    restartWindowState.record(
        windowMode(mainWindow, !!BrowserWindow.getFocusedWindow()),
    );

// Post a status object to the current window (reassigned by createWindow).
// The latest status, so a check asked for mid-download (opening About) can
// repeat it instead of flipping the UI back to "available" while progress
// events keep arriving.
let lastUpdateStatus = null;

function sendUpdateStatus(payload) {
    // `kind` says what is being updated, so the renderer words "restart" vs
    // "reload" right and a bundle's kind never lingers into an installer update.
    payload = { kind: "shell", ...payload };
    // An installer that failed before, or was already started for this version,
    // is not applied again on the renderer's say-so (updateGuard.cjs).
    if (payload.phase === "downloaded" && payload.kind !== "bundle") {
        payload.autoApplyBlocked = updateGuard.isBlocked(payload.version);
        // The new version could not be started from here: only a reopen by
        // hand runs it, and trying again would only fail again.
        if (IN_FLATPAK && flatpakShell?.restartFailed()) {
            payload.reopenToApply = true;
            payload.autoApplyBlocked = true;
        }
    }
    lastUpdateStatus = payload;
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("updates:status", payload);
    }
}

// Best-effort classification: environments where updates simply can't run
// (dev, portable/unsigned, missing app-update.yml) surface as "unsupported"
// so the UI can hide the control rather than nag with an error.
function mapUpdateError(err) {
    const message = err?.message ?? String(err);
    if (
        /not supported|no such file|ENOENT|app-update\.yml|dev/i.test(message)
    ) {
        return { phase: "unsupported", message };
    }
    return { phase: "error", message };
}

// Kick off a check without ever letting a throw escape (sync throw or
// rejected promise both become an error/unsupported status). A `manual` check
// (user pressed "Check for updates") NEVER auto-downloads — it just reports
// "available" so the renderer can offer a download choice. Only the background
// launch check honours the persisted auto-update preference.
function runUpdateCheck(manual) {
    if (!app.isPackaged) return;
    const phase = lastUpdateStatus?.phase;
    if (phase === "downloading" || phase === "downloaded") {
        sendUpdateStatus(lastUpdateStatus);
        return;
    }
    void checkBundleThenInstaller(manual);
}

// --- Web bundle updates (bundleUpdater.cjs) --------------------------------
//
// A release that only changes the web UI updates through a signed bundle: it
// is staged in the background, then the renderer applies it at a moment that
// suits the user (startup, idle, or in the background; never in a call), by
// asking for "updates:quit-and-install". Status events carry kind "bundle" so
// the UI says "reload" instead of "restart". A release that needs a new shell
// (or any trouble reading bundles) takes the installer path below, as before.

let bundleUpdater = null;
// What the last check found and is ready to download.
let foundBundle = null;

const UPDATE_PREFS_FILE = () =>
    path.join(app.getPath("userData"), "update-prefs.json");

// The renderer's "automatic updates" choice, kept here too so a launch can
// apply a staged bundle before any page exists to tell us. On unless turned off.
function readUpdatePrefs() {
    try {
        return JSON.parse(fs.readFileSync(UPDATE_PREFS_FILE(), "utf8")) ?? {};
    } catch {
        return {};
    }
}

const readAutoUpdatePref = () => readUpdatePrefs().auto !== false;

function writeUpdatePrefs() {
    try {
        fs.writeFileSync(
            UPDATE_PREFS_FILE(),
            JSON.stringify({
                auto: autoUpdatePref,
                autoMetered: autoUpdateMeteredPref,
            }),
        );
    } catch {
        /* best-effort: the renderer re-sends it every launch */
    }
}

// Pick the folder to serve, before the server starts. Never throws: any
// trouble leaves the site packed in the app in place.
function setupBundleUpdater() {
    if (!app.isPackaged) return;
    try {
        const { hash } = JSON.parse(
            fs.readFileSync(path.join(__dirname, "shell-hash.json"), "utf8"),
        );
        if (typeof hash !== "string" || !hash) return;
        bundleUpdater = createBundleUpdater({
            dir: path.join(app.getPath("userData"), "web-bundles"),
            shellVersion: app.getVersion(),
            shellHash: hash,
            publicKey: BUNDLE_PUBLIC_KEY,
            releaseUrl:
                "https://api.github.com/repos/az4521/Zam/releases/latest",
            assetUrlPrefix: "https://github.com/az4521/Zam/releases/download/",
            fetchJson: async (url) => {
                const res = await net.fetch(url, {
                    headers: { Accept: "application/json" },
                });
                if (!res.ok) throw new Error(`${url} answered ${res.status}`);
                return res.json();
            },
            download: downloadToFile,
            log: (...a) => console.log("[bundle]", ...a),
        });
        const root = bundleUpdater.activeRoot({
            applyStaged: readAutoUpdatePref(),
        });
        if (root) webRoot = root;
    } catch (err) {
        bundleUpdater = null;
        webRoot = BUILD_DIR;
        console.error("[bundle] disabled:", err);
    }
}

// net.fetch (so the user's proxy setting applies) streamed to a file, hashing
// and counting as it goes and stopping at maxBytes.
async function downloadToFile(url, dest, { maxBytes, onProgress }) {
    const res = await net.fetch(url);
    if (!res.ok || !res.body) throw new Error(`${url} answered ${res.status}`);
    const total = Number(res.headers.get("content-length")) || maxBytes;
    const hash = require("crypto").createHash("sha512");
    const out = fs.createWriteStream(dest);
    let size = 0;
    try {
        const reader = res.body.getReader();
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.length;
            if (size > maxBytes)
                throw new Error("web bundle is larger than expected");
            hash.update(value);
            if (!out.write(value))
                await new Promise((r) => out.once("drain", r));
            onProgress(Math.min(1, size / total));
        }
    } finally {
        await new Promise((r) => out.end(r));
    }
    return { sha512: hash.digest("base64"), size };
}

async function checkBundleThenInstaller(manual) {
    // Asked before the check, so an update that may download goes straight to
    // "downloading" without flashing a Download button first.
    const metered =
        !manual &&
        autoUpdatePref &&
        !autoUpdateMeteredPref &&
        (await isMeteredNetwork());
    // The toggles are read at the last moment: the check itself takes a while.
    const mayAutoDownload = () =>
        !manual && autoUpdatePref && (autoUpdateMeteredPref || !metered);
    let shellVersion = null;
    if (bundleUpdater) {
        sendUpdateStatus({ phase: "checking" });
        try {
            const found = await bundleUpdater.check();
            if (found.kind === "bundle") {
                foundBundle = found;
                const status = { version: found.version, kind: "bundle" };
                if (found.staged) {
                    sendUpdateStatus({ phase: "downloaded", ...status });
                    return;
                }
                sendUpdateStatus({ phase: "available", ...status });
                // A manual check only offers the download; the background check
                // takes it when automatic updates are on.
                if (mayAutoDownload()) await downloadFoundBundle();
                return;
            }
            if (found.kind === "current") {
                // electron-updater only knows the shell's version, which a live
                // bundle apply leaves behind the release; don't let it re-offer.
                sendUpdateStatus({
                    phase: "up-to-date",
                    version: found.version,
                });
                return;
            }
            if (found.kind === "shell") shellVersion = found.version;
        } catch (err) {
            // Not fatal: the installer path can still tell the user.
            console.error("[bundle] check failed:", err);
        }
    }
    if (IN_FLATPAK && shellVersion && flatpakShell) {
        flatpakShell.offer(shellVersion, { manual, auto: mayAutoDownload() });
        return;
    }
    if (IN_FLATPAK || NO_SHELL_INSTALL) {
        // A Flatpak without the portal's update monitor needs `flatpak update`,
        // a portable build cannot install a shell (see IS_PORTABLE) and a
        // package manager upgrades its own: either way a newer release is only
        // pointed at.
        sendUpdateStatus(
            shellVersion
                ? {
                      phase: "unsupported",
                      version: shellVersion,
                      ...(IN_FLATPAK
                          ? { manual: "flatpak", manualReason: "no-portal" }
                          : {}),
                      ...(IS_MANAGED
                          ? {
                                manual: "package-manager",
                                manager: INSTALL_SOURCE.manager,
                            }
                          : {}),
                  }
                : {
                      phase: "up-to-date",
                      version:
                          bundleUpdater?.currentVersion() ?? app.getVersion(),
                  },
        );
        return;
    }
    runInstallerCheck(mayAutoDownload());
}

async function downloadFoundBundle() {
    const found = foundBundle;
    if (!bundleUpdater || !found || found.staged) return;
    const status = { version: found.version, kind: "bundle" };
    sendUpdateStatus({ phase: "downloading", percent: 0, ...status });
    let lastSent = 0;
    try {
        await bundleUpdater.download(found, (fraction) => {
            const percent = Math.round(fraction * 100);
            if (percent === lastSent) return;
            lastSent = percent;
            sendUpdateStatus({ phase: "downloading", percent, ...status });
        });
        found.staged = true;
        sendUpdateStatus({ phase: "downloaded", ...status });
    } catch (err) {
        console.error("[bundle] download failed:", err);
        sendUpdateStatus(mapUpdateError(err));
    }
}

// Serve the staged bundle and reload the page onto it. The page's lazy chunks
// are hashed per build, so the root changes only now, when the reload follows.
async function applyStagedBundle() {
    const version = foundBundle?.version;
    if (!bundleUpdater || !version || !mainWindow || mainWindow.isDestroyed())
        return;
    webRoot = bundleUpdater.apply(version);
    foundBundle = null;
    lastUpdateStatus = null;
    // The offline shell worker would answer the reload from its old cache.
    // Dropping it makes the reload take the new files; the page registers a
    // fresh worker as it boots.
    await session.defaultSession
        .clearStorageData({ storages: ["serviceworkers"] })
        .catch(() => {});
    mainWindow.webContents.reloadIgnoringCache();
}

// --- Flatpak shell updates (flatpakShellUpdate.cjs) ------------------------

let flatpakShell = null;

// Published with the Flatpak repo by the release workflow (GitHub Pages).
const FLATPAK_REPO_VERSION_URL = "https://az4521.github.io/Zam/version.json";

function setupFlatpakUpdater() {
    const { launchOnHost } = require("./flatpakHostLaunch.cjs");
    const { createFlatpakUpdateMonitor } = require("./portalFlatpakUpdate.cjs");
    const log = (...a) =>
        updaterLog.info(
            `[flatpak] ${a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ")}`,
        );
    const monitor = createFlatpakUpdateMonitor({
        log,
        onUpdateAvailable: (info) => {
            flatpakShell?.updateAvailable(info);
            // The release check says what it is: often a web bundle, which
            // needs no restart, and it names the version for the UI.
            runUpdateCheck(false);
        },
    });
    monitor
        .start()
        .then(() => {
            flatpakShell = createFlatpakShellUpdate({
                monitor,
                runningVersion: app.getVersion(),
                sendStatus: sendUpdateStatus,
                isFailed: (v) => updateGuard.isFailed(v),
                hostLaunch: launchOnHost,
                repoVersion: async () => {
                    const res = await net.fetch(FLATPAK_REPO_VERSION_URL, {
                        cache: "no-store",
                    });
                    if (!res.ok) return null;
                    const { version } = await res.json();
                    return typeof version === "string" ? version : null;
                },
                log,
            });
        })
        .catch((err) => {
            // Flatpak before 1.5, or no session bus: `flatpak update` it is.
            monitor.close();
            updaterLog.warn(
                `[flatpak] no update portal: ${err?.message ?? err}`,
            );
        });
}

// The portal starts the installed version in a sandbox of its own; this one
// quits once that one is up, and the new one waits for it to let go
// (AFTER_UPDATE_FLAG). A new version that never comes up (flatpakShellUpdate
// restart) leaves this one running, asking the user to reopen Zam.
async function restartIntoFlatpakUpdate() {
    if (!flatpakShell?.isInstalled()) return;
    let started;
    // Before the new version starts: it reads this on its way up.
    recordRestartWindow();
    try {
        started = await flatpakShell.restart();
    } catch (err) {
        updaterLog.error("[flatpak] could not start the update:", err);
        restartWindowState.clear();
        sendUpdateStatus(mapUpdateError(err));
        return;
    }
    if (!started) {
        updaterLog.error(
            "[flatpak] the new version did not start; asking for a manual reopen",
        );
        restartWindowState.clear();
        if (lastUpdateStatus?.phase === "downloaded")
            sendUpdateStatus(lastUpdateStatus);
        return;
    }
    if (lastUpdateStatus?.version) {
        updateGuard.beginInstall(lastUpdateStatus.version);
        sendUpdateStatus(lastUpdateStatus);
    }
    isQuitting = true;
    app.quit();
}

function runInstallerCheck(autoDownload) {
    if (IN_FLATPAK || NO_SHELL_INSTALL) return;
    autoUpdater.autoDownload = autoDownload;
    try {
        const p = autoUpdater.checkForUpdates();
        if (p && typeof p.catch === "function") {
            p.catch((err) => sendUpdateStatus(mapUpdateError(err)));
        }
    } catch (err) {
        sendUpdateStatus(mapUpdateError(err));
    }
}

// Wire the updater once, from whenReady (NOT createWindow, which re-runs on
// `activate` and would double-register these listeners).
function setupInstallerUpdater() {
    autoUpdater.autoInstallOnAppQuit = true;
    // Fail-safe default: stay OFF until the renderer seeds the persisted preference at boot (see app shell onMount). Prevents a forced silent download when the user has turned auto-updates OFF but hasn't opened Settings before the launch check.
    autoUpdater.autoDownload = false;
    // Integrity (audit SEC-M8): electron-updater checks every download against
    // the sha512 recorded in latest.yml, and this build NEVER turns that check
    // off. Windows builds are not Authenticode-signed (release.yml sets
    // CSC_IDENTITY_AUTO_DISCOVERY=false), so there is no publisher signature to
    // verify there: the sha512 match only shows the installer is the one that
    // release describes, not that the release itself is trustworthy. Also refuse
    // a downgrade so a compromised update feed cannot force an older but
    // vulnerable build onto the user. (Linux AppImage has no built-in signer
    // check — a documented gap tracked separately as AppImage signing, not
    // addressed in this file.)
    autoUpdater.allowDowngrade = false;

    autoUpdater.on("checking-for-update", () => {
        updaterLog.info("checking for update");
        sendUpdateStatus({ phase: "checking" });
    });
    autoUpdater.on("update-available", (info) => {
        // Emitted synchronously, before electron-updater reads autoDownload to
        // decide whether to fetch the update by itself. A version that failed to
        // install is offered, never fetched automatically (updateGuard.cjs).
        const failed = updateGuard.isFailed(info?.version);
        if (failed) autoUpdater.autoDownload = false;
        updaterLog.info(
            `update ${info?.version} available${failed ? " (failed to install before; not auto-downloading)" : ""}`,
        );
        sendUpdateStatus({
            phase: "available",
            version: info?.version,
            installFailed: failed || undefined,
        });
    });
    autoUpdater.on("update-not-available", (info) => {
        updaterLog.info(`up to date (latest ${info?.version})`);
        sendUpdateStatus({ phase: "up-to-date", version: info?.version });
    });
    autoUpdater.on("download-progress", (p) => {
        sendUpdateStatus({ phase: "downloading", percent: p?.percent });
    });
    autoUpdater.on("update-downloaded", (info) => {
        updaterLog.info(`update ${info?.version} downloaded`);
        sendUpdateStatus({ phase: "downloaded", version: info?.version });
    });
    autoUpdater.on("error", (err) => {
        // A signature / integrity verification failure must never be folded
        // silently into a generic update error (audit SEC-M8). electron-updater
        // rejects an update whose signature does not match the expected
        // publisher; log those loudly and distinctly so a tampered or
        // mis-signed release is visible in the main-process log rather than
        // looking like an ordinary network hiccup.
        const message = err?.message ?? String(err);
        updaterLog.error("update error:", err);
        if (
            /sign|signature|publisher|not signed|sha512|checksum|integrity/i.test(
                message,
            )
        ) {
            console.error(
                "[updater] SIGNATURE/INTEGRITY VERIFICATION FAILURE — refusing update:",
                message,
            );
        }
        sendUpdateStatus(mapUpdateError(err));
    });
}

// The installer that did not take stays in electron-updater's download cache;
// clearing it stops the next check from announcing it as downloaded again.
async function clearInstallerCache() {
    try {
        const helper = await autoUpdater.getOrCreateDownloadHelper();
        await helper.clear();
    } catch (err) {
        updaterLog.warn("could not clear the installer cache:", err);
    }
}

function setupAutoUpdater() {
    if (!app.isPackaged) return;
    // Every updater event lands in userData/updater.log.
    autoUpdater.logger = {
        info: (m) => updaterLog.info(m),
        warn: (m) => updaterLog.warn(m),
        error: (m) => updaterLog.error(m),
        debug: () => {},
    };
    // Did the last installer take? If not, record its version as failed before
    // the first check can offer it.
    const { pendingFailed } = updateGuard.reconcile();
    if (pendingFailed) void clearInstallerCache();
    // The saved choice (on unless turned off) governs from the first check; the
    // renderer re-sends it at boot.
    autoUpdatePref = readAutoUpdatePref();
    autoUpdateMeteredPref = readUpdatePrefs().autoMetered === true;
    // Flatpak builds take their shell through the Flatpak portal, and portable
    // ones cannot install one (IS_PORTABLE); both still check for web bundles
    // below.
    if (!IN_FLATPAK && !NO_SHELL_INSTALL) setupInstallerUpdater();
    if (IN_FLATPAK) setupFlatpakUpdater();

    // Background checks: ~10s after launch (so it never blocks or races
    // startup), then every few hours and after waking from sleep, so an app
    // left open for days still hears about a release (see updateSchedule.cjs).
    // These are the only checks that may auto-download (when the persisted
    // preference is on).
    const schedule = createUpdateSchedule({
        check: () => runUpdateCheck(false),
    });
    schedule.start();
    powerMonitor.on("resume", () => schedule.onResume());
}

// Renderer → main. Every handler is inert in dev (guarded on app.isPackaged).
// A check from Settings is always manual: it reports "available" but does not
// download until the user confirms via updates:download.
ipcMain.on("updates:check", () => runUpdateCheck(true));

ipcMain.on("updates:download", () => {
    if (!app.isPackaged) return;
    if (lastUpdateStatus?.kind === "bundle") {
        void downloadFoundBundle();
        return;
    }
    if (IN_FLATPAK) void flatpakShell?.install();
    if (IN_FLATPAK || NO_SHELL_INSTALL) return;
    try {
        const p = autoUpdater.downloadUpdate();
        if (p && typeof p.catch === "function") {
            p.catch((err) => sendUpdateStatus(mapUpdateError(err)));
        }
    } catch (err) {
        sendUpdateStatus(mapUpdateError(err));
    }
});

ipcMain.on("updates:set-auto", (_e, enabled, onMetered) => {
    if (!app.isPackaged) return;
    // Stored, not applied to autoDownload directly: each check sets autoDownload
    // from its own manual/background context (a manual check always stays off).
    autoUpdatePref = !!enabled;
    autoUpdateMeteredPref = !!onMetered;
    writeUpdatePrefs();
});

// The page finished loading: a web bundle that was just applied is good.
ipcMain.on("updates:bundle-ready", () => bundleUpdater?.markReady());

// The OS's own General MIDI sound bank, for playing MIDI attachments with the
// sounds the user's system synth uses (src/lib/utils/midiSoundBank.ts). Only
// these fixed paths are ever read; the renderer supplies nothing. Resolves
// null when none exists, and the renderer falls back to other banks.
const SYSTEM_SOUND_BANKS = {
    // Microsoft GS Wavetable Synth's bank (Roland GS, DLS).
    win32: [
        path.join(
            process.env.SystemRoot || "C:\\Windows",
            "System32",
            "drivers",
            "gm.dls",
        ),
    ],
    // Apple's DLS synth bank.
    darwin: [
        "/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls",
    ],
    // Distro-packaged SoundFonts (Debian/Ubuntu, Fedora, Arch).
    linux: [
        "/usr/share/sounds/sf2/default-GM.sf2",
        "/usr/share/sounds/sf2/FluidR3_GM.sf2",
        "/usr/share/soundfonts/default.sf2",
        "/usr/share/soundfonts/FluidR3_GM.sf2",
        "/usr/share/sounds/sf3/default-GM.sf3",
    ],
};
const MAX_SOUND_BANK_BYTES = 256 * 1024 * 1024;

async function findSystemSoundBank() {
    for (const file of SYSTEM_SOUND_BANKS[process.platform] || []) {
        try {
            const stat = await fs.promises.stat(file);
            if (stat.isFile() && stat.size <= MAX_SOUND_BANK_BYTES) return file;
        } catch {
            // missing or unreadable: try the next one
        }
    }
    return null;
}

ipcMain.handle("soundbank:system", async () => {
    const file = await findSystemSoundBank();
    if (!file) return null;
    try {
        return await fs.promises.readFile(file);
    } catch {
        return null;
    }
});

// Whether a system bank exists, without reading it (the settings page asks).
ipcMain.handle(
    "soundbank:has-system",
    async () => (await findSystemSoundBank()) !== null,
);

// Shift+click on a download button: write the bytes into the Downloads folder
// without the save dialog. The name comes from a remote sender, so it is
// reduced to a bare file name and de-duplicated ("a.png" -> "a (1).png").
ipcMain.handle("save-to-downloads", async (_e, name, data) => {
    if (typeof name !== "string" || !(data instanceof ArrayBuffer))
        throw new Error("invalid save request");
    let base = path.basename(name.replace(/\\/g, "/"));
    base = base.replace(/[<>:"|?*\u0000-\u001f]/g, "_").trim();
    if (!base || base === "." || base === "..") base = "download";
    const dir = app.getPath("downloads");
    const ext = path.extname(base);
    const stem = base.slice(0, base.length - ext.length);
    const bytes = Buffer.from(data);
    for (let n = 0; ; n++) {
        const file = path.join(dir, n ? `${stem} (${n})${ext}` : base);
        try {
            // "wx" fails if the name is taken, so nothing is overwritten.
            await fs.promises.writeFile(file, bytes, { flag: "wx" });
            return file;
        } catch (err) {
            if (err.code !== "EEXIST" || n >= 999) throw err;
        }
    }
});

// A notification arrived for a window the user is not looking at: flash the
// taskbar button (Windows/Linux) or bounce the dock icon (macOS).
ipcMain.on("notify:flash", () => {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isFocused())
        return;
    if (process.platform === "darwin") app.dock?.bounce("informational");
    else mainWindow.flashFrame(true);
});

// Unread pings: swap in the tray glyph with the red dot (macOS template images
// cannot be coloured, so there it is a bullet next to the icon instead).
// Deduplicate unchanged state so we don't repeatedly recreate Win32 HICONs.
let lastTrayUnread = null;
ipcMain.on("tray:set-unread", (_e, unread) => {
    const next = !!unread;
    if (!tray || next === lastTrayUnread) return;
    lastTrayUnread = next;
    tray.setImage(trayImage(next));
    if (process.platform === "darwin") tray.setTitle(next ? "\u2022" : "");
});

// --- OS notifications ------------------------------------------------------
//
// Posted from here rather than the renderer's Web Notification API, which
// depends on a permission state that is not reliably "granted" in the desktop
// shell (so pings flashed the taskbar but showed no pop-up). Clicks and closes
// are reported back by id so the renderer keeps its own bookkeeping.
const MAX_LIVE_NOTIFICATIONS = 20;
const liveNotifications = new Map(); // id -> Notification
const notificationIdByTag = new Map(); // tag -> id
// Insertion-ordered ids of notifications that timed out into Windows Action
// Center: kept alive so clicks and close-on-read still work, but evicted first
// once liveNotifications exceeds MAX_LIVE_NOTIFICATIONS.
const timedOutNotifications = new Set();
let cachedNotificationIcon = null;

function getNotificationIcon() {
    if (cachedNotificationIcon === null) {
        cachedNotificationIcon = nativeImage.createFromPath(
            path.join(ICONS_DIR, "icon.png"),
        );
    }
    return cachedNotificationIcon;
}

function forgetNotification(id) {
    liveNotifications.delete(id);
    timedOutNotifications.delete(id);
    for (const [tag, tagId] of notificationIdByTag)
        if (tagId === id) notificationIdByTag.delete(tag);
}

function trimLiveNotifications() {
    while (liveNotifications.size > MAX_LIVE_NOTIFICATIONS) {
        const evictId =
            timedOutNotifications.values().next().value ??
            liveNotifications.keys().next().value;
        if (evictId === undefined) break;
        forgetNotification(evictId);
    }
}

// Platforms where a Notification `id` is the OS's replace key (Windows toast
// Tag, macOS request identifier).
const NATIVE_TAG_PLATFORMS = new Set(["win32", "darwin"]);

function nativeTagId(tag) {
    return require("crypto")
        .createHash("sha256")
        .update(tag)
        .digest("hex")
        .slice(0, 32);
}

function clampText(v, max) {
    return typeof v === "string" ? v.slice(0, max) : "";
}

// --- Notifications while Zam is quit (desktopPush.cjs, windowsPush.cjs, pushWake.cjs) --------
const PUSH_WAKE = process.argv.includes(PUSH_WAKE_FLAG);
// Set while a push-started process has not become the full app.
let pushWake = null;
// The room to open once the page loads, as in a cold start from a web
// notification (src/lib/utils/deepLinkHash.ts).
let startHash = "";

const createPush =
    process.platform === "win32" ? createWindowsPush : createDesktopPush;
const desktopPush = createPush({
    app,
    inFlatpak: IN_FLATPAK,
    fetch: async (url, init, userId) => {
        const own = await proxyManager.accountSession(userId);
        return (own ?? net).fetch(url, init);
    },
    // The full app syncs its open account; the page shows those of the others
    // (src/lib/inactiveAccountNotifier.ts).
    onMessage: (message) => {
        if (pushWake) void pushWake.push(message);
        else pushToPage(message.toString("utf8"));
    },
    onStatus: (status) => {
        if (mainWindow && !mainWindow.isDestroyed())
            mainWindow.webContents.send("desktop-push:status", status);
    },
    // Confirmed by the page, or without one by the service worker.
    onAck: ({ userId, appId, token }) => {
        if (pushWake)
            void pushWake.push(
                Buffer.from(
                    JSON.stringify({
                        app_id: appId,
                        ack_token: token,
                        zam_account: userId,
                    }),
                ),
            );
        else if (mainWindow && !mainWindow.isDestroyed())
            mainWindow.webContents.send("desktop-push:ack", {
                userId,
                appId,
                token,
            });
    },
});
// Kept while no page takes them: at a start, or while accounts are switched.
const MAX_WAITING_PUSHES = 50;
let pageTakesPushes = false;
let waitingPushes = [];
function pushToPage(message) {
    if (pageTakesPushes && mainWindow && !mainWindow.isDestroyed())
        mainWindow.webContents.send("desktop-push:message", message);
    else waitingPushes = [...waitingPushes, message].slice(-MAX_WAITING_PUSHES);
}
ipcMain.on("desktop-push:takes-messages", (_e, takes) => {
    pageTakesPushes = !!takes;
    if (!takes) return;
    const waiting = waitingPushes;
    waitingPushes = [];
    waiting.forEach(pushToPage);
});
ipcMain.handle("desktop-push:info", () => desktopPush.info());
// Linux only: a registration for each account (desktopPush.cjs).
ipcMain.handle("desktop-push:account", (_e, userId, accounts, vapids) => {
    if (typeof userId !== "string" || !userId || !Array.isArray(accounts))
        return desktopPush.status();
    return desktopPush.account(
        userId,
        accounts.filter((id) => typeof id === "string" && id),
        Object.fromEntries(
            Object.entries(vapids || {}).filter(
                ([, key]) =>
                    key === null ||
                    (typeof key === "string" &&
                        /^[A-Za-z0-9_-]{87}$/.test(key)),
            ),
        ),
    );
});
ipcMain.on("desktop-push:forget", (_e, userId) => {
    if (typeof userId === "string" && userId) void desktopPush.forget(userId);
});
// Windows only: on by default there (windowsPush.cjs).
ipcMain.on("desktop-push:signed-in", () => void desktopPush.signedIn?.());
ipcMain.handle("desktop-push:set", (_e, enabled, distributor) =>
    desktopPush.setEnabled(
        !!enabled,
        typeof distributor === "string" ? distributor : undefined,
    ),
);

function pushRoomHash({ roomId, eventId, userId }) {
    if (typeof roomId !== "string" || !roomId) return "";
    const params = new URLSearchParams({ room: roomId });
    if (typeof eventId === "string" && eventId) params.set("event", eventId);
    if (typeof userId === "string" && userId) params.set("user", userId);
    return `#${params}`;
}

// Kept from being collected, which would lose the click, once pushWake is gone.
const wakeNotifications = new Map(); // id -> Notification
const WAKE_TOAST_GROUP = "zam-wake";
function showWakeNotification({ title, body, silent, canReply, plain, data }) {
    const icon = getNotificationIcon();
    const id = randomUUID();
    const holdsDraft = process.platform === "win32" && !!canReply;
    const growing = holdsDraft && !plain;
    const content = {
        title: clampText(title, 256),
        body: clampText(body, 1024),
        silent,
    };
    const n = new Notification({
        ...content,
        // Linux has no reply field, and forgets a notification's click with
        // the process.
        ...(process.platform === "win32"
            ? {
                  id,
                  groupId: WAKE_TOAST_GROUP,
                  toastXml: wakeToastXml({
                      ...content,
                      id,
                      canReply,
                      growing,
                      data,
                      icon: path.join(ICONS_DIR, "icon.png"),
                  }),
              }
            : icon.isEmpty()
              ? {}
              : { icon }),
    });
    wakeNotifications.set(id, n);
    // A Windows toast that timed out has only moved into the Action Center,
    // where it can still be clicked and replied to.
    const onClose = (cb) =>
        n.on("close", (details) => {
            if (details?.reason !== "timedOut") cb();
        });
    onClose(() => wakeNotifications.delete(id));
    n.show();
    return {
        onClick: (cb) => n.on("click", cb),
        onClose,
        onTimedOut: (cb) =>
            n.on("close", (details) => {
                if (details?.reason === "timedOut") cb();
            }),
        holdsDraft,
        setMore: growing
            ? (text) =>
                  setToastText(app, {
                      appId: APP_USER_MODEL_ID,
                      tag: id,
                      group: WAKE_TOAST_GROUP,
                      text,
                  })
            : null,
        onReply: (cb) =>
            n.on("reply", (details, text) =>
                cb(String(details?.reply ?? text ?? "")),
            ),
        close: () => n.close(),
    };
}

// Replies for the page, kept until it is there to take them: `unsent` ones go
// back into the composer, the others are sent.
let wakeReplies = [];
let pageTakesReplies = false;
function replyInPage(reply) {
    if (pageTakesReplies && mainWindow && !mainWindow.isDestroyed())
        mainWindow.webContents.send("desktop-push:reply", reply);
    else wakeReplies.push(reply);
}
ipcMain.on("desktop-push:takes-replies", (_e, takes) => {
    pageTakesReplies = !!takes;
    if (!takes) return;
    const waiting = wakeReplies;
    wakeReplies = [];
    waiting.forEach(replyInPage);
});

/** A notification was clicked, here or after its process was gone. */
function openFromNotification(data) {
    const { roomId, eventId, userId, unsentReply } = data;
    if (unsentReply)
        replyInPage({
            roomId,
            eventId,
            userId,
            text: unsentReply,
            unsent: true,
        });
    const hash = pushRoomHash(data);
    if (pushWake) startFullApp(hash);
    // Already the full app: the page takes the room from the address the way it
    // does at a start.
    else if (mainWindow && !mainWindow.isDestroyed()) {
        showWindow("push notification clicked");
        if (hash && !unsentReply)
            mainWindow.webContents.send("desktop-push:open", hash);
    } else startHash = hash;
}

// Clicks and replies on Windows toasts whose process is gone. Kept until this
// process is either the full app or here for a push, and then taken at once.
let takesActivations = false;
let activations = [];
function activated(activation) {
    if (!takesActivations) {
        activations.push(activation);
        return;
    }
    const { data, text } = activation;
    if (text === null) openFromNotification(data);
    else if (pushWake) pushWake.reply(data, text);
    else if (text.trim())
        replyInPage({
            roomId: data.roomId,
            eventId: data.eventId,
            userId: data.userId,
            text: text.trim(),
            unsent: false,
        });
}
function takeActivations() {
    takesActivations = true;
    listenForActivations();
    const waiting = activations;
    activations = [];
    waiting.forEach(activated);
}
let listeningForActivations = false;
function listenForActivations(onEach) {
    if (process.platform !== "win32" || listeningForActivations) return;
    listeningForActivations = true;
    Notification.handleActivation((details) => {
        const activation = parseActivation(details);
        // Still ours: its own click or reply event follows.
        if (wakeNotifications.has(activation.id)) return;
        activated(activation);
        onEach?.();
    });
    // Electron tells Windows to deliver them here only once it has set up its
    // notifications, which this does. Without it, Windows would start a second
    // Zam for each.
    Notification.isSupported();
}

async function openPushPage() {
    const url = await appUrl();
    const win = new BrowserWindow({
        show: false,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            preload: path.join(__dirname, "pushWakePreload.cjs"),
        },
    });
    await win.loadURL(url + PUSH_PAGE_PATH);
    return {
        send: (channel, ...args) => {
            if (!win.isDestroyed()) win.webContents.send(channel, ...args);
        },
        close: () => {
            if (!win.isDestroyed()) win.destroy();
        },
    };
}

async function startPushWake() {
    const wake = createPushWake({
        openPage: openPushPage,
        showNotification: showWakeNotification,
        exit: () => app.quit(),
        onReply: ({ roomId, eventId, userId }, text) =>
            replyInPage({ roomId, eventId, userId, text, unsent: false }),
        onOpen: openFromNotification,
    });
    pushWake = wake;
    // Also once this is the full app, for a reply still on its way.
    ipcMain.on("push-wake:worker", (_e, id, message) =>
        wake.fromWorker(id, message),
    );
    // Started for a reply, it stays until that is out, pushes or not.
    const forToast = activations.length > 0;
    takeActivations();
    try {
        const listening = await desktopPush.listen();
        // Not once the user has opened Zam meanwhile.
        if (!listening && !forToast && pushWake === wake) app.quit();
    } catch (err) {
        console.error("[push] could not take delivery:", err);
        if (!forToast && pushWake === wake) app.quit();
    }
}

ipcMain.on("notify:show", (_e, payload) => {
    const { id, title, body, tag, silent } = payload || {};
    if (!Number.isFinite(id)) return;
    const report = (type, error) => {
        if (mainWindow && !mainWindow.isDestroyed())
            mainWindow.webContents.send("notify:event", { id, type, error });
    };
    if (!Notification.isSupported()) {
        console.warn("[notify] this system has no notification service");
        report("failed", "unsupported");
        return;
    }
    // Same tag = the previous popup is replaced, like Web Notification's tag.
    const tagStr = clampText(tag, 200);
    const previous = tagStr ? notificationIdByTag.get(tagStr) : undefined;
    if (previous !== undefined) {
        const old = liveNotifications.get(previous);
        forgetNotification(previous);
        try {
            old?.close();
        } catch {
            /* already gone */
        }
    }
    const icon = getNotificationIcon();
    const n = new Notification({
        // The OS's own replace-by-tag. Closing the previous popup above is not
        // enough on Windows: a toast that timed out into Action Center reports
        // "close" and drops out of our map, so the next one for that room
        // stacked beside it, and a catch-up burst filled the tray. Windows
        // replaces a toast with the same Tag + Group itself. Hashed, since a
        // Tag is capped at 64 characters and a room id can be longer.
        ...(tagStr && NATIVE_TAG_PLATFORMS.has(process.platform)
            ? { id: nativeTagId(tagStr), groupId: "zam" }
            : {}),
        title: clampText(title, 256),
        body: clampText(body, 1024),
        // Windows plays its own toast chime unless silenced; the app already
        // plays its own sound for loud notifications, so never double up.
        silent: process.platform === "win32" ? true : !!silent,
        ...(icon.isEmpty() ? {} : { icon }),
    });
    liveNotifications.set(id, n);
    if (tagStr) notificationIdByTag.set(tagStr, id);
    trimLiveNotifications();
    n.on("click", () => {
        showWindow("notification clicked");
        report("click");
    });
    n.on("failed", (_e, error) => {
        console.warn("[notify] not shown:", error);
        forgetNotification(id);
        report("failed", String(error || "refused"));
    });
    n.on("close", (details) => {
        // A Windows toast that timed out has only moved into Action Center:
        // keep it (up to MAX_LIVE_NOTIFICATIONS), so clicking or reading the
        // room can still take it down there without leaking indefinitely.
        if (details?.reason === "timedOut") {
            if (liveNotifications.has(id)) {
                timedOutNotifications.add(id);
                trimLiveNotifications();
            }
            return;
        }
        forgetNotification(id);
        report("close");
    });
    n.show();
});

ipcMain.on("notify:close", (_e, id) => {
    const n = liveNotifications.get(id);
    if (!n) return;
    forgetNotification(id);
    try {
        n.close();
    } catch {
        /* already gone */
    }
});

ipcMain.on("tray:set-minimize-to-close", (_e, enabled) => {
    minimizeToTrayOnClose = !!enabled;
});

// "Hide Zam from screen capture" (privacy settings). setContentProtection is
// WDA_EXCLUDEFROMCAPTURE on Windows 10 2004+ (capture sees what is behind the
// window, the user still sees it) and NSWindowSharingNone on macOS (apps using
// ScreenCaptureKit can still capture). Linux has no equivalent. Applies to every
// window, including the call pop-out and PiP, and to windows opened later.
let captureProtection = false;
const CAPTURE_PROTECTION_SUPPORTED =
    process.platform === "win32" || process.platform === "darwin";
function applyCaptureProtection(win) {
    if (!CAPTURE_PROTECTION_SUPPORTED || win.isDestroyed()) return;
    try {
        win.setContentProtection(captureProtection);
    } catch (err) {
        console.error("[capture-protection] failed:", err);
    }
}
ipcMain.on("window:set-capture-protection", (_e, enabled) => {
    if (captureProtection === !!enabled) return;
    captureProtection = !!enabled;
    for (const win of BrowserWindow.getAllWindows())
        applyCaptureProtection(win);
});
app.on("browser-window-created", (_e, win) => {
    syncPageFullscreen(win);
    if (captureProtection) applyCaptureProtection(win);
});

ipcMain.on("updates:quit-and-install", () => {
    if (!app.isPackaged) return;
    // The renderer writes the mid-call rejoin record (localStorage) just before
    // asking for this, and Chromium commits DOM storage in the background. Flush
    // it now so the restarted app finds the record (utils/updateRejoin).
    try {
        session.defaultSession.flushStorageData();
    } catch {
        // Best effort: the update still applies without the rejoin.
    }
    // A staged web bundle needs a reload, not a restart.
    if (lastUpdateStatus?.kind === "bundle") {
        void applyStagedBundle();
        return;
    }
    if (IS_PORTABLE) return;
    if (IN_FLATPAK) {
        void restartIntoFlatpakUpdate();
        return;
    }
    const version = lastUpdateStatus?.version;
    // A version that already failed to install once runs the installer with
    // its window: whatever stops it (a file in use, a process it cannot close,
    // a failed uninstall of the old version) is then on screen instead of
    // silently leaving the old version in place again.
    const silent = !updateGuard.isFailed(version);
    // Recorded before the installer starts, so a launch that still finds this
    // version running knows the install did not take (updateGuard.cjs).
    if (version) {
        let installer = null;
        try {
            installer = autoUpdater.installerPath
                ? path.basename(autoUpdater.installerPath)
                : null;
        } catch {
            installer = null;
        }
        updateGuard.beginInstall(version, {
            installer,
            exePath: process.execPath,
        });
    }
    // The window's close handler hides to tray unless isQuitting is set, so
    // set it first (mirrors the tray Quit item) or the quit below would just
    // minimise instead of restarting.
    const wasQuitting = isQuitting;
    isQuitting = true;
    // Force-run: the installer starts the new version when it is done. This is
    // quitAndInstall split in two, so a refused start (no installer file, a
    // start already under way) neither leaves a marker that reads as a failed
    // install next launch nor leaves the window set to quit on close.
    let started = false;
    recordRestartWindow();
    try {
        started = autoUpdater.install(silent, true);
    } catch (err) {
        updaterLog.error("could not start the installer:", err);
    }
    if (!started) {
        updaterLog.warn(`installer for ${version} did not start`);
        if (version) updateGuard.cancelInstall();
        restartWindowState.clear();
        isQuitting = wasQuitting;
        sendUpdateStatus({
            phase: "error",
            message: "The installer could not be started",
        });
        return;
    }
    // Re-sent so the renderer stops offering to apply the same version again.
    if (lastUpdateStatus) sendUpdateStatus(lastUpdateStatus);
    setImmediate(() => {
        // What quitAndInstall emits; electron-updater listens for it.
        require("electron").autoUpdater.emit("before-quit-for-update");
        app.quit();
    });
});

// --- Proxy (Settings > General > Network) ----------------------------------

// Zam's own proxy setting and call routing (proxy.cjs). Applied before the
// window loads; the page reports call servers so they can bypass it.
const proxyManager = createProxyManager({
    app,
    session,
    net,
    getWindow: () => mainWindow,
});
ipcMain.handle("proxy:info", () => proxyManager.info());
ipcMain.handle("proxy:set", (_e, prefs) => proxyManager.set(prefs));
ipcMain.handle("proxy:call-targets", (_e, hosts) =>
    proxyManager.addCallTargets(hosts),
);
ipcMain.handle("proxy:account", (_e, name) =>
    proxyManager.setAccount(String(name ?? "")),
);
ipcMain.handle("proxy:route", (_e, url) => proxyManager.route(url));
registerAccountRequests(ipcMain, net, proxyManager.accountSession);

// --- Native vault (vault.cjs) -----------------------------------------------

// App-private SQLite store outside Chromium's storage, so a full disk cannot
// take the account list with it. Created on first use, after app ready.
let vault = null;
const getVault = () => {
    if (!vault) {
        vault = createVault(
            path.join(app.getPath("userData"), "zam-vault.sqlite"),
        );
    }
    return vault;
};
ipcMain.handle("vault:call", (_e, method, argsJson) =>
    getVault().call(String(method), String(argsJson ?? "{}")),
);
app.on("will-quit", () => vault?.close());

// --- Run at startup (Settings > General > Desktop) -------------------------

const autostart = createAutostart({ app, inFlatpak: IN_FLATPAK });
ipcMain.handle("autostart:info", () => autostart.info());
ipcMain.handle("autostart:set", (_e, enabled) => autostart.set(enabled));
ipcMain.handle("autostart:set-start-minimized", (_e, on) =>
    autostart.setStartMinimized(on),
);
// Read once: a later window (macOS re-activate) is the user asking for it.
let startHiddenAtLogin = null;

// --- Rich presence (Settings > General) -----------------------------------

// Local listeners for MSC4544, Discord Rich Presence and game detection. Idle
// until the page asks; the page decides what any of it means.
const richPresence = createRichPresence({
    userDataDir: app.getPath("userData"),
    inFlatpak: IN_FLATPAK,
    // Discord's game list and app names, over net.fetch so the proxy applies.
    fetch: (url, init) => net.fetch(url, init),
    // The now-playing helper: zam-media.exe on Windows
    // (scripts/build-media-session.mjs), the MediaRemote adapter on macOS
    // (scripts/build-mediaremote-adapter.mjs). See mediaSession.cjs.
    mediaDir:
        process.platform === "win32"
            ? app.isPackaged
                ? process.resourcesPath
                : path.join(
                      app.getAppPath(),
                      "native",
                      "media-session",
                      "build",
                  )
            : app.isPackaged
              ? path.join(process.resourcesPath, "mediaremote")
              : path.join(app.getAppPath(), "native", "mediaremote-adapter"),
    // Steam game invites open their steam:// link (richPresence joinGame).
    openExternal: (url) => shell.openExternal(url),
    send: (event) => {
        gameGpuPause.onPresence(event);
        if (mainWindow && !mainWindow.isDestroyed())
            mainWindow.webContents.send("rich-presence:event", event);
    },
    log: (...args) => console.log("[rich-presence]", ...args),
});
ipcMain.handle("rich-presence:configure", (_e, want) =>
    richPresence.configure({
        local: want?.local === true,
        arrpc: want?.arrpc === true,
        scan: want?.scan === true,
        fake: want?.fake === true,
        media: want?.media === true,
        steam: want?.steam === true,
        autoRestartDiscord: want?.autoRestartDiscord === true,
        userId: typeof want?.userId === "string" ? want.userId : "",
        games: want?.games,
    }),
);
ipcMain.handle("rich-presence:programs", () =>
    richPresence.programs().catch(() => []),
);
// A media player's own icon, for a "Listening to" entry with no cover: its
// executable on Windows, its app bundle on macOS. Best effort; Linux has no
// lookup worth showing. A found icon is kept, a miss is tried again later.
const MEDIA_ICON_MISS_MS = 60 * 1000;
const mediaIcons = new Map(); // player id -> { at, icon }
const MAC_MEDIA_APPS = new Map([
    ["spotify", "/Applications/Spotify.app"],
    ["music", "/System/Applications/Music.app"],
]);
async function mediaPlayerIcon(playerId) {
    if (process.platform !== "win32" && process.platform !== "darwin")
        return null;
    const held = mediaIcons.get(playerId);
    if (held && (held.icon || Date.now() - held.at < MEDIA_ICON_MISS_MS))
        return held.icon;
    let icon = null;
    try {
        let exe = null;
        if (process.platform === "win32") {
            // SMTC names a player by its executable, e.g. "Spotify.exe".
            const want = playerId.replace(/\.exe$/i, "").toLowerCase();
            const running = await richPresence.programs();
            exe = running.find((p) => p.name.toLowerCase() === want)?.path;
        } else {
            const bundle = MAC_MEDIA_APPS.get(playerId);
            exe = bundle && fs.existsSync(bundle) ? bundle : null;
        }
        if (exe) {
            const img = await app.getFileIcon(exe, { size: "large" });
            if (!img.isEmpty())
                icon = { type: "image/png", data: new Uint8Array(img.toPNG()) };
        }
    } catch {
        icon = null;
    }
    mediaIcons.set(playerId, { at: Date.now(), icon });
    return icon;
}
// Pictures for presence, over net.fetch so the proxy setting applies.
const presenceImages = createPresenceImages({
    fetch: (url, init) => net.fetch(url, init),
    // A game with no Discord icon gets its executable's own.
    exeIcon: async (gameId) => {
        const exe = richPresence.gameExe(gameId);
        if (!exe) return null;
        // On Linux getFileIcon only returns the theme's generic executable
        // icon, which is worse than no picture.
        if (process.platform === "linux") return await linuxExeIconAsync(exe);
        // A Steam game's own icon is better than the executable's, which is
        // often a launcher or a generic one.
        if (process.platform === "win32") {
            const steam = windowsSteamIcon(exe);
            if (steam) return steam;
        }
        const icon = await app.getFileIcon(exe, { size: "large" });
        return icon.isEmpty()
            ? null
            : { type: "image/png", data: new Uint8Array(icon.toPNG()) };
    },
    mediaCover: (ref) => richPresence.mediaCover(ref),
    mediaIcon: mediaPlayerIcon,
});
ipcMain.handle("rich-presence:image", (_e, appId, ref) =>
    presenceImages.fetchImage(appId, ref),
);
ipcMain.handle("rich-presence:status", () => richPresence.refreshStatus());
ipcMain.handle("rich-presence:restart-discord", () =>
    richPresence.restartDiscord(),
);
ipcMain.handle("rich-presence:steam-debugging", (_e, enabled) =>
    richPresence.setSteamDebugging(enabled === true),
);
ipcMain.handle("rich-presence:restart-steam", () =>
    richPresence.restartSteam(),
);
ipcMain.handle("rich-presence:join-game", (_e, req) =>
    richPresence.joinGame(req),
);
app.on("will-quit", () => richPresence.stop());

// --- Discord favourite GIFs ----------------------------------------------

// Read-only read of Discord's synced favourite GIFs (discordFavourites.cjs).
// The read itself makes no network requests; refresh and download below do.
ipcMain.handle("discord-favourites:read", () => {
    const {
        readDiscordFavouriteGifs,
        discordFavouriteDirs,
    } = require("./discordFavourites.cjs");
    return readDiscordFavouriteGifs({
        dirs: discordFavouriteDirs(app.getPath("appData")),
    });
});
// Uploaded GIFs: refresh expiring links through the user's proxy and download
// the bytes here, over net.fetch so the network proxy setting applies.
ipcMain.handle("discord-favourites:refresh", (_e, proxyBase, urls, key) => {
    if (typeof proxyBase !== "string") {
        return { ok: false, error: "bad-proxy-url" };
    }
    const { refreshAttachmentUrls } = require("./discordAttachments.cjs");
    return refreshAttachmentUrls(
        proxyBase,
        Array.isArray(urls) ? urls.filter((u) => typeof u === "string") : [],
        (u, o) => net.fetch(u, o),
        typeof key === "string" ? key : "",
    );
});
ipcMain.handle("discord-favourites:download", (_e, url) => {
    if (typeof url !== "string") return { ok: false, error: "bad-url" };
    const { downloadAttachment } = require("./discordAttachments.cjs");
    return downloadAttachment(url, (u, o) => net.fetch(u, o));
});

// Link previews (linkPage.cjs): fetched here with a bot-style User-Agent and
// the user's proxy applied. Never throws; any failure is null.
const linkPageFetch = netRequestFetch(net);
ipcMain.handle("link-page:fetch", (_e, url, mode) =>
    fetchLinkPage(String(url), String(mode), {
        fetch: linkPageFetch,
        lookup: (h, o) => dns.promises.lookup(h, o),
    }),
);

// Plugin branch -> SHA lookups (gitRefs.cjs): the git ref advertisement, read
// with the git User-Agent through the same proxy-aware net fetch. Null on failure.
const gitRefsFetch = netRequestFetch(net);
ipcMain.handle("git-refs:fetch", (_e, owner, repo) => {
    const { fetchGitRefs } = require("./gitRefs.cjs");
    return fetchGitRefs(owner, repo, { fetch: gitRefsFetch });
});

// --- Call priority -------------------------------------------------------

// Raised while a call is connected (callPriority.cjs); the page says when.
const callPriority = createCallPriority(app);
let callActive = false;
let callNeedsTimers = false;
ipcMain.on("call:set-active", (e, active, opts) => {
    callActive = !!active;
    callNeedsTimers = callActive && opts?.needsTimers === true;
    gameGpuPause.onCallChange();
    callPriority.set(callActive, e.sender, { includeGpu: hardwareEncoding });
    // The default mic chain (FastEnhancer + AGC2) runs entirely on the native
    // AudioWorklet thread and WebRTC runs on native threads, so background
    // throttling stays ON and Chromium stops drawing/submitting GPU compositor
    // frames while Zam is occluded behind fullscreen games (e.g. Fortnite).
    // Only legacy timer-based mic stages (deepfilter drive / normalize) pass
    // `needsTimers: true` and disable background throttling while hidden.
    e.sender.setBackgroundThrottling(!callNeedsTimers);
    if (callActive && windowOutOfSight() && !rendererTrimTimer) {
        rendererTrimTimer = setTimeout(
            trimRendererIfIdle,
            RENDERER_TRIM_CALL_MS,
        );
        rendererTrimTimer.unref?.();
    }
});
app.on("will-quit", () => callPriority.restore());

// Right-click "Copy image": main copies the image as shown at once, then the
// page sends the original (a tile shows a smaller copy) as PNG, plus its own
// bytes when it is a JPEG, which replaces it. Only the latest copy's answer
// counts, and only for a short while, so a slow download can't overwrite
// something copied since.
const clipboardFiles = clipboardFilesSupported()
    ? createClipboardFiles(path.join(app.getPath("userData"), "copied-images"))
    : null;
const imageClipboard = { clipboard, ClipboardItem, files: clipboardFiles };
app.on("will-quit", () => clipboardFiles?.close());
let copyImageSeq = 0;
let copyImagePending = null; // { id, at }
const COPY_IMAGE_WINDOW_MS = 30_000;
ipcMain.on("context-menu:copy-image-data", async (e, id, png, jpeg, name) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) return;
    const pending = copyImagePending;
    if (!pending || pending.id !== id) return;
    copyImagePending = null;
    if (Date.now() - pending.at > COPY_IMAGE_WINDOW_MS) return;
    try {
        // Something else copied since (text, files): leave it.
        if (!(await clipboard.has("image/png"))) return;
        await writeClipboardImage(imageClipboard, { png, jpeg, name });
    } catch (err) {
        console.error("Failed to copy full-size image", err);
    }
});

// "Copy image" in Zam's own menu, which has the original's bytes at hand.
ipcMain.handle("context-menu:write-image", async (e, png, jpeg, name) => {
    if (!mainWindow || e.sender !== mainWindow.webContents)
        throw new Error("not the main window");
    if (!(await writeClipboardImage(imageClipboard, { png, jpeg, name })))
        throw new Error("not a PNG");
});

// Message actions the renderer offers for the next right-click (see the
// context-menu handler in createWindow). Set by a sendSync from the page, so it
// is stored before Chromium's context-menu event for the same click.
let pendingMessageActions = null;
ipcMain.on("context-menu:message-actions", (e, items) => {
    e.returnValue = null;
    if (!mainWindow || e.sender !== mainWindow.webContents) return;
    const valid = Array.isArray(items)
        ? items
              .slice(0, 20)
              .filter(
                  (it) =>
                      it &&
                      typeof it === "object" &&
                      typeof it.key === "string" &&
                      it.key.length > 0 &&
                      it.key.length <= 40 &&
                      typeof it.label === "string" &&
                      it.label.length > 0 &&
                      it.label.length <= 120 &&
                      (it.danger === undefined ||
                          typeof it.danger === "boolean"),
              )
              .map((it) => ({
                  key: it.key,
                  label: it.label,
                  danger: it.danger === true,
                  submenu: Array.isArray(it.submenu)
                      ? it.submenu
                            .slice(0, 20)
                            .filter(
                                (sub) =>
                                    sub &&
                                    typeof sub === "object" &&
                                    typeof sub.key === "string" &&
                                    sub.key.length > 0 &&
                                    sub.key.length <= 40 &&
                                    typeof sub.label === "string" &&
                                    sub.label.length > 0 &&
                                    sub.label.length <= 120,
                            )
                            .map((sub) => ({ key: sub.key, label: sub.label }))
                      : [],
              }))
        : [];
    pendingMessageActions = valid.length
        ? { items: valid, at: Date.now() }
        : null;
});

// --- GPU (Settings > Debug) ------------------------------------------------
//
// Hardware acceleration can be switched off for GPUs whose drivers misrender
// (black video, corrupt windows). Chromium only reads it at startup, so it is
// a file in userData applied before the app is ready, and takes effect on the
// next launch.
const gpuPrefsPath = () => path.join(app.getPath("userData"), "gpu-prefs.json");

function readGpuPrefs() {
    try {
        const prefs = JSON.parse(fs.readFileSync(gpuPrefsPath(), "utf8"));
        return prefs && typeof prefs === "object" ? prefs : {};
    } catch {
        return {};
    }
}

// Settings > Debug > GPU experiments (gpuDebug.cjs).
const gpuDebug = createGpuDebug({
    dir: app.getPath("userData"),
    platform: process.platform,
    flatpak: IN_FLATPAK,
    env: process.env,
    home: os.homedir(),
    readPrefs: readGpuPrefs,
    writePrefs: writeGpuPrefs,
});
ipcMain.handle("gpu:debug-get", () => gpuDebug.get());
ipcMain.handle("gpu:debug-set", (_e, options) => gpuDebug.set(options));
ipcMain.handle("gpu:debug-log", () => gpuDebug.readLog());
ipcMain.handle("gpu:debug-log-clear", () => gpuDebug.clearLog());

const hardwareAccelerationAtLaunch =
    readGpuPrefs().hardwareAcceleration !== false;
// Set by the crash-loop guard below: this one run goes without the GPU.
const gpuCrashLoopAtLaunch =
    hardwareAccelerationAtLaunch && !!readGpuPrefs().gpuCrashLoopAt;
// Set by gameGpuPause.cjs: a game is running and held the GPU's memory.
const gamePausedAtLaunch =
    hardwareAccelerationAtLaunch &&
    readGpuPrefs().gameGpuAuto === true &&
    !!readGpuPrefs().gamePausedAt;
if (
    !hardwareAccelerationAtLaunch ||
    gpuCrashLoopAtLaunch ||
    gamePausedAtLaunch
) {
    app.disableHardwareAcceleration();
} else {
    // Chromium gives up on the GPU after its third crash in a run, falling
    // back to software for the rest of it, and a few crashes later quits the
    // app ("GPU process isn't usable. Goodbye."). Running out of video memory
    // (a game holding it) crashes it over and over, and software video is
    // worse there than waiting, so let it keep restarting. Verified on
    // Electron 44: 20 GPU kills in a row and compositing stayed on the GPU.
    app.commandLine.appendSwitch("disable-gpu-process-crash-limit");
}

ipcMain.handle("idle:get", () => ({
    seconds: powerMonitor.getSystemIdleTime(),
    locked: powerMonitor.getSystemIdleState(1) === "locked",
}));

ipcMain.handle("gpu:info", async () => {
    let info;
    try {
        info = await app.getGPUInfo("complete");
    } catch (e) {
        info = { error: String(e?.message ?? e) };
    }
    const cl = app.commandLine;
    const switches = {};
    for (const name of [
        ...gpuDebug.switches.map(([name]) => name),
        "enable-features",
        "disable-features",
        "use-gl",
        "use-angle",
        "disable-accelerated-video-decode",
        "disable-accelerated-video-encode",
        "ozone-platform",
        "ozone-platform-hint",
    ]) {
        if (cl.hasSwitch(name)) switches[name] = cl.getSwitchValue(name);
    }
    if (cl.hasSwitch("ignore-gpu-blocklist")) {
        switches["ignore-gpu-blocklist"] = "";
    }
    const env = {};
    for (const name of [
        "XDG_SESSION_TYPE",
        "WAYLAND_DISPLAY",
        "DISPLAY",
        "LIBVA_DRIVER_NAME",
        "LIBVA_DRIVERS_PATH",
        "NVD_BACKEND",
        "NVD_LINEAR",
        "ZAM_NVIDIA_VULKAN_VIDEO",
        "ZAM_VK_LAYER",
        "ZAM_VK_FIXUP",
        "ZAM_NVENC",
        "FLATPAK_ID",
        ...Object.keys(gpuDebug.env),
    ]) {
        if (process.env[name]) env[name] = process.env[name];
    }
    const prefs = readGpuPrefs();
    return {
        hardwareAcceleration: prefs.hardwareAcceleration !== false,
        hardwareAccelerationAtLaunch,
        nvidiaVideo: IN_FLATPAK
            ? {
                  mode: prefs.nvidiaVideo ?? "auto",
                  activeAtLaunch: nvidiaVulkanVideo || nvidiaWaylandVideo,
                  detected: !!prefs.nvidiaDetected,
                  failedAt: prefs.nvidiaVulkanFailed ?? null,
              }
            : null,
        nvidiaEncode: IN_FLATPAK
            ? {
                  enabled: prefs.nvidiaEncode === true,
                  activeAtLaunch: nvidiaEncode,
              }
            : null,
        videoEncode: {
            enabled: prefs.videoEncode !== false && !prefs.videoEncodeCrashed,
            activeAtLaunch:
                process.platform === "linux"
                    ? hardwareVideoEncode
                    : hardwareAccelerationAtLaunch && !videoEncodeOffAtLaunch,
            crashedAt: prefs.videoEncodeCrashed?.at ?? null,
        },
        gameAuto: {
            enabled: prefs.gameGpuAuto === true,
            pausedAtLaunch: gamePausedAtLaunch,
        },
        skiaGraphite: {
            enabled: prefs.skiaGraphite === true,
            activeAtLaunch: skiaGraphiteAtLaunch,
            failedAt: prefs.skiaGraphiteFailed ?? null,
        },
        featureStatus: app.getGPUFeatureStatus(),
        info,
        switches,
        env,
    };
});

// zam.sh reads gpu-prefs.json with a shell pattern match, so it stays compact
// JSON.stringify output (no spaces).
function writeGpuPrefs(patch) {
    const prefs = { ...readGpuPrefs(), ...patch };
    for (const k of Object.keys(prefs)) {
        if (prefs[k] === undefined) delete prefs[k];
    }
    fs.writeFileSync(gpuPrefsPath(), JSON.stringify(prefs));
}

const gameGpuPause = createGameGpuPause({
    enabled: () => readGpuPrefs().gameGpuAuto === true,
    pausedAtLaunch: () => gamePausedAtLaunch,
    hardwareAccelerationOn: () => hardwareAccelerationAtLaunch,
    callActive: () => callActive,
    crashers: () => {
        const ids = readGpuPrefs().gameGpuCrashers;
        return Array.isArray(ids) ? ids : [];
    },
    writePrefs: writeGpuPrefs,
    relaunch: () => relaunchApp(),
    log: (msg) => mainLog.info("gameGpuPause", msg),
});
gameGpuPause.start();
app.on("will-quit", () => gameGpuPause.stop());

ipcMain.handle("gpu:set-game-auto", (_e, enabled) => {
    // Turning it off while paused ends the pause on the next launch, and
    // forgets the games that crashed the GPU.
    writeGpuPrefs({
        gameGpuAuto: enabled ? true : undefined,
        ...(enabled ? {} : { gameGpuCrashers: undefined }),
    });
});

// Settings > Debug: Chromium's memory by process and allocator, plus each
// process's resident memory as Task Manager counts it. One trace at a time:
// the recorder below and a one-off measure share it.
let memoryReportRunning = null;
function takeMemoryReport() {
    memoryReportRunning ??= (async () => {
        try {
            const { recordMemoryReport } = require("./memoryReport.cjs");
            const processes = await recordMemoryReport(
                contentTracing,
                app.getPath("temp"),
            );
            const metrics = app.getAppMetrics();
            return {
                processes: processes.map((p) => ({
                    ...p,
                    workingSetKb:
                        metrics.find((m) => m.pid === p.pid)?.memory
                            ?.workingSetSize ?? null,
                })),
            };
        } catch (e) {
            return { error: String(e?.message ?? e) };
        } finally {
            memoryReportRunning = null;
        }
    })();
    return memoryReportRunning;
}
ipcMain.handle("gpu:memory-report", () => takeMemoryReport());

// Memory over time: a report every `intervalMs` until stopped, kept here so
// it carries on with Settings closed. Two hours at the shortest interval.
const MEMORY_SAMPLES_MAX = 1440;
let memoryRecording = null;
function memoryRecordingState(from = 0) {
    const r = memoryRecording;
    if (!r) return { running: false, samples: [] };
    return {
        running: r.timer !== null,
        intervalMs: r.intervalMs,
        startedAt: r.startedAt,
        dropped: r.dropped,
        // Index of samples[0] in the whole recording, so the renderer can
        // ask for only what it hasn't seen.
        from: Math.max(from, r.dropped),
        samples: r.samples.slice(Math.max(0, from - r.dropped)),
    };
}
async function memoryRecordingTick(r) {
    const report = await takeMemoryReport();
    if (memoryRecording !== r) return;
    r.samples.push({ at: Date.now(), ...report });
    if (r.samples.length > MEMORY_SAMPLES_MAX) {
        r.samples.shift();
        r.dropped++;
    }
}
ipcMain.handle("gpu:memory-record-start", (_e, intervalMs) => {
    if (memoryRecording?.timer) clearInterval(memoryRecording.timer);
    const ms = Math.min(Math.max(Number(intervalMs) || 10000, 5000), 300000);
    const r = {
        intervalMs: ms,
        startedAt: Date.now(),
        dropped: 0,
        samples: [],
        timer: null,
    };
    r.timer = setInterval(() => void memoryRecordingTick(r), ms);
    memoryRecording = r;
    void memoryRecordingTick(r);
    return memoryRecordingState();
});
ipcMain.handle("gpu:memory-record-stop", () => {
    if (memoryRecording?.timer) {
        clearInterval(memoryRecording.timer);
        memoryRecording.timer = null;
    }
    return memoryRecordingState(Infinity);
});
ipcMain.handle("gpu:memory-record-get", (_e, from) =>
    memoryRecordingState(Math.max(0, Number(from) || 0)),
);

// Restart Chromium's GPU process so everything is drawn again from scratch.
// NVIDIA on Linux doesn't spill video memory into system RAM, so with a game
// holding it, allocations fail and tiles come out black, white or copied from
// elsewhere on screen, often without the GPU process crashing. A fresh one
// has none of that once memory is free again. Calls carry on through it
// (onGpuProcessGone in src/lib/matrix/livekitCall.ts).
let gpuRepaintAt = 0;
const isRepaintExit = () => Date.now() - gpuRepaintAt < 5000;
function isGpuProcess(pid) {
    // A pid from another pid namespace (Flatpak's sandbox) could name an
    // unrelated process out here.
    if (process.platform !== "linux") return true;
    try {
        return fs
            .readFileSync(`/proc/${pid}/cmdline`, "utf8")
            .includes("--type=gpu-process");
    } catch {
        return false;
    }
}
function repaintGpu() {
    gpuRepaintAt = Date.now();
    const pid = app.getAppMetrics().find((m) => m.type === "GPU")?.pid;
    if (pid && isGpuProcess(pid)) {
        try {
            process.kill(pid);
            return;
        } catch {
            /* fall through */
        }
    }
    // Chromium's own way to end the GPU process, from a throwaway window
    // (loading it never finishes).
    const w = new BrowserWindow({ show: false });
    w.loadURL("chrome://gpucrash").catch(() => {});
    setTimeout(() => w.destroy(), 3000);
}
ipcMain.handle("gpu:repaint", () => repaintGpu());

ipcMain.handle("gpu:set-hardware-acceleration", (_e, enabled) => {
    writeGpuPrefs({
        hardwareAcceleration: !!enabled,
        ...(enabled ? { videoEncodeCrashAttempts: undefined } : {}),
    });
});

// Read by zam.sh, which only takes "true".
ipcMain.handle("gpu:set-nvidia-encode", (_e, enabled) => {
    writeGpuPrefs({ nvidiaEncode: enabled ? true : undefined });
});

// Turning it on also forgets an encoder crash (encodeCrash.cjs).
ipcMain.handle("gpu:set-video-encode", (_e, enabled) => {
    writeGpuPrefs(
        enabled
            ? {
                  videoEncode: undefined,
                  videoEncodeCrashed: undefined,
                  videoEncodeCrashAttempts: undefined,
              }
            : { videoEncode: false },
    );
});

ipcMain.handle("gpu:set-h264-profile-fix", (_e, enabled) => {
    writeGpuPrefs({ h264ProfileFix: enabled ? undefined : false });
});

// Looked up once, when first asked for: it takes Windows a second or two.
let npuLookup = null;
const npuName = () => (npuLookup ??= findNpu());
// The launch flag only goes by the saved choice, so check that the NPU is
// still there before using it.
const webnnActive = async () => webnnAtLaunch && !!(await npuName());
ipcMain.handle("gpu:webnn-active", webnnActive);
ipcMain.handle("gpu:webnn-info", async () => {
    const npu = await npuName();
    return {
        npu,
        enabled: !!npu && readGpuPrefs().webnn === true,
        activeAtLaunch: await webnnActive(),
    };
});
ipcMain.handle("gpu:set-webnn", async (_e, enabled) => {
    if (enabled && !(await npuName())) throw new Error("no NPU");
    writeGpuPrefs({ webnn: enabled ? true : undefined });
});

// Freeze or free animated images (src/lib/gameQuiet.ts). Chromium applies it
// as an image loads, so the page sets the ones already up again.
ipcMain.handle("gpu:set-images-animated", (e, animated) => {
    e.sender.setImageAnimationPolicy(animated ? "animate" : "noAnimation");
});

ipcMain.handle("gpu:set-skia-graphite", (_e, enabled) => {
    writeGpuPrefs({
        skiaGraphite: enabled ? true : undefined,
        skiaGraphitePending: undefined,
        skiaGraphiteFailed: undefined,
    });
});

// "auto" | "vulkan" | "off" (see zam.sh). Choosing again forgets a fallback
// recorded after GPU crashes.
ipcMain.handle("gpu:set-nvidia-video", (_e, mode) => {
    writeGpuPrefs({
        nvidiaVideo: mode === "vulkan" || mode === "off" ? mode : undefined,
        nvidiaVulkanFailed: undefined,
    });
});

// zam.sh's sysfs check can miss NVIDIA (no connected outputs listed, odd
// driver names), so also ask Chromium which GPU it renders on. Recording it
// takes effect through zam.sh, so restart once to pick it up; the record
// stops that from repeating even if zam.sh still doesn't act on it.
async function detectNvidiaVideo() {
    const prefs = readGpuPrefs();
    if (
        !IN_FLATPAK ||
        onWayland ||
        nvidiaVulkanVideo ||
        !hardwareAccelerationAtLaunch ||
        prefs.nvidiaDetected ||
        prefs.nvidiaVideo === "off" ||
        prefs.nvidiaVulkanFailed ||
        process.env.ZAM_NVIDIA_VULKAN_VIDEO === "0"
    ) {
        return;
    }
    let info;
    try {
        info = await app.getGPUInfo("basic");
    } catch {
        return;
    }
    const devices = Array.isArray(info?.gpuDevice) ? info.gpuDevice : [];
    const active = devices.find((d) => d.active) ?? devices[0];
    if (active?.vendorId !== 0x10de) return;
    writeGpuPrefs({ nvidiaDetected: true });
    console.log("NVIDIA GPU detected; restarting for hardware video decode");
    recordRestartWindow();
    app.relaunch({ execPath: "/app/bin/zam", args: process.argv.slice(1) });
    isQuitting = true;
    app.quit();
}

// Whether a <video> is playing (src/lib/utils/videoPlaybackWatch.ts), and
// when the last one stopped.
let videoPlaying = false;
let videoStoppedAt = 0;
ipcMain.on("gpu:video-playing", (_e, playing) => {
    if (videoPlaying && !playing) videoStoppedAt = Date.now();
    videoPlaying = !!playing;
});

// Whether a call encodes video on the GPU right now (the page reads its
// sender's stats), and when that last stopped; see encodeCrash.cjs.
let hardwareEncoding = false;
let hardwareEncodingStoppedAt = 0;
ipcMain.on("gpu:hardware-encoding", (_e, encoding) => {
    if (hardwareEncoding && !encoding) hardwareEncodingStoppedAt = Date.now();
    hardwareEncoding = !!encoding;
    // Only raise the GPU process priority while actually encoding video on it;
    // lower it back to NORMAL as soon as hardware encoding stops.
    if (callActive && mainWindow && !mainWindow.isDestroyed()) {
        callPriority.set(true, mainWindow.webContents, {
            includeGpu: hardwareEncoding,
        });
    }
});

/** A crash recorded for another GPU, driver, or Chromium build than this run's:
 *  forget it, so hardware encoding is retried on the next launch. */
async function forgetStaleEncodeCrash() {
    const record = readGpuPrefs().videoEncodeCrashed;
    if (!record) return;
    let key = "";
    try {
        key = gpuDriverKey(await app.getGPUInfo("basic"));
    } catch {
        key = "";
    }
    if (encodeCrashApplies(record, key, process.versions.chrome)) return;
    mainLog.info(
        "encodeCrash",
        `GPU/driver/Chromium changed (${record.driver} / ${record.chrome || "?"} -> ${key} / ${process.versions.chrome}); hardware video encoding re-enabled`,
    );
    writeGpuPrefs({
        videoEncodeCrashed: undefined,
        videoEncodeCrashAttempts: undefined,
    });
}

// The GPU process never gives back what it has used: the video stack the
// first hardware-decoded video sets up (about 100 MB on Windows), decoders'
// memory after they close, whatever its allocators reserved. A fresh one holds
// about 50 MB. So once the window has been out of sight for a while, with no
// call and no video playing, start a fresh one (repaintGpu); what it needs
// comes back the next time it's used. Windows reports the process's committed
// memory (52 MB fresh against 250-440 MB after use, measured), so there a GPU
// process that is still small is left alone.
const GPU_RECYCLE_HIDDEN_MS = 2 * 60_000;
const GPU_RECYCLE_MIN_KB = 128 * 1024;
let gpuRecycleTimer = null;
// Once per spell out of sight: nothing new is drawn until the window is back.
let gpuRecycled = false;
// The page's own visibility (preload.cjs). On Windows it also goes hidden
// while other windows cover this one entirely, which isVisible() and
// isMinimized() don't see: a window kept open behind a browser or game all
// day otherwise never got a fresh GPU process (measured: 230 MB after 11 h).
let pageHidden = false;

function windowOutOfSight() {
    return (
        !!mainWindow &&
        !mainWindow.isDestroyed() &&
        (pageHidden || !mainWindow.isVisible() || mainWindow.isMinimized())
    );
}

ipcMain.on("window:page-hidden", (e, hidden) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (e.sender !== mainWindow.webContents) return;
    pageHidden = !!hidden;
    if (windowOutOfSight()) armGpuRecycle();
    else disarmGpuRecycle();
});

function recycleGpuIfIdle() {
    gpuRecycleTimer = null;
    if (gpuRecycled || !windowOutOfSight()) return;
    if (callActive || videoPlaying) {
        gpuRecycleTimer = setTimeout(recycleGpuIfIdle, GPU_RECYCLE_HIDDEN_MS);
        return;
    }
    const gpu = app.getAppMetrics().find((m) => m.type === "GPU");
    if (!gpu) return;
    const privateKb = gpu.memory?.privateBytes;
    if (privateKb !== undefined && privateKb < GPU_RECYCLE_MIN_KB) return;
    gpuRecycled = true;
    repaintGpu();
}

// The page's JS heap keeps whatever garbage and caches it built up while in
// use, since nothing prompts a collection once it stops drawing. Out of sight
// for a minute, ask V8 for a full collection; during long hidden calls, keep
// running V8 GC every 5 minutes (it only runs on the main JS thread and never
// touches AudioWorklet or WebRTC native threads) while continuing to skip the
// video capture reaper until the call ends.
const RENDERER_TRIM_HIDDEN_MS = 60_000;
const RENDERER_TRIM_CALL_MS = 5 * 60_000;
let rendererTrimTimer = null;
let rendererTrimmed = false;

async function trimRendererIfIdle() {
    rendererTrimTimer = null;
    if (!windowOutOfSight()) return;
    if (!callActive && rendererTrimmed) return;
    if (!callActive) rendererTrimmed = true;
    const dbg = mainWindow.webContents.debugger;
    let attachedHere = false;
    try {
        if (!dbg.isAttached()) {
            dbg.attach("1.3");
            attachedHere = true;
        }
        // Only a collection. Memory.forciblyPurgeJavaScriptMemory frees more,
        // but it does so by destroying the page's JS contexts: the window
        // comes back as a blank grey page with no script running (verified in
        // a bare BrowserWindow: executeJavaScript times out afterwards).
        await dbg.sendCommand("HeapProfiler.collectGarbage");
        if (!callActive) await reapVideoCaptureIfIdle(dbg);
    } catch (err) {
        console.error("renderer trim failed:", err);
    } finally {
        if (attachedHere) {
            try {
                dbg.detach();
            } catch {}
        }
    }
    if (callActive && windowOutOfSight() && !rendererTrimTimer) {
        rendererTrimTimer = setTimeout(
            trimRendererIfIdle,
            RENDERER_TRIM_CALL_MS,
        );
        rendererTrimTimer.unref?.();
    }
}

// The same collection for a window in sight that nobody is using
// (idleCollect.cjs says when).
const IDLE_COLLECT_CHECK_MS = 60_000;
let unfocusedSince = Date.now();
let idleCollectFloor = null;
let idleCollecting = false;

function idleInSightNow() {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    const focused = mainWindow.isFocused();
    return idleInSight({
        outOfSight: windowOutOfSight(),
        callActive,
        videoPlaying,
        systemIdleMs: powerMonitor.getSystemIdleTime() * 1000,
        unfocusedMs: focused ? null : Date.now() - unfocusedSince,
    });
}

async function collectIfIdleInSight() {
    if (idleCollecting || !idleInSightNow()) return;
    const dbg = mainWindow.webContents.debugger;
    // Someone else's session (trimRendererIfIdle, a debugging tool): next time.
    if (dbg.isAttached()) return;
    idleCollecting = true;
    let attachedHere = false;
    try {
        dbg.attach("1.3");
        attachedHere = true;
        const before = heapBytes(await dbg.sendCommand("Runtime.getHeapUsage"));
        // A reload starts a smaller heap than the last one was left with.
        if (idleCollectFloor !== null && before < idleCollectFloor) {
            idleCollectFloor = before;
        }
        if (!worthCollecting(before, idleCollectFloor)) return;
        if (!idleInSightNow()) return;
        await dbg.sendCommand("HeapProfiler.collectGarbage");
        idleCollectFloor = heapBytes(
            await dbg.sendCommand("Runtime.getHeapUsage"),
        );
    } catch (err) {
        console.error("idle collection failed:", err);
    } finally {
        idleCollecting = false;
        if (attachedHere) {
            try {
                dbg.detach();
            } catch {}
        }
    }
}

// Any enumerateDevices() (voice settings, self menu, sessions panel) starts
// Chromium's "video_capture" utility process, and it stays until the app quits:
// measured 15-42 MB private, 67-104 MB working set, idle. Killing it while idle
// is safe, since the next enumerateDevices respawns it on demand (verified in
// Electron 44). Killing it with a live camera track would break that camera, so
// this only kills when nothing of ours holds a video track: no other window
// (the call pop-out, anything else) that we don't query, no live video track in
// the main renderer, and no call. Any failure leaves the process alone.
// Runs inside trimRendererIfIdle's attached debugger session.
async function reapVideoCaptureIfIdle(dbg) {
    try {
        if (callActive || !windowOutOfSight()) return;
        const others = BrowserWindow.getAllWindows().filter(
            (w) => w !== mainWindow && !w.isDestroyed(),
        );
        if (others.length) return;
        const group = "zam-reaper";
        let live;
        try {
            const proto = await dbg.sendCommand("Runtime.evaluate", {
                expression: "MediaStreamTrack.prototype",
                objectGroup: group,
            });
            if (proto.exceptionDetails || !proto.result?.objectId) return;
            const query = await dbg.sendCommand("Runtime.queryObjects", {
                prototypeObjectId: proto.result.objectId,
                objectGroup: group,
            });
            if (!query.objects?.objectId) return;
            const counted = await dbg.sendCommand("Runtime.callFunctionOn", {
                objectId: query.objects.objectId,
                functionDeclaration: VIDEO_TRACK_COUNT_FUNCTION,
                returnByValue: true,
            });
            if (counted.exceptionDetails) return;
            live = counted.result?.value;
        } finally {
            try {
                await dbg.sendCommand("Runtime.releaseObjectGroup", {
                    objectGroup: group,
                });
            } catch {}
        }
        // Re-check after the awaits: a call may have started or the window
        // may have come back into sight in the meantime.
        if (typeof live !== "number" || live !== 0) return;
        if (callActive || !windowOutOfSight()) return;
        const pid = findVideoCaptureService(app.getAppMetrics());
        if (pid === undefined) return;
        process.kill(pid);
        mainLog.info("video capture service stopped", `pid=${pid}`);
    } catch {
        // Uncertain (debugger refused, process already gone): leave it alone.
    }
}

function armGpuRecycle() {
    if ((!rendererTrimmed || callActive) && !rendererTrimTimer) {
        rendererTrimTimer = setTimeout(
            trimRendererIfIdle,
            callActive ? RENDERER_TRIM_CALL_MS : RENDERER_TRIM_HIDDEN_MS,
        );
        rendererTrimTimer.unref?.();
    }
    if (!hardwareAccelerationAtLaunch || gpuRecycled || gpuRecycleTimer) return;
    gpuRecycleTimer = setTimeout(recycleGpuIfIdle, GPU_RECYCLE_HIDDEN_MS);
}

function disarmGpuRecycle() {
    clearTimeout(rendererTrimTimer);
    rendererTrimTimer = null;
    rendererTrimmed = false;
    clearTimeout(gpuRecycleTimer);
    gpuRecycleTimer = null;
    if (gpuRecycled) announceGpuRecycled();
    gpuRecycled = false;
}

// Back in sight after a recycle. Everything the old GPU process held is gone:
// the hardware decoders and frames of looping GIF videos, and the page's
// raster tiles. Chromium does not reliably rebuild those on its own (seen:
// white boxes and stale, overlapping rows on scroll), so the page is told to
// reload its videos (src/lib/actions/reviveOnReturn.ts) and is repainted
// whole.
function announceGpuRecycled() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const wc = mainWindow.webContents;
    if (wc.isDestroyed()) return;
    wc.send("gpu:recycled");
    wc.invalidate();
}

// Watchdog for runaway GPU and input-hook utility process memory
// (gpuMemoryGuard.cjs). Runs every 15s using app.getAppMetrics() so a leaking
// GPU process or backed-up uiohook TSFN queue is recycled before exhausting
// system RAM.
const MEMORY_GUARD_INTERVAL_MS = 15_000;
const memoryGuard = createMemoryGuard();
let memoryGuardTimer = null;

function runMemoryGuard() {
    const metrics = app.getAppMetrics();
    const outOfSight = windowOutOfSight();
    const decision = memoryGuard.evaluate({
        metrics,
        now: Date.now(),
        outOfSight,
        hardwareEncoding,
        hardwareAcceleration: hardwareAccelerationAtLaunch,
    });
    if (decision.recycleGpu) {
        mainLog.warn(
            "memoryGuard",
            `recycling runaway GPU process (${Math.round(decision.gpuMemoryKb / 1024)} MB >= ${Math.round(decision.gpuLimitKb / 1024)} MB, outOfSight=${outOfSight}, callActive=${callActive}): ${formatMemoryBreakdown(metrics)}`,
        );
        if (decision.disableGpuNextRun) {
            mainLog.warn(
                "memoryGuard",
                "repeated emergency GPU recycles; disabling hardware acceleration on next launch",
            );
            try {
                writeGpuPrefs({ gpuCrashLoopAt: Date.now() });
            } catch {
                /* best effort */
            }
        }
        repaintGpu();
        if (outOfSight) {
            gpuRecycled = true;
        } else {
            setTimeout(() => {
                if (!windowOutOfSight()) announceGpuRecycled();
                else gpuRecycled = true;
            }, 1000).unref?.();
        }
        if (
            decision.notifyCrashLoop &&
            mainWindow &&
            !mainWindow.isDestroyed()
        ) {
            mainWindow.webContents.send("gpu:process-gone", "crash-loop");
        }
    }
    if (decision.recycleInputHook) {
        mainLog.warn(
            "memoryGuard",
            `recycling runaway input hook process (${Math.round(decision.inputHookMemoryKb / 1024)} MB >= ${Math.round(decision.inputHookLimitKb / 1024)} MB): ${formatMemoryBreakdown(metrics)}`,
        );
        globalHotkeys.recycle();
    }
}

function startMemoryGuard() {
    if (memoryGuardTimer) return;
    memoryGuardTimer = setInterval(runMemoryGuard, MEMORY_GUARD_INTERVAL_MS);
    memoryGuardTimer.unref?.();
    setInterval(collectIfIdleInSight, IDLE_COLLECT_CHECK_MS).unref?.();
}

app.on("will-quit", () => {
    clearInterval(memoryGuardTimer);
    memoryGuardTimer = null;
});

// Every helper-process exit (GPU, utility, plugin...) leaves a line in main.log,
// so a crash that only shows as a blank or frozen window can be explained later.
// Listeners below still do their own work; this one only records.
app.on("child-process-gone", (_e, details) => {
    mainLog.warn(
        "child-process-gone",
        `type=${details.type} reason=${details.reason} exitCode=${details.exitCode}` +
            (details.serviceName ? ` service=${details.serviceName}` : "") +
            (details.name ? ` name=${details.name}` : ""),
    );
});

// If the Vulkan path makes the GPU process crash, Chromium falls back to
// software rendering for this run; record it so the next launch goes back to
// the GL path, unless the user chose Vulkan in Settings. The Vulkan path fails
// importing decoded frames, so only crashes while video plays count: other
// GPU crashes (some NVIDIA setups crash on shaders now and then) would
// otherwise turn hardware decoding off for nothing.
let gpuCrashes = 0;
app.on("child-process-gone", (_e, details) => {
    if (!nvidiaVulkanVideo || details.type !== "GPU") return;
    if (gpuDebug.keepAfterCrash) return;
    if (details.reason === "clean-exit" || details.reason === "killed") return;
    if (isRepaintExit()) return;
    if (!videoPlaying && Date.now() - videoStoppedAt > 5000) return;
    if (++gpuCrashes < 2 || readGpuPrefs().nvidiaVideo === "vulkan") return;
    writeGpuPrefs({ nvidiaVulkanFailed: Date.now() });
});

// A game holding the video memory: restart without the GPU while it runs
// (opt-in, Settings > Debug). The game state is fed from rich presence.
app.on("child-process-gone", (_e, details) => {
    if (details.type !== "GPU" || isQuitting) return;
    // "killed" counts: our own kills are repaints, and the rest are the
    // system taking it down, which is what running out of memory looks like.
    if (details.reason === "clean-exit" || isRepaintExit()) return;
    gameGpuPause.onGpuExit();
});

// A crash while a call encodes on the GPU: the encoder took the GPU process
// down. Encode in software from now on (encodeCrash.cjs); the page keeps
// this run's calls off the GPU, later launches start without it.
app.on("child-process-gone", (_e, details) => {
    if (details.type !== "GPU") return;
    const now = Date.now();
    const counts = encodeCrashCounts({
        reason: details.reason,
        encoding: hardwareEncoding,
        stoppedAt: hardwareEncodingStoppedAt,
        now,
        repaint: isRepaintExit(),
        isQuitting,
    });
    if (!counts || !hardwareAccelerationAtLaunch) return;
    hardwareEncoding = false;
    if (callActive && mainWindow && !mainWindow.isDestroyed()) {
        callPriority.set(true, mainWindow.webContents, { includeGpu: false });
    }
    const { attempts, tripped } = recordEncodeCrashAttempt(
        readGpuPrefs().videoEncodeCrashAttempts,
        now,
    );
    if (!tripped) {
        writeGpuPrefs({ videoEncodeCrashAttempts: attempts });
        mainLog.warn(
            "encodeCrash",
            `GPU process ${details.reason} while encoding video (${attempts.length}/2 before persistent software fallback)`,
        );
        return;
    }
    void app
        .getGPUInfo("basic")
        .then(gpuDriverKey, () => "")
        .then((driver) => {
            mainLog.warn(
                "encodeCrash",
                `GPU process ${details.reason} repeatedly while encoding video on the GPU (${driver || "unknown GPU"}); hardware video encoding off`,
            );
            writeGpuPrefs({
                videoEncodeCrashed: {
                    driver,
                    chrome: process.versions.chrome,
                    at: now,
                },
                videoEncodeCrashAttempts: undefined,
            });
            if (mainWindow && !mainWindow.isDestroyed())
                mainWindow.webContents.send("gpu:encode-crashed");
        });
});

// Any GPU-process exit, crash or not, leaves the page's WebRTC video stuck in
// software until it moves its peer connections to a new window
// (src/lib/matrix/webrtcRealm.ts).
app.on("child-process-gone", (_e, details) => {
    if (details.type !== "GPU") return;
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send("gpu:process-gone", details.reason);
});

// With Chromium's crash limit off, a GPU that can't start at all (a broken
// driver) would restart forever with nothing drawn. That many exits this
// close together is a loop, not memory pressure: start over without the GPU
// for one run. During an active call, don't force-relaunch (which would drop
// the call), but still warn once per window and notify the renderer so it can
// drop GPU work; relaunch only once the call ends.
const GPU_CRASH_LOOP_EXITS = 10;
const GPU_CRASH_LOOP_MS = 60_000;
const gpuExitTimes = [];
let gpuCrashLoopWarnedAt = 0;
if (gpuCrashLoopAtLaunch) writeGpuPrefs({ gpuCrashLoopAt: undefined });
app.on("child-process-gone", (_e, details) => {
    if (details.type !== "GPU" || !hardwareAccelerationAtLaunch) return;
    if (details.reason === "clean-exit" || isRepaintExit()) return;
    const now = Date.now();
    gpuExitTimes.push(now);
    while (gpuExitTimes[0] < now - GPU_CRASH_LOOP_MS) gpuExitTimes.shift();
    if (gpuExitTimes.length < GPU_CRASH_LOOP_EXITS) return;
    if (callActive) {
        if (now - gpuCrashLoopWarnedAt >= GPU_CRASH_LOOP_MS) {
            gpuCrashLoopWarnedAt = now;
            mainLog.warn(
                "gpu",
                `GPU process exited ${gpuExitTimes.length} times in ${Math.round(GPU_CRASH_LOOP_MS / 1000)}s during an active call; deferring software relaunch until call ends`,
            );
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send("gpu:process-gone", "crash-loop");
            }
        }
        return;
    }
    mainLog.warn(
        "gpu",
        `GPU process exited ${gpuExitTimes.length} times in ${Math.round(GPU_CRASH_LOOP_MS / 1000)}s; restarting without the GPU`,
    );
    console.error("GPU process keeps exiting; restarting without the GPU");
    writeGpuPrefs({ gpuCrashLoopAt: now });
    relaunchApp();
});

function relaunchApp() {
    recordRestartWindow();
    gpuDebug.confirm();
    // In Flatpak, start over through the launcher so zypak and the libva
    // setup in zam.sh apply again; process.execPath is the bare Electron.
    app.relaunch(
        IN_FLATPAK
            ? { execPath: "/app/bin/zam", args: process.argv.slice(1) }
            : undefined,
    );
    isQuitting = true;
    app.quit();
}

ipcMain.on("app:relaunch", relaunchApp);

// --- Screen sharing --------------------------------------------------------
//
// Electron >= 17 rejects every getDisplayMedia() call unless the app installs
// a display-media request handler, so the in-app screenshare button silently
// failed in the packaged desktop app. macOS can hand the choice to the OS
// picker (useSystemPicker); everywhere else we enumerate sources here and ask
// the renderer to show an in-app picker (src/lib/components/layout/
// ScreenSharePicker.svelte), then resolve the pending callback with its answer.
//
// Intercepting at the handler means ANY getDisplayMedia() caller works,
// including LiveKit's internals, which we do not control.

const SHARE_PICK_TIMEOUT_MS = 120000;
// requestId -> {callback, timer, audio, appTargets, sourceIds}
const pendingShareRequests = new Map();
// Per-application share audio (appAudio.cjs); null backend where there is
// none, and then "system" falls back to Electron's loopback on Windows.
const appAudio = createAppAudio(app);
app.on("will-quit", () => appAudio.stop());
ipcMain.on("share-audio:stop", () => appAudio.stop());
// Native Windows window share (nativeShare.cjs): the page sends its settings
// before each share; nativeShare sanitises them and applies them at the next
// grant.
// OBS game-capture hook files (obsHook.cjs), used by window shares when the
// setting is on. Downloaded on demand from OBS's GitHub release.
const obsHook = createObsHook({
    app,
    fetchFn: (url, init) => net.fetch(url, init),
});
const nativeShare = createNativeShare(app, {
    obsHookDir: () => obsHook.hookDir(),
});
ipcMain.handle("obs-hook:status", () => obsHook.status());
ipcMain.handle("obs-hook:install", () => obsHook.install());
ipcMain.handle("obs-hook:remove", () => obsHook.remove());
ipcMain.handle("native-share:borderless-supported", () =>
    nativeShare.borderlessSupported(),
);
app.on("will-quit", () => nativeShare.stop());
ipcMain.on("native-share:configure", (e, cfg) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) return;
    nativeShare.configure(cfg);
});
// A capture setting changed mid-share: a new helper for the same window, with
// the configuration the page just sent.
ipcMain.handle("native-share:relaunch", (e) => {
    if (!mainWindow || e.sender !== mainWindow.webContents) return false;
    return nativeShare.relaunch({ webContents: e.sender });
});
// A reload or a crashed page can't stop its share or call any more.
app.on("web-contents-created", (_e, contents) => {
    const end = () => {
        if (mainWindow && contents === mainWindow.webContents) {
            appAudio.stop();
            nativeShare.stop();
            if (callActive || callNeedsTimers || hardwareEncoding) {
                callActive = false;
                callNeedsTimers = false;
                hardwareEncoding = false;
                callPriority.restore();
                gameGpuPause.onCallChange();
                if (!contents.isDestroyed()) {
                    try {
                        contents.setBackgroundThrottling(true);
                    } catch {}
                }
            }
        }
    };
    contents.on("render-process-gone", end);
    contents.on("did-navigate", end);
});
let nextShareRequestId = 1;

// While the picker is open, the applications with audio are looked up again: an
// app only has a stream while it plays, so one started (or resumed) after the
// picker opened would otherwise be missing from the list.
const SHARE_APPS_REFRESH_MS = 2000;
function shareAppList(apps) {
    return apps.map((a) => ({ id: a.id, name: a.name, active: a.active }));
}
function refreshShareApps(requestId, backend) {
    setTimeout(async () => {
        if (!pendingShareRequests.has(requestId)) return;
        try {
            const apps = await backend.listApps();
            const pending = pendingShareRequests.get(requestId);
            if (!pending || !mainWindow || mainWindow.isDestroyed()) return;
            // Kept, not replaced: a pick may name an app that just went quiet.
            for (const a of apps) pending.appTargets.set(a.id, a.target);
            mainWindow.webContents.send("screenshare:audio-apps", {
                requestId,
                apps: shareAppList(apps),
            });
        } catch (err) {
            console.error("share audio app refresh failed:", err);
        }
        refreshShareApps(requestId, backend);
    }, SHARE_APPS_REFRESH_MS);
}

// Granting nothing makes getDisplayMedia() reject with NotAllowedError, which
// the renderer already treats as "the user dismissed the picker" (no toast).
function denyShareRequest(pending) {
    clearTimeout(pending.timer);
    try {
        pending.callback({});
    } catch (err) {
        // Reached from an ipcMain listener and from a setTimeout — in both a
        // throw would be an UNCAUGHT main-process exception, i.e. the app dies.
        console.error("screen-share denial failed:", err);
    }
}

// What "system" means here: Zam's own capture that leaves Zam out, else
// Electron's loopback (Windows and macOS; asking for it elsewhere would fail
// the whole request), else nothing.
function systemAudioMode(backend) {
    if (backend) return "exclude-self";
    if (process.platform === "darwin") return macSystemAudio(os.release());
    return process.platform === "win32" ? "loopback" : null;
}

// Tell the page how the share's audio turned out, so it isn't left waiting:
// appAudio.cjs sends "share-audio:ready" for a capture, this for the rest
// ("failed": the capture the user picked didn't start).
function sendShareAudioNone(requestId, kind = "none") {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    try {
        mainWindow.webContents.send("share-audio:ready", {
            id: requestId,
            kind,
        });
    } catch (err) {
        console.error("share audio notify failed:", err);
    }
}

function resolveShareRequest(requestId, sourceId, sourceName, audioChoice) {
    const pending = pendingShareRequests.get(requestId);
    if (!pending) return; // already timed out or answered twice
    pendingShareRequests.delete(requestId);
    // Grant only a source we actually enumerated for THIS request, so a
    // compromised renderer cannot name an arbitrary capture target. Anything
    // else — a cancellation, a stale id, a forged one — denies.
    if (!sourceId || !pending.sourceIds.has(sourceId)) {
        denyShareRequest(pending);
        return;
    }
    clearTimeout(pending.timer);
    const streams = { video: { id: sourceId, name: sourceName || "" } };
    const backend = pending.audio ? appAudio.backend : null;
    // Like the source, an app target can only be one this request offered.
    const plan = pending.audio
        ? resolveShareAudio(
              audioChoice,
              sourceId,
              {
                  system: pending.audio.system,
                  systemTarget: backend?.systemTarget ?? null,
                  windowTarget: (id) => backend?.windowTarget(id) ?? null,
              },
              pending.appTargets,
          )
        : { kind: "none" };
    if (plan.kind === "loopback") streams.audio = "loopback";
    // A window the native helper serves (nativeShare.cjs) is granted only
    // once the helper has started (or failed). Chromium's window capture
    // draws the yellow capture border for as long as it runs, and the
    // helper's start can take seconds (the OBS hook waits 3 s for a frame
    // from a non-game before falling back). With the helper running, Chromium
    // gets Zam's own frame instead: tab capture draws no border, and its
    // frames are never sent (the page's placeholder carries the helper's).
    // Without it, the window itself is granted, as before.
    const win = mainWindow && !mainWindow.isDestroyed() ? mainWindow : null;
    const native = win
        ? nativeShare
              .maybeStart({ requestId, sourceId, webContents: win.webContents })
              .catch((err) => {
                  console.error("native share start failed:", err);
                  return false;
              })
        : Promise.resolve(false);
    void native.then((started) => {
        try {
            const frame =
                started && mainWindow && !mainWindow.isDestroyed()
                    ? mainWindow.webContents.mainFrame
                    : null;
            pending.callback(frame ? { ...streams, video: frame } : streams);
        } catch (err) {
            console.error("screen-share grant failed:", err);
        }
        startGrantedShareAudio(pending, plan, backend, requestId);
    });
}

// The picked audio of a granted share: Zam's own capture, or a "none" or
// "failed" notice so the page isn't left waiting.
function startGrantedShareAudio(pending, plan, backend, requestId) {
    if (!pending.audio) return;
    if (plan.kind !== "capture" || !backend || !mainWindow) {
        sendShareAudioNone(requestId);
        return;
    }
    backend
        .start(plan.target, mainWindow.webContents, requestId)
        .then((ok) => {
            if (!ok) sendShareAudioNone(requestId, "failed");
        })
        .catch((err) => {
            console.error("share audio capture failed:", err);
            sendShareAudioNone(requestId, "failed");
        });
}

// Apple's picker (macOS 15+), which needs no screen recording permission.
// Electron's useSystemPicker answers with this same source but never with
// audio, so it is granted by hand: "window:-4:<n>" is Chromium's id for "ask
// the system picker" (kMacOsNativePickerId, Electron lib/browser/api/
// session.ts), with a new number for each share.
let nextMacPickerId = -1;
function grantMacPicker(request, callback) {
    const streams = {
        video: { id: `window:-4:${nextMacPickerId--}`, name: "" },
    };
    // Apple's picker doesn't mention audio, so only Zam's own shares carry
    // it (there it's a setting), never a widget's.
    const own =
        displayRequesterOrigin(
            request.frame ? request.frame.origin : request.securityOrigin,
            appOrigins(),
        ) === null;
    if (request.audioRequested && own && systemAudioMode(null))
        streams.audio = "loopback";
    callback(streams);
}

function setupDisplayMediaHandler() {
    if (process.platform === "darwin" && macHasSystemPicker(os.release())) {
        session.defaultSession.setDisplayMediaRequestHandler((request, cb) => {
            try {
                grantMacPicker(request, cb);
            } catch (err) {
                console.error("screen-share grant failed:", err);
                cb({});
            }
        });
        return;
    }
    session.defaultSession.setDisplayMediaRequestHandler(
        async (request, callback) => {
            let sources = [];
            // null for the app itself; a widget or embed's origin otherwise.
            // Shown by the picker, never a reason to refuse (permissions.cjs).
            const requesterOrigin = displayRequesterOrigin(
                request.frame ? request.frame.origin : request.securityOrigin,
                appOrigins(),
            );
            const audioRequested = !!request.audioRequested;
            const backend = audioRequested ? appAudio.backend : null;
            const [, apps] = await Promise.all([
                desktopCapturer
                    .getSources({
                        types: ["screen", "window"],
                        thumbnailSize: { width: 320, height: 180 },
                    })
                    .then((s) => (sources = s))
                    .catch((err) =>
                        console.error(
                            "desktopCapturer.getSources failed:",
                            err,
                        ),
                    ),
                backend
                    ? backend.listApps().catch((err) => {
                          console.error("share audio app list failed:", err);
                          return [];
                      })
                    : [],
            ]);
            const audio = audioRequested
                ? {
                      system: systemAudioMode(backend),
                      windowApp: !!backend && backend.name === "wasapi",
                      apps: shareAppList(apps),
                  }
                : null;
            if (!sources.length || !mainWindow || mainWindow.isDestroyed()) {
                callback({});
                return;
            }
            const requestId = nextShareRequestId++;
            const timer = setTimeout(() => {
                const pending = pendingShareRequests.get(requestId);
                if (!pending) return;
                pendingShareRequests.delete(requestId);
                denyShareRequest(pending);
                if (mainWindow && !mainWindow.isDestroyed()) {
                    try {
                        mainWindow.webContents.send(
                            "screenshare:cancel",
                            requestId,
                        );
                    } catch (err) {
                        // We are inside a setTimeout, so a throw here would be
                        // an UNCAUGHT main-process exception. The webContents
                        // can be torn down between the guard above and this
                        // send; the request is already denied either way, so
                        // there is nothing to recover — just note it.
                        console.error(
                            "screen-share cancel notify failed:",
                            err,
                        );
                    }
                }
            }, SHARE_PICK_TIMEOUT_MS);
            pendingShareRequests.set(requestId, {
                callback,
                timer,
                audio,
                appTargets: new Map(apps.map((a) => [a.id, a.target])),
                sourceIds: new Set(sources.map((s) => s.id)),
            });
            // From here the pending entry (and its 120s timer) already exist,
            // so a throw — a disposed thumbnail, a webContents torn down
            // between the guard above and now — would leave getDisplayMedia()
            // hanging with no picker until the timeout. Deny at once instead.
            try {
                mainWindow.webContents.send("screenshare:request", {
                    requestId,
                    requesterOrigin,
                    audioRequested,
                    audio,
                    sources: sources.map((s) => ({
                        id: s.id,
                        name: s.name,
                        displayId: s.display_id,
                        thumbnailDataUrl: s.thumbnail.isEmpty()
                            ? null
                            : s.thumbnail.toDataURL(),
                    })),
                });
                if (backend) refreshShareApps(requestId, backend);
            } catch (err) {
                console.error("screen-share picker dispatch failed:", err);
                const pending = pendingShareRequests.get(requestId);
                if (pending) {
                    pendingShareRequests.delete(requestId);
                    denyShareRequest(pending); // also clears the timer
                }
            }
        },
    );
}

// sourceName is display-only (it labels the granted stream); the capture
// target is authorised by sourceId alone. Even so it comes from the renderer,
// so clamp its length and strip control characters (audit SEC-L11) — a
// compromised renderer must not be able to inject newlines / control sequences
// into logs or any UI that later shows the stream name.
function sanitizeSourceName(raw) {
    if (typeof raw !== "string") return "";
    // Drop C0 control chars + DEL (newlines/tabs included), then clamp length.
    let out = "";
    for (const ch of raw) {
        const code = ch.codePointAt(0);
        if (code >= 0x20 && code !== 0x7f) out += ch;
        if (out.length >= 256) break;
    }
    return out;
}

// The payload comes from the renderer and is therefore untrusted: validate
// every field before it reaches a Map key or the capture callback. A throw in
// an ipcMain listener is an uncaught main-process exception — it kills the app.
ipcMain.on("screenshare:respond", (_e, payload) => {
    const { requestId, sourceId, sourceName, audio } = payload || {};
    const id = Number(requestId);
    // Unknown/stale/garbage ids stay a silent no-op, as before.
    if (!Number.isFinite(id) || !pendingShareRequests.has(id)) return;
    // Only a non-empty string is a pick; anything else is a cancellation.
    const picked = typeof sourceId === "string" && sourceId ? sourceId : null;
    const name = sanitizeSourceName(sourceName);
    // Checked against what this request offered, in resolveShareAudio.
    const audioChoice =
        typeof audio === "string" ? audio.slice(0, 300) : "none";
    resolveShareRequest(id, picked, name, audioChoice);
});

// Only ever hand http(s) URLs to the OS shell (audit SEC-M7). Blocking every
// other scheme stops a hostile message link from launching an arbitrary OS
// handler via ftp:/magnet:/mailto:/… — the renderer's sanitizer already strips
// file:/smb:/javascript: from message hrefs, so this is defense-in-depth behind
// it. Also block loopback/localhost/private networks so a link can't reach a
// service bound to the user's own machine or LAN (localhost/LAN SSRF). Anything
// that fails to parse, or is not a safe web URL, is dropped (never opened).
// Implementation in ./serverGuards.cjs.
function openExternalSafely(rawUrl) {
    if (isSafeExternalUrl(rawUrl)) shell.openExternal(rawUrl);
}

// --- Window state --------------------------------------------------------
//
// Size, position and maximised state are saved to userData and restored on
// the next launch. Position is best-effort: on Wayland the compositor places
// windows itself and ignores it, but size and maximised still apply.

function windowStatePath() {
    return path.join(app.getPath("userData"), "window-state.json");
}

function loadWindowState() {
    let text = "";
    try {
        text = fs.readFileSync(windowStatePath(), "utf8");
    } catch {
        // First launch: no file yet, use the defaults.
    }
    return fitToDisplays(
        parseWindowState(text),
        screen.getAllDisplays().map((d) => d.workArea),
    );
}

function saveWindowState(win) {
    if (!win || win.isDestroyed()) return;
    // Normal bounds = the un-maximised size/position, so un-maximising after
    // a restart goes back to what the user had.
    const b = win.getNormalBounds();
    const state = {
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        maximized: win.isMaximized(),
    };
    try {
        fs.writeFileSync(windowStatePath(), JSON.stringify(state));
    } catch (err) {
        console.error("Failed to save window state:", err);
    }
}

// A renderer that dies (crash, out-of-memory kill) is reloaded, at most this
// many times a minute, so a page that dies on load cannot loop.
const RENDERER_RELOAD_LIMIT = 3;
const RENDERER_RELOAD_WINDOW_MS = 60_000;
const rendererReloadTimes = [];

// Started once and kept: a push-started Zam that becomes the full app already
// has it running.
let appServer = null;
async function appUrl() {
    appServer ??= startServer();
    const url = await appServer;
    appServerOrigin = new URL(url).origin;
    return url;
}

async function createWindow() {
    const url = await appUrl();
    const savedState = loadWindowState();
    let openAs = restartWindowState.take();
    // "Start minimised to tray": a login launch stays in the tray.
    if (startHiddenAtLogin === null) {
        startHiddenAtLogin = autostart.startHidden(process.argv);
        if (startHiddenAtLogin && openAs === "shown") openAs = "hidden";
    }

    mainWindow = new BrowserWindow({
        show: openAs === "shown",
        width: savedState.width,
        height: savedState.height,
        ...(savedState.x !== undefined
            ? { x: savedState.x, y: savedState.y }
            : {}),
        minWidth: 940,
        minHeight: 600,
        icon: ICON_PATH,
        autoHideMenuBar: true,
        backgroundColor: "#313338",
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            // Explicit for durability (audit SEC-L10): the renderer runs in the
            // OS sandbox. This is already the modern-Electron default, and the
            // preload only uses contextBridge/ipcRenderer (both sandbox-safe),
            // so pinning it changes no behaviour but survives a future default
            // flip or a preload that grows Node usage.
            sandbox: true,
            preload: path.join(__dirname, "preload.cjs"),
            // backgroundThrottling stays on (the default): hidden to the tray
            // the page stops drawing frames and its timers fire at most once a
            // second. Chromium's later once-a-minute stage, which would make
            // calls ring late, is switched off below (IntensiveWakeUpThrottling).
        },
    });
    proxyManager.applyIpPolicy();

    // maximize() shows a hidden window, so a window restarted out of sight is
    // maximised once it comes back instead.
    if (savedState.maximized) {
        if (openAs === "shown") mainWindow.maximize();
        else {
            const maximizeOnReturn = () => {
                if (!mainWindow || mainWindow.isDestroyed()) return;
                mainWindow.off("show", maximizeOnReturn);
                mainWindow.off("restore", maximizeOnReturn);
                mainWindow.maximize();
            };
            mainWindow.on("show", maximizeOnReturn);
            mainWindow.on("restore", maximizeOnReturn);
        }
    }
    // Restarted from the tray: stays there (the tray icon brings it back).
    // Restarted minimised: a taskbar button, not a window over the user's.
    // Windows and macOS minimise a never-shown window straight to the taskbar
    // or Dock; Linux window managers may ignore that for an unmapped window.
    // Restarted while another app was in use: on screen again without the focus.
    if (openAs === "inactive") mainWindow.showInactive();
    if (openAs === "minimized") {
        if (process.platform === "linux") mainWindow.showInactive();
        mainWindow.minimize();
    }

    // Save on every size/position change (debounced: resize and move fire
    // continuously while dragging), and once more on close below.
    let saveStateTimer = null;
    const scheduleStateSave = () => {
        clearTimeout(saveStateTimer);
        saveStateTimer = setTimeout(() => saveWindowState(mainWindow), 500);
    };
    for (const ev of ["resize", "move", "maximize", "unmaximize"])
        mainWindow.on(ev, scheduleStateSave);

    // Belt and braces for the taskbar button: the constructor option is applied
    // lazily on some Windows setups, an explicit setIcon always sticks.
    const windowIcon = nativeImage.createFromPath(ICON_PATH);
    if (!windowIcon.isEmpty() && process.platform !== "darwin")
        mainWindow.setIcon(windowIcon);
    // Windows resolves a taskbar button's icon through the Start-menu shortcut
    // registered for the app's AppUserModelID, and a stale shortcut (a dead
    // portable/temp-dir one, say) turns it blank. Pin the icon explicitly.
    if (process.platform === "win32") {
        try {
            mainWindow.setAppDetails({
                appId: APP_USER_MODEL_ID,
                appIconPath: path.join(ICONS_DIR, "icon.ico"),
                appIconIndex: 0,
                // Windows ignores the relaunch icon unless a relaunch command
                // and display name are supplied alongside it.
                relaunchCommand: app.isPackaged
                    ? `"${process.execPath}"`
                    : `"${process.execPath}" "${app.getAppPath()}"`,
                relaunchDisplayName: "Zam",
            });
        } catch (err) {
            console.error("setAppDetails failed:", err);
        }
    }

    // A taskbar flash lasts until the user comes back; clear it (Linux never
    // clears it by itself) as soon as they do.
    // Window events can land after the window was destroyed (closed while a
    // focus or show was still queued); those must not touch it.
    const liveWindow = () =>
        mainWindow && !mainWindow.isDestroyed() ? mainWindow : null;
    mainWindow.on("blur", () => {
        unfocusedSince = Date.now();
    });
    mainWindow.on("focus", () => {
        const win = liveWindow();
        if (!win) return;
        win.flashFrame(false);
        globalHotkeys.recheck();
    });
    mainWindow.on("show", () => liveWindow()?.flashFrame(false));

    mainWindow.on("hide", () => {
        if (liveWindow()) armGpuRecycle();
    });
    mainWindow.on("minimize", () => {
        if (liveWindow()) armGpuRecycle();
    });
    // The page reports covered-by-other-windows separately (window:page-hidden),
    // so showing a window that is still fully covered keeps the timers.
    mainWindow.on("show", () => {
        if (liveWindow() && !windowOutOfSight()) disarmGpuRecycle();
    });
    mainWindow.on("restore", () => {
        if (liveWindow() && !windowOutOfSight()) disarmGpuRecycle();
    });

    // A renderer exit that is not a clean close or a kill reloads the page once,
    // so the window recovers rather than sitting dead. Logged either way.
    mainWindow.webContents.on("render-process-gone", (_e, details) => {
        mainLog.error(
            "render-process-gone",
            `reason=${details.reason} exitCode=${details.exitCode}`,
        );
        if (details.reason === "clean-exit" || details.reason === "killed")
            return;
        const win = liveWindow();
        if (!win) return;
        const now = Date.now();
        while (
            rendererReloadTimes.length &&
            rendererReloadTimes[0] < now - RENDERER_RELOAD_WINDOW_MS
        ) {
            rendererReloadTimes.shift();
        }
        if (rendererReloadTimes.length >= RENDERER_RELOAD_LIMIT) {
            mainLog.error(
                "render-process-gone: reload limit reached, not reloading",
            );
            return;
        }
        rendererReloadTimes.push(now);
        win.webContents.reload();
    });
    mainWindow.webContents.on("unresponsive", () =>
        mainLog.warn("renderer unresponsive"),
    );
    mainWindow.webContents.on("responsive", () =>
        mainLog.info("renderer responsive again"),
    );

    mainWindow.loadURL(url + startHash);
    startHash = "";

    const appOrigin = new URL(url).origin;

    // Open target=_blank / window.open links in the system browser, not a new window.
    // One exception: the call's floating video (src/lib/stores/callPip.svelte.ts),
    // a blank popup the page fills itself. Chromium's own picture-in-picture
    // window prints the page origin on it, our loopback address and port.
    // Only the app's own page may open these windows. A widget's frame has
    // no referrer (referrerpolicy="no-referrer"), so a widget cannot open an
    // always-on-top window of its own through this name.
    const fromAppPage = (referrer) => {
        try {
            const page = new URL(referrer?.url ?? "");
            // The bundle widget runner is served from the app's origin too.
            return (
                page.origin === appOrigin &&
                page.pathname !== "/widget-runner.html"
            );
        } catch {
            return false;
        }
    };
    mainWindow.webContents.setWindowOpenHandler(
        ({ url, frameName, referrer }) => {
            if (
                url === "about:blank" &&
                frameName === CALL_PIP_FRAME &&
                fromAppPage(referrer)
            ) {
                const size = pendingCallPipSize ?? { width: 480, height: 270 };
                pendingCallPipSize = null;
                return {
                    action: "allow",
                    overrideBrowserWindowOptions: {
                        width: size.width,
                        height: size.height,
                        minWidth: 160,
                        minHeight: 90,
                        title: "Zam",
                        icon: ICON_PATH,
                        backgroundColor: "#000000",
                        // The page draws Chromium-style controls and drags itself.
                        frame: false,
                        alwaysOnTop: true,
                        // Element fullscreen (the page's own fullscreen button)
                        // puts the window fullscreen; Electron refuses that when
                        // this is false.
                        fullscreenable: true,
                        minimizable: false,
                        maximizable: false,
                        skipTaskbar: true,
                        webPreferences: {
                            contextIsolation: true,
                            nodeIntegration: false,
                            sandbox: true,
                        },
                    },
                };
            }
            // The call's pop-out: a normal framed, resizable window the page fills.
            if (
                url === "about:blank" &&
                frameName === CALL_POPOUT_FRAME &&
                fromAppPage(referrer)
            ) {
                return {
                    action: "allow",
                    overrideBrowserWindowOptions: {
                        width: 960,
                        height: 600,
                        minWidth: 480,
                        minHeight: 320,
                        title: "Zam",
                        icon: ICON_PATH,
                        backgroundColor: "#313338",
                        autoHideMenuBar: true,
                        webPreferences: {
                            contextIsolation: true,
                            nodeIntegration: false,
                            sandbox: true,
                        },
                    },
                };
            }
            // A room widget's own window (src/lib/stores/widgetWindows.svelte.ts):
            // a framed window the page fills. Picture-in-picture is small and sits
            // above other windows.
            // A room widget's surface: a view the page places over a slot in
            // this window or in a widget window (widgetSurfaces.cjs).
            if (
                url === "about:blank" &&
                widgetSurfaces.isSurfaceFrame(frameName) &&
                fromAppPage(referrer)
            ) {
                return widgetSurfaces.openHandlerResponse(frameName);
            }
            const widgetFrame = WIDGET_FRAME_RE.exec(frameName ?? "");
            if (url === "about:blank" && widgetFrame && fromAppPage(referrer)) {
                const pip = widgetFrame[1] === "pip";
                return {
                    action: "allow",
                    overrideBrowserWindowOptions: {
                        width: pip ? 480 : 960,
                        height: pip ? 360 : 640,
                        minWidth: pip ? 240 : 320,
                        minHeight: pip ? 180 : 240,
                        title: "Zam",
                        icon: ICON_PATH,
                        backgroundColor: "#313338",
                        autoHideMenuBar: true,
                        alwaysOnTop: pip,
                        minimizable: !pip,
                        maximizable: true,
                        fullscreenable: true,
                        skipTaskbar: false,
                        webPreferences: {
                            contextIsolation: true,
                            nodeIntegration: false,
                            sandbox: true,
                        },
                    },
                };
            }
            openExternalSafely(url);
            return { action: "deny" };
        },
    );
    mainWindow.webContents.on("did-create-window", (win, { frameName }) => {
        if (WIDGET_FRAME_RE.test(frameName ?? "")) {
            widgetWindows.add(win);
            widgetWindowsByName.set(frameName, win);
            win.on("closed", () => {
                widgetWindows.delete(win);
                if (widgetWindowsByName.get(frameName) === win) {
                    widgetWindowsByName.delete(frameName);
                }
            });
            // The widget's surface outlives this window: it goes back to the
            // panel, or is closed by the page.
            win.on("close", () => widgetSurfaces.detachFrom(win));
            win.removeMenu();
            if (/^zam-widget-pip-/.test(frameName)) {
                // Above full-screen games and players too, like the call's PiP.
                win.setAlwaysOnTop(true, "screen-saver");
                win.setVisibleOnAllWorkspaces(true, {
                    visibleOnFullScreen: true,
                });
            }
            // The page's own content never navigates, and a link in a widget
            // opens in the system browser (http and https only).
            win.webContents.on("will-navigate", (e) => e.preventDefault());
            win.webContents.setWindowOpenHandler(({ url }) => {
                if (/^https?:\/\//i.test(url)) openExternalSafely(url);
                return { action: "deny" };
            });
            return;
        }
        if (frameName === CALL_POPOUT_FRAME) {
            callPopoutWindows.add(win);
            win.on("closed", () => callPopoutWindows.delete(win));
            win.removeMenu();
            win.webContents.on("will-navigate", (e) => e.preventDefault());
            win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
            return;
        }
        if (frameName !== CALL_PIP_FRAME) return;
        callPipWindows.add(win);
        win.on("closed", () => callPipWindows.delete(win));
        win.removeMenu();
        // Above full-screen games and players too, like a system PiP window.
        win.setAlwaysOnTop(true, "screen-saver");
        win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
        // Keep the page's own title ("Zam"), never an address.
        win.on("page-title-updated", (e) => e.preventDefault());
        // Windows maximises a frameless window on a double-click of its drag
        // region even when maximizable is false. Turn that into the page's
        // fullscreen toggle instead, so the page's fullscreen state stays the
        // one source of truth (no win.setFullScreen).
        win.on("maximize", () => {
            win.unmaximize();
            win.webContents
                .executeJavaScript(
                    `window.dispatchEvent(new Event("zam-pip-toggle-fullscreen"))`,
                    true,
                )
                .catch(() => {});
        });
        win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
        win.webContents.on("will-navigate", (e) => e.preventDefault());
        // The page is all drag region (it moves the frameless window), and a
        // drag region gets no mouse events, so the page never sees the cursor
        // moving over it. Watch the cursor here and tell the page on entry or
        // at most every 500ms while moving inside (no work when stationary).
        let lastPoint = null;
        let wasInside = false;
        let lastActivityAt = 0;
        const PIP_ACTIVITY_THROTTLE_MS = 500;
        const hoverTimer = setInterval(() => {
            if (win.isDestroyed()) return;
            const p = screen.getCursorScreenPoint();
            if (lastPoint && p.x === lastPoint.x && p.y === lastPoint.y) return;
            lastPoint = { x: p.x, y: p.y };
            const b = win.getBounds();
            const inside =
                p.x >= b.x &&
                p.x < b.x + b.width &&
                p.y >= b.y &&
                p.y < b.y + b.height;
            if (!inside) {
                wasInside = false;
                return;
            }
            const entered = !wasInside;
            wasInside = true;
            const now = Date.now();
            if (!entered && now - lastActivityAt < PIP_ACTIVITY_THROTTLE_MS)
                return;
            lastActivityAt = now;
            win.webContents
                .executeJavaScript(
                    `window.dispatchEvent(new Event("zam-pip-activity"))`,
                )
                .catch(() => {});
        }, 100);
        win.on("closed", () => clearInterval(hoverTimer));
        // Dropped back over the app's window: the page docks it there. The
        // page closes the window itself, so the drop reaches it first.
        win.on("move", () => scheduleCallPipDockCheck(win));
    });
    // It has no parent (an owned window would hide when the app minimises),
    // so close it with the app ourselves.
    mainWindow.on("closed", () => {
        for (const w of callPipWindows) if (!w.isDestroyed()) w.close();
        for (const w of callPopoutWindows) if (!w.isDestroyed()) w.close();
        for (const w of widgetWindows) if (!w.isDestroyed()) w.close();
    });

    // Any attempt to navigate the window away from the app → open externally.
    mainWindow.webContents.on("will-navigate", (e, navUrl) => {
        let origin;
        try {
            origin = new URL(navUrl).origin;
        } catch {
            return;
        }
        if (origin !== appOrigin) {
            e.preventDefault();
            openExternalSafely(navUrl);
        }
    });

    // Electron shows no context menu by default; build a Chromium-like one
    // (reload, links, images, text editing, spellcheck) so right-click works.
    mainWindow.webContents.on("context-menu", (_e, params) => {
        const wc = mainWindow.webContents;
        const items = [];
        const section = (group) => {
            if (!group.length) return;
            if (items.length) items.push({ type: "separator" });
            items.push(...group);
        };
        const { editFlags } = params;

        // Message actions the page offered for this click, if it offered any
        // just now. Always cleared so they never leak into a later right-click.
        const msgActions = pendingMessageActions;
        pendingMessageActions = null;
        const useMessageActions =
            !!msgActions &&
            Date.now() - msgActions.at < 1500 &&
            !params.isEditable;
        if (useMessageActions) {
            const group = [];
            let dangerSeparated = false;
            for (const it of msgActions.items) {
                if (it.danger && !dangerSeparated && group.length) {
                    group.push({ type: "separator" });
                    dangerSeparated = true;
                }
                if (it.submenu.length) {
                    group.push({
                        label: it.label,
                        submenu: it.submenu.map((sub) => ({
                            label: sub.label,
                            click: () =>
                                wc.send("context-menu:message-action", sub.key),
                        })),
                    });
                    continue;
                }
                group.push({
                    label: it.label,
                    click: () => wc.send("context-menu:message-action", it.key),
                });
            }
            section(group);
        }

        if (params.misspelledWord) {
            section([
                ...params.dictionarySuggestions.slice(0, 5).map((word) => ({
                    label: word,
                    click: () => wc.replaceMisspelling(word),
                })),
                {
                    label: "Add to dictionary",
                    click: () =>
                        wc.session.addWordToSpellCheckerDictionary(
                            params.misspelledWord,
                        ),
                },
            ]);
        }
        if (params.linkURL) {
            section([
                ...(isSafeExternalUrl(params.linkURL)
                    ? [
                          {
                              label: "Open link",
                              click: () => openExternalSafely(params.linkURL),
                          },
                      ]
                    : []),
                // With message actions, the page already offers "Copy link
                // address" for this link, so don't list a second copy here.
                ...(useMessageActions
                    ? []
                    : [
                          {
                              label: "Copy link",
                              click: () =>
                                  clipboard
                                      .writeText(params.linkURL)
                                      .catch(() => {}),
                          },
                      ]),
            ]);
        }
        if (params.mediaType === "image" && params.srcURL) {
            section([
                {
                    label: "Copy image",
                    click: () => {
                        wc.copyImageAt(params.x, params.y);
                        const id = ++copyImageSeq;
                        copyImagePending = { id, at: Date.now() };
                        wc.send("context-menu:copy-image", id, params.srcURL);
                    },
                },
                {
                    label: "Save image as…",
                    // Not wc.downloadURL: homeserver media needs the access
                    // token (added by the renderer's service worker, which a
                    // main-process download bypasses), so the server would
                    // hand back a JSON error. The renderer fetches it with
                    // auth and saves it instead.
                    click: () =>
                        wc.send("context-menu:save-image", params.srcURL),
                },
                {
                    label: "Copy image address",
                    click: () =>
                        clipboard.writeText(params.srcURL).catch(() => {}),
                },
            ]);
        }
        if (params.isEditable) {
            section([
                // Always enabled: the composer keeps its own undo history
                // (Chromium's stack is empty there) and handles the
                // historyUndo/historyRedo input these roles dispatch.
                { role: "undo" },
                { role: "redo" },
                { type: "separator" },
                { role: "cut", enabled: editFlags.canCut },
                { role: "copy", enabled: editFlags.canCopy },
                { role: "paste", enabled: editFlags.canPaste },
                { role: "selectAll", enabled: editFlags.canSelectAll },
            ]);
        } else if (params.selectionText.trim()) {
            section([{ role: "copy" }, { role: "selectAll" }]);
        } else {
            if (
                !params.linkURL &&
                params.mediaType !== "image" &&
                !useMessageActions
            ) {
                section([{ label: "Reload", click: () => wc.reload() }]);
            }
            section([{ role: "selectAll" }]);
        }
        section([
            {
                label: "Inspect",
                click: () => wc.inspectElement(params.x, params.y),
            },
        ]);
        Menu.buildFromTemplate(items).popup({ window: mainWindow });
    });

    // Close button (X): hide to the system tray, or quit, per the device-local
    // "minimise to tray on close" preference (default ON). An explicit quit
    // (tray Quit / before-quit / quit-and-install sets isQuitting) always
    // closes. Mirrors resolveWindowCloseAction in src/lib/utils/trayClose.ts.
    mainWindow.on("close", (e) => {
        saveWindowState(mainWindow);
        if (!isQuitting && minimizeToTrayOnClose) {
            e.preventDefault();
            mainWindow.hide();
        }
    });
}

// Tray glyph: white bubble with a black outline (visible on light and dark
// taskbars), one bitmap per DPI step so it is never resampled by the OS. macOS
// gets a black template image that the menu bar tints itself. Cached per state
// so tray updates don't re-read/re-encode 5 PNGs on every unread toggle.
const trayImageCache = new Map();
function trayImage(unread) {
    const key = process.platform === "darwin" ? "template" : !!unread;
    const cached = trayImageCache.get(key);
    if (cached) return cached;
    if (process.platform === "darwin") {
        const img = nativeImage.createFromPath(
            path.join(ICONS_DIR, "trayTemplate.png"),
        );
        img.setTemplateImage(true);
        if (!img.isEmpty()) trayImageCache.set(key, img);
        return img;
    }
    const img = nativeImage.createEmpty();
    for (const [size, scaleFactor] of [
        [16, 1],
        [24, 1.5],
        [32, 2],
        [48, 3],
        [64, 4],
    ]) {
        const rep = nativeImage.createFromPath(
            path.join(ICONS_DIR, `tray-${unread ? "unread-" : ""}${size}.png`),
        );
        if (rep.isEmpty()) continue;
        img.addRepresentation({
            scaleFactor,
            width: size,
            height: size,
            buffer: rep.toPNG(),
        });
    }
    if (!img.isEmpty()) trayImageCache.set(key, img);
    return img;
}

function createTray() {
    const img = trayImage(false);
    lastTrayUnread = false;
    tray = new Tray(
        img.isEmpty() ? nativeImage.createFromPath(ICON_PATH) : img,
    );
    tray.setToolTip("Zam");
    tray.setContextMenu(
        Menu.buildFromTemplate([
            { label: "Show", click: () => showWindow("tray menu") },
            // Reachable when the window itself is drawn too badly to use.
            { label: "Repaint", click: repaintGpu },
            { type: "separator" },
            {
                label: "Quit",
                click: () => {
                    isQuitting = true;
                    app.quit();
                },
            },
        ]),
    );
    tray.on("click", () => showWindow("tray icon"));
}

// Single-instance: focus the existing window instead of launching a second copy.
// Chromium ships a JPEG XL decoder (jxl-rs) but keeps it behind a feature
// flag; switch it on so `<img>` renders image/jxl natively. Must be set before
// the app is ready. Other platforms fall back to src/lib/utils/jxl.ts.
// appendSwitch replaces an existing value, so merge with any --enable-features
// the user launched with instead of dropping it.
const features = [
    app.commandLine.getSwitchValue("enable-features"),
    "JXLImageFormat",
];
// Chromium skips NVIDIA render nodes for VA-API video decode unless this is on,
// because nvidia-vaapi-driver releases before 0.0.18 handed it surfaces it
// couldn't import. The Flatpak bundles 0.0.18 (flatpak/moe.crafty.matrix.yml),
// so turn it on there, but only for the X11 Vulkan path below: NVIDIA hardware
// decode on Wayland doesn't work yet, so Wayland decodes in software. Outside
// Flatpak the host's driver may be older, so leave it off. Electron runs on
// Wayland in a Wayland session (Electron 38+ default) unless told otherwise.
for (const [name, value] of gpuDebug.switches) {
    app.commandLine.appendSwitch(name, value);
}
const ozone =
    app.commandLine.getSwitchValue("ozone-platform") ||
    app.commandLine.getSwitchValue("ozone-platform-hint");
const onWayland =
    ozone && ozone !== "auto"
        ? ozone === "wayland"
        : !!process.env.WAYLAND_DISPLAY ||
          process.env.XDG_SESSION_TYPE === "wayland";
// Chromium's GL path can't show NVIDIA's decoded frames: under X11 it hands
// them to the X server (GLX has no dma-buf import) and they come out black
// (github.com/elFarto/nvidia-vaapi-driver/issues/463); under Wayland it wants
// VA-API post-processing, which nvidia-vaapi-driver lacks, and decodes in
// software. Its Vulkan path imports them itself. zam.sh sets
// ZAM_NVIDIA_VULKAN_VIDEO when NVIDIA drives the screens (or Settings > Debug
// asks for it), along with what NVIDIA's Vulkan driver needs for that import
// (pitch-linear frames, our Vulkan layer's usage fixup).
// VaapiIgnoreDriverChecks: Chromium only allows VA-API with Vulkan on Intel.
// Not on Wayland: Chromium's Wayland platform is incompatible with Vulkan
// ("--ozone-platform=wayland is not compatible with Vulkan"), GBM then fails to
// allocate buffers and the window shows no video or a stale copy of the screen.
const nvidiaVulkanVideo =
    IN_FLATPAK && !onWayland && process.env.ZAM_NVIDIA_VULKAN_VIDEO === "1";
// Wayland: Chromium's GL path can import NV12 dma-bufs there (EGL), so the
// Vulkan setup isn't needed, only the VA-API-on-NVIDIA switch. Untested on
// hardware, so only when Settings > Debug asks for it.
const nvidiaWaylandVideo =
    IN_FLATPAK && onWayland && readGpuPrefs().nvidiaVideo === "vulkan";
if (nvidiaVulkanVideo || nvidiaWaylandVideo) {
    features.push("VaapiOnNvidiaGPUs");
}
if (nvidiaVulkanVideo) {
    features.push(
        "Vulkan",
        "VulkanFromANGLE",
        "DefaultANGLEVulkan",
        "VaapiIgnoreDriverChecks",
    );
    if (!app.commandLine.hasSwitch("use-angle")) {
        app.commandLine.appendSwitch("use-angle", "vulkan");
    }
}
// Chromium only encodes video on the GPU under Linux (VA-API) behind this
// flag; Windows and macOS already do by default. WebRTC (calls, screen
// shares) and WebCodecs use it for the codecs the driver can encode, and
// fall back to software for the rest. Settings > Debug can turn it off for
// drivers that produce broken streams.
// Also off after the GPU encoder crashed the GPU process (encodeCrash.cjs).
const rawEncodeCrash = readGpuPrefs().videoEncodeCrashed;
const encodeCrashChromeStale =
    !!rawEncodeCrash?.chrome &&
    rawEncodeCrash.chrome !== process.versions.chrome;
if (encodeCrashChromeStale) {
    writeGpuPrefs({
        videoEncodeCrashed: undefined,
        videoEncodeCrashAttempts: undefined,
    });
}
const videoEncodeOffAtLaunch =
    readGpuPrefs().videoEncode === false ||
    (!!rawEncodeCrash && !encodeCrashChromeStale);
const hardwareVideoEncode =
    process.platform === "linux" &&
    hardwareAccelerationAtLaunch &&
    !videoEncodeOffAtLaunch;
if (hardwareVideoEncode) features.push("AcceleratedVideoEncoder");
// Elsewhere hardware encoding is Chromium's default; this switch is the off.
if (hardwareAccelerationAtLaunch && videoEncodeOffAtLaunch)
    app.commandLine.appendSwitch("disable-accelerated-video-encode");
// Windows: Chromium only offers the GPU encoder H.264 Constrained Baseline
// (profile-level-id 42e01f, what LiveKit's server answers with) behind this
// flag; without it that format goes to OpenH264 in software. Linux and
// Android have it on already. The page also rewrites the answer to plain
// Baseline (utils/h264Profile) for NVIDIA, which Chromium skips for CBP, and
// for the web and Android builds. Settings > Debug turns both off.
const h264Cbp =
    process.platform === "win32" &&
    hardwareAccelerationAtLaunch &&
    !videoEncodeOffAtLaunch &&
    readGpuPrefs().h264ProfileFix !== false;
if (h264Cbp) features.push("PlatformH264CbpEncoding");
// NVIDIA in Flatpak: zam.sh put our NVENC encoding driver in front of
// nvidia-vaapi-driver (flatpak/va-nvenc) and set ZAM_NVENC. Chromium only opens
// NVIDIA render nodes with VaapiOnNvidiaGPUs; without the Vulkan path its
// decoded frames would then render black (see above), so decode stays in
// software and VA-API only encodes.
const nvidiaEncode =
    IN_FLATPAK && hardwareVideoEncode && process.env.ZAM_NVENC === "1";
if (nvidiaEncode) {
    if (!features.includes("VaapiOnNvidiaGPUs")) {
        features.push("VaapiOnNvidiaGPUs");
    }
    if (!nvidiaVulkanVideo && !nvidiaWaylandVideo) {
        app.commandLine.appendSwitch("disable-accelerated-video-decode");
    }
}
// WebNN, for FastEnhancer on an NPU (src/lib/audio/fastenhancerNnEngine.ts).
// Chromium still has it behind a flag. It can only be turned on with an NPU
// (webnn.cjs); without one it runs on the CPU, slower than our own engine.
const webnnAtLaunch = webnnReachesNpus() && readGpuPrefs().webnn === true;
if (webnnAtLaunch) features.push("WebMachineLearningNeuralNetwork");
// Skia's Graphite backend (Dawn: D3D11/D3D12/Metal/Vulkan) instead of Ganesh,
// for debugging rendering. Needs hardware acceleration; off by default.
// If it breaks the window the settings can't be reached to turn it off, so a
// launch that never got confirmed (see below) or a GPU crash switches it off
// for good, and --no-skia-graphite / ZAM_NO_SKIA_GRAPHITE=1 force it off.
const skiaGraphiteForcedOff =
    process.argv.includes("--no-skia-graphite") ||
    process.env.ZAM_NO_SKIA_GRAPHITE === "1";
{
    const prefs = readGpuPrefs();
    if (prefs.skiaGraphite === true && prefs.skiaGraphitePending) {
        writeGpuPrefs({
            skiaGraphite: undefined,
            skiaGraphitePending: undefined,
            skiaGraphiteFailed: Date.now(),
        });
    }
}
const skiaGraphiteAtLaunch =
    hardwareAccelerationAtLaunch &&
    !skiaGraphiteForcedOff &&
    readGpuPrefs().skiaGraphite === true;
if (skiaGraphiteAtLaunch) {
    // Chromium ignores the feature on desktop Linux ("not-yet-supported
    // platform", IsSkiaGraphiteSupportedByDevice in gpu_finch_features.cc);
    // only the switch turns it on there. On Windows either works (D3D11).
    features.push("SkiaGraphite");
    app.commandLine.appendSwitch("enable-skia-graphite");
    writeGpuPrefs({ skiaGraphitePending: Date.now() });
    // A run that stays up this long drew fine; a closed window counts too.
    const confirmGraphite = () =>
        writeGpuPrefs({ skiaGraphitePending: undefined });
    setTimeout(confirmGraphite, 20_000).unref();
    app.on("before-quit", confirmGraphite);
    app.on("child-process-gone", (_e, details) => {
        if (details.type !== "GPU") return;
        if (details.reason === "clean-exit" || details.reason === "killed") {
            return;
        }
        if (isRepaintExit()) return;
        writeGpuPrefs({
            skiaGraphite: undefined,
            skiaGraphitePending: undefined,
            skiaGraphiteFailed: Date.now(),
        });
    });
}
features.push(...gpuDebug.enable);
app.commandLine.appendSwitch(
    "enable-features",
    features.filter((f) => f && !gpuDebug.disable.includes(f)).join(","),
);
// A window hidden for 5 minutes gets its chained timers cut to one wake-up a
// minute, which delays sync (and so incoming call rings) while Zam sits in the
// tray. Without it, hidden timers still run once a second.
app.commandLine.appendSwitch(
    "disable-features",
    [
        app.commandLine.getSwitchValue("disable-features"),
        "IntensiveWakeUpThrottling",
        ...gpuDebug.disable,
    ]
        .filter(Boolean)
        .join(","),
);
// Middle-click autoscroll (the scroll anchor Chromium shows on Windows) is off
// by default on Linux and macOS; turn it on everywhere.
app.commandLine.appendSwitch(
    "enable-blink-features",
    [
        app.commandLine.getSwitchValue("enable-blink-features"),
        "MiddleClickAutoscroll",
    ]
        .filter(Boolean)
        .join(","),
);

// Started by a Flatpak update (restartIntoFlatpakUpdate): the old version is
// still quitting and holds the lock, and two processes must never share the
// profile, so wait for it instead of handing over and quitting.
const AFTER_UPDATE_WAIT_MS = 30 * 1000;
const AFTER_UPDATE_RETRY_MS = 250;
const TOAST_START_WAIT_MS = 15 * 1000;

//
// Zam opened again while the silent Windows installer it handed over to is
// still running (nothing is on screen for that minute). Starting the old
// version now would hold files the installer is replacing and read as a failed
// install; step aside instead; the installer starts the new version when done.
function windowsInstallerRunning(imageName) {
    const out = execFileSync(
        "tasklist",
        ["/FI", `IMAGENAME eq ${imageName}`, "/FO", "CSV", "/NH"],
        { encoding: "utf8", windowsHide: true, timeout: 5000 },
    );
    return out.toLowerCase().includes(`"${imageName.toLowerCase()}"`);
}
const STEP_ASIDE_FOR_INSTALLER =
    process.platform === "win32" &&
    app.isPackaged &&
    !IS_PORTABLE &&
    updateGuard.installInProgress(windowsInstallerRunning);

const QUIT_FOR_UPDATE_FLAG = "--quit-for-update";
const QUIT_FOR_UPDATE = process.argv.includes(QUIT_FOR_UPDATE_FLAG);

// Asking for the lock is also how the old version learns this one started
// (its second-instance handler), so ask only once ready: a start without a
// display (flatpakShellUpdate restart) exits before that, and the old version
// then stays instead of leaving the user with no Zam.
if (QUIT_FOR_UPDATE) {
    if (app.requestSingleInstanceLock()) app.exit(0);
    else app.quit();
} else if (STEP_ASIDE_FOR_INSTALLER) {
    app.exit(0);
} else if (process.argv.includes(AFTER_UPDATE_FLAG)) {
    app.whenReady().then(() => {
        const deadline = Date.now() + AFTER_UPDATE_WAIT_MS;
        const retry = () => {
            if (app.requestSingleInstanceLock()) startApp();
            else if (Date.now() > deadline) app.quit();
            else setTimeout(retry, AFTER_UPDATE_RETRY_MS);
        };
        retry();
    });
} else if (
    process.platform === "win32" &&
    process.argv.includes(TOAST_START_FLAG)
) {
    // Windows started this one for a click or reply on a notification, which it
    // delivers in a moment. Only then ask for the lock: a Zam that already runs
    // may not have been ready for it, and gets it passed on that way.
    app.whenReady().then(() => {
        app.setAppUserModelId(APP_USER_MODEL_ID);
        let decided = false;
        const decide = () => {
            if (decided) return;
            decided = true;
            if (app.requestSingleInstanceLock({ activations })) startApp();
            else app.quit();
        };
        listenForActivations(decide);
        setTimeout(decide, TOAST_START_WAIT_MS);
    });
} else if (app.requestSingleInstanceLock()) startApp();
else {
    // zam.sh marked this start as unconfirmed, but it never was one.
    gpuDebug.confirm();
    app.quit();
}

let proxyReady = Promise.resolve();

/** The window, the tray and everything that runs beside them. A push-started
 *  process gets here when the user opens Zam or clicks a notification. */
function startFullApp(hash = "") {
    pushWake?.stop();
    pushWake = null;
    startHash = hash;
    takeActivations();
    void proxyReady.then(() => createWindow());
    createTray();
    setupAutoUpdater();
    startMemoryGuard();
    detectNvidiaVideo();
    void forgetStaleEncodeCrash();
    autostart.refresh();
    void desktopPush.start();
}

function startApp() {
    gpuDebug.started();
    app.on("second-instance", (_e, argv, _cwd, extra) => {
        if (argv.includes(TOAST_START_FLAG)) {
            if (Array.isArray(extra?.activations))
                extra.activations.forEach(activated);
            return;
        }
        if (argv.includes(QUIT_FOR_UPDATE_FLAG)) {
            isQuitting = true;
            appAudio.stop();
            nativeShare.stop();
            app.quit();
            return;
        }
        // A push raced our own start. This Zam is running, so it syncs.
        if (argv.includes(PUSH_WAKE_FLAG)) return;
        // Opened while only here for a push.
        if (pushWake) {
            startFullApp();
            return;
        }
        // The update we just started, up and waiting for this process to quit.
        if (argv.includes(AFTER_UPDATE_FLAG)) flatpakShell?.newVersionStarted();
        else showWindow("Zam was started again");
    });

    app.whenReady().then(() => {
        // Required on Windows for native (Web Notification API) notifications
        // to display and be attributed to the app.
        app.setAppUserModelId(APP_USER_MODEL_ID);
        // A picture copied just before a crash.
        clipboardFiles?.wipe();
        // Before any window loads: widgets and embeds are third-party frames
        // and must not inherit Electron's grant-everything default.
        installPermissionHandlers(session.defaultSession, {
            getAppOrigins: appOrigins,
            isAppWebContents,
        });
        // Must be installed before any renderer can call getDisplayMedia().
        setupDisplayMediaHandler();
        // Before the server starts: it serves whichever UI this picks.
        setupBundleUpdater();
        // The proxy first, so the page's first requests already use it.
        proxyReady = proxyManager.apply().catch(() => {});
        // A reply needs no window.
        const forReply = activations.some(({ text }) => text !== null);
        if (PUSH_WAKE || forReply) void proxyReady.then(startPushWake);
        else startFullApp();
    });

    app.on("activate", () => {
        if (pushWake) {
            startFullApp();
            return;
        }
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
        else showWindow("app activated");
    });

    app.on("before-quit", () => {
        // What asked for it, for "Zam closed itself" reports. No such line
        // before the next start means a crash.
        mainLog.info("quit", new Error("asked for by").stack);
        isQuitting = true;
        globalHotkeys.stop();
    });

    // With minimise-to-tray ON the window is only hidden on a normal close (X),
    // so the normal-close path never reaches here. This fires when the window is
    // actually destroyed: the toggle is OFF (quit-on-close) — then quit for
    // real — or on an explicit quit (tray Quit / before-quit / quit-and-install),
    // where the guard below no-ops because that path already called app.quit().
    // No macOS stay-resident exception: the tray is this app's only always-on
    // affordance, and it is gone once the app quits.
    app.on("window-all-closed", () => {
        if (!minimizeToTrayOnClose) app.quit();
    });
}
