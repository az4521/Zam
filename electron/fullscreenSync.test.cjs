// Run with: node --test electron/fullscreenSync.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { syncPageFullscreen } = require("./fullscreenSync.cjs");

function fakeWindow(platform) {
    const win = new EventEmitter();
    win.full = false;
    win.scripts = 0;
    win.isDestroyed = () => false;
    win.isFullScreen = () => win.full;
    win.webContents = {
        isDestroyed: () => false,
        executeJavaScript: async () => void win.scripts++,
    };
    syncPageFullscreen(win, platform);
    return win;
}

test("the page leaves full screen when its window does", () => {
    const win = fakeWindow("linux");
    win.full = true;
    win.emit("enter-full-screen");
    assert.equal(win.scripts, 0);
    win.full = false;
    win.emit("leave-full-screen");
    assert.equal(win.scripts, 1);
});

test("Windows: a resize out of full screen counts, once", () => {
    const win = fakeWindow("win32");
    win.emit("resize");
    assert.equal(win.scripts, 0);
    win.full = true;
    win.emit("enter-full-screen");
    win.emit("resize");
    assert.equal(win.scripts, 0);
    win.full = false;
    win.emit("resize");
    win.emit("resize");
    assert.equal(win.scripts, 1);
});

test("elsewhere a resize proves nothing", () => {
    const win = fakeWindow("linux");
    win.emit("enter-full-screen");
    win.emit("resize");
    assert.equal(win.scripts, 0);
});
