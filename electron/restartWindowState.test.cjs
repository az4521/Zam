// Run with: node --test electron/restartWindowState.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
    createRestartWindowState,
    windowMode,
    MAX_AGE_MS,
} = require("./restartWindowState.cjs");

function tempDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), "zam-restart-window-"));
}

test("a hidden window restarts hidden, once", () => {
    const dir = tempDir();
    createRestartWindowState({ userDataDir: dir }).record("hidden");
    const next = createRestartWindowState({ userDataDir: dir });
    assert.equal(next.take(), "hidden");
    assert.equal(next.take(), "shown");
});

test("a minimised window restarts minimised", () => {
    const dir = tempDir();
    createRestartWindowState({ userDataDir: dir }).record("minimized");
    assert.equal(
        createRestartWindowState({ userDataDir: dir }).take(),
        "minimized",
    );
});

test("a window that was not in use restarts without the focus", () => {
    const dir = tempDir();
    createRestartWindowState({ userDataDir: dir }).record("inactive");
    assert.equal(
        createRestartWindowState({ userDataDir: dir }).take(),
        "inactive",
    );
});

test("no record opens the window", () => {
    assert.equal(
        createRestartWindowState({ userDataDir: tempDir() }).take(),
        "shown",
    );
});

test("a stale record is ignored and removed", () => {
    const dir = tempDir();
    let t = 1_000_000;
    const state = createRestartWindowState({ userDataDir: dir, now: () => t });
    state.record("hidden");
    t += MAX_AGE_MS + 1;
    assert.equal(state.take(), "shown");
    assert.equal(
        fs.existsSync(path.join(dir, "restart-window-state.json")),
        false,
    );
});

test("a cleared record opens the window", () => {
    const dir = tempDir();
    const state = createRestartWindowState({ userDataDir: dir });
    state.record("hidden");
    state.clear();
    assert.equal(state.take(), "shown");
});

test("windowMode reads the window", () => {
    const win = (visible, minimized) => ({
        isDestroyed: () => false,
        isVisible: () => visible,
        isMinimized: () => minimized,
    });
    assert.equal(windowMode(win(false, false)), "hidden");
    assert.equal(windowMode(win(true, true)), "minimized");
    assert.equal(windowMode(win(true, false), true), "shown");
    // Open while another app is in use: must not come back with the focus.
    assert.equal(windowMode(win(true, false), false), "inactive");
    assert.equal(windowMode(null), "shown");
});
