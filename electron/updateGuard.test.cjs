// Run with: node --test electron/updateGuard.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createUpdateGuard } = require("./updateGuard.cjs");

function tempDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), "zam-update-guard-"));
}

function guard(dir, currentVersion) {
    return createUpdateGuard({ userDataDir: dir, currentVersion });
}

test("an install that did not take is recorded as failed", () => {
    const dir = tempDir();
    guard(dir, "1.0.0").beginInstall("1.1.0", {
        installer: "Zam-Setup-1.1.0.exe",
    });
    const next = guard(dir, "1.0.0");
    assert.equal(next.reconcile().pendingFailed, true);
    assert.equal(next.isFailed("1.1.0"), true);
});

test("an install that took is not a failure", () => {
    const dir = tempDir();
    guard(dir, "1.0.0").beginInstall("1.1.0");
    const next = guard(dir, "1.1.0");
    assert.equal(next.reconcile().pendingFailed, false);
    assert.equal(next.isFailed("1.1.0"), false);
});

test("a cancelled install leaves nothing pending", () => {
    const dir = tempDir();
    const g = guard(dir, "1.0.0");
    g.beginInstall("1.1.0", { installer: "Zam-Setup-1.1.0.exe" });
    g.cancelInstall();
    assert.equal(g.isBlocked("1.1.0"), false);
    const next = guard(dir, "1.0.0");
    assert.equal(
        next.installInProgress(() => true),
        false,
    );
    assert.equal(next.reconcile().pendingFailed, false);
    assert.equal(next.isFailed("1.1.0"), false);
});

test("a relaunch while the installer runs steps aside and keeps the marker", () => {
    const dir = tempDir();
    guard(dir, "1.0.0").beginInstall("1.1.0", {
        installer: "Zam-Setup-1.1.0.exe",
    });
    const asked = [];
    const relaunch = guard(dir, "1.0.0");
    assert.equal(
        relaunch.installInProgress((name) => {
            asked.push(name);
            return true;
        }),
        true,
    );
    assert.deepEqual(asked, ["Zam-Setup-1.1.0.exe"]);
    // The installer finished and failed: the next launch still judges it.
    const later = guard(dir, "1.0.0");
    assert.equal(
        later.installInProgress(() => false),
        false,
    );
    assert.equal(later.reconcile().pendingFailed, true);
});

test("an old marker or a throwing check never blocks a launch", () => {
    const dir = tempDir();
    guard(dir, "1.0.0").beginInstall("1.1.0", {
        installer: "Zam-Setup-1.1.0.exe",
    });
    const g = guard(dir, "1.0.0");
    assert.equal(
        g.installInProgress(() => true, Date.now() + 11 * 60 * 1000),
        false,
    );
    assert.equal(
        g.installInProgress(() => {
            throw new Error("tasklist missing");
        }),
        false,
    );
});

test("the new version never steps aside", () => {
    const dir = tempDir();
    guard(dir, "1.0.0").beginInstall("1.1.0", {
        installer: "Zam-Setup-1.1.0.exe",
    });
    assert.equal(
        guard(dir, "1.1.0").installInProgress(() => true),
        false,
    );
});

test("a marker without an installer name (older build) is judged as before", () => {
    const dir = tempDir();
    guard(dir, "1.0.0").beginInstall("1.1.0");
    const g = guard(dir, "1.0.0");
    assert.equal(
        g.installInProgress(() => true),
        false,
    );
    assert.equal(g.reconcile().pendingFailed, true);
});
