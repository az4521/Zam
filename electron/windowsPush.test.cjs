const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { createWindowsPush, pipeName, quoteArg } = require("./windowsPush.cjs");

const URI = "https://wns2-test.notify.windows.com/w/?token=abc";

function rig({ answers = [{ uri: URI }], dir, isPackaged = true } = {}) {
    dir ??= fs.mkdtempSync(path.join(os.tmpdir(), "zam-wns-"));
    const calls = [];
    const statuses = [];
    const messages = [];
    const push = createWindowsPush({
        app: {
            getPath: (p) => (p === "exe" ? "C:\\Program Files\\Zam.exe" : dir),
            isPackaged,
            getAppPath: () => "C:\\zam",
        },
        onStatus: (s) => statuses.push(s),
        onMessage: (m) => messages.push(m.toString()),
        runHelper: async (args) => {
            calls.push(args);
            if (args[0] === "unregister") return { err: null, stdout: "" };
            const next = answers.length > 1 ? answers.shift() : answers[0];
            return { err: null, stdout: JSON.stringify(next) };
        },
        runListener: (pipe) => calls.push(["listen", pipe]),
    });
    return { push, calls, statuses, messages, dir };
}

test("switching on registers how to start Zam and reports the channel", async (t) => {
    const r = rig();
    t.after(() => r.push.close());
    const status = await r.push.setEnabled(true);
    assert.equal(status.endpoint, URI);
    assert.equal(status.error, null);
    const [mode, pipe, , command, login] = r.calls[0];
    assert.equal(mode, "register");
    assert.equal(pipe, pipeName(r.dir));
    assert.equal(command, '"C:\\Program Files\\Zam.exe" --push-wake');
    assert.equal(login, "login");
    assert.deepEqual(r.calls[1], ["listen", pipe]);
});

const modes = (r) => r.calls.map((c) => c[0]);

test("is on by default, but does nothing until someone is signed in", async (t) => {
    const r = rig();
    t.after(() => r.push.close());
    assert.equal(r.push.status().enabled, true);
    await r.push.start();
    assert.deepEqual(r.calls, []);
    await r.push.signedIn();
    assert.deepEqual(modes(r), ["register", "listen"]);
    assert.equal(r.push.status().endpoint, URI);
    await r.push.signedIn();
    assert.equal(r.calls.length, 2);
});

test("switched off before it ever ran, it stays off", async (t) => {
    const r = rig();
    await r.push.setEnabled(false);
    const next = rig({ dir: r.dir });
    t.after(() => next.push.close());
    assert.equal(next.push.status().enabled, false);
    await next.push.signedIn();
    assert.deepEqual(next.calls, []);
});

test("a development build is off by default", () => {
    assert.equal(rig({ isPackaged: false }).push.status().enabled, false);
});

test("switched on in a development build, it does not start at login", async (t) => {
    const r = rig({ isPackaged: false });
    t.after(() => r.push.close());
    await r.push.setEnabled(true);
    assert.equal(r.calls[0].includes("login"), false);
});

test("without a channel there is nothing to listen for", async (t) => {
    const r = rig({ answers: [{ error: "CHANNEL" }] });
    t.after(() => r.push.close());
    assert.equal((await r.push.setEnabled(true)).error, "CHANNEL");
    assert.deepEqual(modes(r), ["register"]);
});

test("a failed renewal keeps the channel there is", async (t) => {
    const r = rig();
    await r.push.setEnabled(true);
    r.push.close();
    const next = rig({ dir: r.dir, answers: [{ error: "CHANNEL" }] });
    t.after(() => next.push.close());
    await next.push.start();
    assert.equal(next.push.status().endpoint, URI);
    assert.equal(next.push.status().error, "CHANNEL");
    assert.deepEqual(modes(next), ["register", "listen"]);
});

test("switching off unregisters and forgets the channel", async (t) => {
    const r = rig();
    t.after(() => r.push.close());
    await r.push.setEnabled(true);
    const status = await r.push.setEnabled(false);
    assert.deepEqual(r.calls.at(-1), ["unregister", pipeName(r.dir)]);
    assert.equal(status.enabled, false);
    assert.equal(status.endpoint, null);
    assert.equal(await r.push.listen(), false);
});

test(
    "a push arrives over the pipe, and an oversized one does not",
    { skip: process.platform !== "win32" },
    async (t) => {
        const r = rig();
        t.after(() => r.push.close());
        await r.push.setEnabled(true);
        const send = (body) =>
            new Promise((resolve) => {
                const s = net.connect(`\\\\.\\pipe\\${pipeName(r.dir)}`);
                s.on("error", () => {});
                s.on("close", resolve);
                s.end(body);
            });
        await send('{"notification":{"event_id":"$é"}}');
        await send("x".repeat(20_000));
        assert.deepEqual(r.messages, ['{"notification":{"event_id":"$é"}}']);
    },
);

test("command line quoting", () => {
    assert.equal(quoteArg("C:\\a b\\"), '"C:\\a b\\\\"');
    assert.equal(quoteArg('a"b'), '"a\\"b"');
});
