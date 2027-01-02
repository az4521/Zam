// Run with: node --test electron/pluginFetch.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { registerPluginFetch } = require("./pluginFetch.cjs");

// The bridge over a fake net.request that never answers: `open(over)` asks for
// a request as the page does, `sent` holds what net.request was given.
function setup() {
    const handlers = new Map();
    const sent = [];
    registerPluginFetch(
        { handle: (name, fn) => handlers.set(name, fn) },
        {
            request(options) {
                const req = new EventEmitter();
                req.options = options;
                req.aborted = 0;
                req.setHeader = () => {};
                req.write = () => {};
                req.end = () => {};
                req.abort = () => {
                    req.aborted++;
                };
                sent.push(req);
                return req;
            },
        },
    );
    const sender = Object.assign(new EventEmitter(), { id: 1 });
    const open = (over) =>
        handlers.get("plugin-fetch:open")(
            { sender },
            {
                id: 1,
                pluginId: "example.plugin",
                url: "https://example.org/",
                method: "GET",
                headers: [],
                body: null,
                ...over,
            },
        );
    return { open, sender, sent };
}

test("passes the priority to net.request", () => {
    const { open, sent } = setup();
    open({ priority: "highest" });
    assert.equal(sent[0].options.priority, "highest");
});

test("leaves the priority out for a plugin that gives none", () => {
    const { open, sent } = setup();
    open();
    assert.deepEqual(sent[0].options, {
        url: "https://example.org/",
        method: "GET",
        redirect: "manual",
        credentials: "omit",
        useSessionCookies: false,
        cache: "default",
    });
});

test("refuses an unknown priority", async () => {
    const { open, sent } = setup();
    assert.deepEqual(await open({ priority: "urgent" }), {
        ok: false,
        error: "bad priority",
    });
    assert.equal(sent.length, 0);
});

test("a reload aborts the page's requests", () => {
    const { open, sender, sent } = setup();
    open();
    sender.emit("did-start-navigation", {
        isMainFrame: true,
        isSameDocument: true,
    });
    assert.equal(sent[0].aborted, 0);
    sender.emit("did-start-navigation", {
        isMainFrame: true,
        isSameDocument: false,
    });
    assert.equal(sent[0].aborted, 1);
});
