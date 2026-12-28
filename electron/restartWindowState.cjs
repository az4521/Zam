// How the window was (hidden to the tray, minimised, in use or not) when Zam
// restarted itself: an update install, a settings relaunch. The next launch
// reads it once and opens the window the same way, so an update applied while
// Zam sat in the tray does not pop a window up over whatever the user is doing,
// and one applied while they type in another app does not take the focus.
//
// Only a restart Zam started records it, and only a launch soon after reads it:
// a stale record (an installer that never relaunched, a crash) must not leave a
// later, user-started launch with no window.

const fs = require("fs");
const path = require("path");

const FILE = "restart-window-state.json";
// A silent Windows install can take a minute or more; anything past this is a
// launch the user started.
const MAX_AGE_MS = 15 * 60 * 1000;
const MODES = new Set(["hidden", "minimized", "inactive", "shown"]);

/** "hidden" | "minimized" | "inactive" (on screen, another app in use) |
 *  "shown" for a window (or none). `appFocused`: any of Zam's windows is. */
function windowMode(win, appFocused) {
    if (!win || win.isDestroyed()) return "shown";
    if (!win.isVisible()) return "hidden";
    if (win.isMinimized()) return "minimized";
    return appFocused ? "shown" : "inactive";
}

function createRestartWindowState({ userDataDir, now = () => Date.now() }) {
    const file = path.join(userDataDir, FILE);

    /** Called right before Zam quits to restart itself. */
    function record(mode) {
        if (!MODES.has(mode)) return;
        try {
            fs.writeFileSync(file, JSON.stringify({ mode, ts: now() }));
        } catch {
            // Best-effort: the window just opens on screen as usual.
        }
    }

    /** A restart that did not happen after all. */
    function clear() {
        try {
            fs.rmSync(file, { force: true });
        } catch {
            // Left behind: it expires (MAX_AGE_MS).
        }
    }

    /**
     * Once per launch: the recorded mode, or "shown" when there is no fresh
     * record. The record is removed either way.
     */
    function take() {
        let saved = null;
        try {
            saved = JSON.parse(fs.readFileSync(file, "utf8"));
        } catch {
            return "shown";
        }
        clear();
        const age = now() - Number(saved?.ts);
        if (!(age >= 0 && age <= MAX_AGE_MS)) return "shown";
        return MODES.has(saved?.mode) ? saved.mode : "shown";
    }

    return { record, clear, take };
}

module.exports = { createRestartWindowState, windowMode, MAX_AGE_MS };
