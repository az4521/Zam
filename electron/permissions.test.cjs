// Run with: node --test electron/permissions.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const {
    decidePermission,
    decideDevicePermission,
    resolveRequestOrigin,
    displayRequesterOrigin,
    originOf,
} = require("./permissions.cjs");

const APP = ["http://127.0.0.1:53817"];
const WIDGET = "https://widget.example.org";

test("app origin keeps every permission", () => {
    for (const p of ["notifications", "geolocation", "clipboard-read", "hid"]) {
        assert.equal(decidePermission(p, "http://127.0.0.1:53817", APP), true);
    }
});

test("other origins get only the allow list", () => {
    for (const p of [
        "media",
        "display-capture",
        "fullscreen",
        "clipboard-sanitized-write",
        "speaker-selection",
    ]) {
        assert.equal(decidePermission(p, WIDGET, APP), true, p);
    }
    for (const p of [
        "notifications",
        "geolocation",
        "midi",
        "midiSysex",
        "pointerLock",
        "keyboardLock",
        "openExternal",
        "hid",
        "serial",
        "usb",
        "idle-detection",
        "clipboard-read",
        "storage-access",
    ]) {
        assert.equal(decidePermission(p, WIDGET, APP), false, p);
    }
});

test("opaque or missing origins are not the app", () => {
    assert.equal(decidePermission("notifications", "null", APP), false);
    assert.equal(decidePermission("notifications", "about:blank", APP), false);
    assert.equal(decidePermission("notifications", undefined, APP), false);
    assert.equal(decidePermission("media", undefined, APP), true);
});

test("app origin match is exact (port and scheme)", () => {
    assert.equal(
        decidePermission("notifications", "http://127.0.0.1:9999", APP),
        false,
    );
    assert.equal(
        decidePermission("notifications", "https://127.0.0.1:53817", APP),
        false,
    );
    assert.equal(
        decidePermission("notifications", "http://127.0.0.1:53817/x?y", APP),
        true,
    );
});

test("device access is for the app only", () => {
    assert.equal(decideDevicePermission("http://127.0.0.1:53817", APP), true);
    assert.equal(decideDevicePermission(WIDGET, APP), false);
    assert.equal(decideDevicePermission("null", APP), false);
});

test("no app origin yet denies everything but the allow list", () => {
    assert.equal(decidePermission("notifications", WIDGET, []), false);
    assert.equal(decidePermission("media", WIDGET, []), true);
});

test("request origin from a normal frame URL", () => {
    const d = {
        requestingUrl: "http://127.0.0.1:53817/#/room",
        isMainFrame: true,
    };
    assert.equal(resolveRequestOrigin(d, true, APP), "http://127.0.0.1:53817");
    const w = {
        requestingUrl: "https://widget.example.org/a",
        isMainFrame: false,
    };
    assert.equal(resolveRequestOrigin(w, true, APP), WIDGET);
});

test("about:blank is the app only as the top frame of an app window", () => {
    const top = { requestingUrl: "about:blank", isMainFrame: true };
    assert.equal(
        resolveRequestOrigin(top, true, APP),
        "http://127.0.0.1:53817",
    );
    // A child frame created by a widget inherits the widget origin and
    // shares the app's webContents: it must not count as the app.
    const child = { requestingUrl: "about:blank", isMainFrame: false };
    assert.equal(resolveRequestOrigin(child, true, APP), "about:blank");
    // A top-level about:blank in a window that is not the app's.
    assert.equal(resolveRequestOrigin(top, false, APP), "about:blank");
    assert.equal(resolveRequestOrigin(top, true, []), "about:blank");
});

test("missing requesting URL follows the same rule", () => {
    assert.equal(
        resolveRequestOrigin({ isMainFrame: true }, true, APP),
        "http://127.0.0.1:53817",
    );
    assert.equal(
        resolveRequestOrigin({ isMainFrame: false }, true, APP),
        "about:blank",
    );
});

test("display requester origin: null for the app, origin otherwise", () => {
    assert.equal(displayRequesterOrigin("http://127.0.0.1:53817", APP), null);
    assert.equal(displayRequesterOrigin(WIDGET, APP), WIDGET);
    assert.equal(
        displayRequesterOrigin("https://a.example:8443", APP),
        "https://a.example:8443",
    );
    assert.equal(displayRequesterOrigin("null", APP), "null");
});

test("originOf normalises and rejects opaque values", () => {
    assert.equal(originOf("https://A.example/path"), "https://a.example");
    assert.equal(originOf("about:blank"), null);
    assert.equal(originOf(""), null);
    assert.equal(originOf(undefined), null);
});
