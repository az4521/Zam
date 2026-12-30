// A page's own full screen (a widget, a video, a call tile) puts its window
// full screen, but the reverse is not true: when F11 (the default menu's
// accelerator) or a maximise takes the window out of full screen, Chromium is
// not told, and the element goes on filling a window that has its title bar
// back. This passes it on, so both always leave together.

const LEAVE_SCRIPT =
    "if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});";

/** Ask a window's page to leave its element full screen, if it is in one. */
function leavePageFullscreen(win) {
    if (win.isDestroyed() || win.webContents.isDestroyed()) return;
    win.webContents.executeJavaScript(LEAVE_SCRIPT).catch(() => {});
}

/**
 * @param {import("electron").BrowserWindow} win
 * @param {string} [platform]
 */
function syncPageFullscreen(win, platform = process.platform) {
    win.on("leave-full-screen", () => {
        if (!win.isDestroyed() && !win.isFullScreen()) leavePageFullscreen(win);
    });
    if (platform !== "win32") return;
    // Windows: maximising a full screen window ends full screen with neither
    // a leave-full-screen nor a maximize event, only a resize. Elsewhere a
    // resize can come while the window is still on its way in.
    let wasFull = false;
    win.on("enter-full-screen", () => (wasFull = true));
    win.on("resize", () => {
        if (!wasFull || win.isDestroyed() || win.isFullScreen()) return;
        wasFull = false;
        leavePageFullscreen(win);
    });
}

module.exports = { syncPageFullscreen, leavePageFullscreen };
