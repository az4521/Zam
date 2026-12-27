const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const {
    createWindowsPush,
    installRuntime,
    pipeName,
    quoteArg,
} = require("./windowsPush.cjs");

const URI = "https://wns2-test.notify.windows.com/w/?token=abc";

function rig({ answers = [{ uri: URI }], dir, install, settleMs } = {}) {
    dir ??= fs.mkdtempSync(path.join(os.tmpdir(), "zam-wns-"));
    const calls = [];
    const statuses = [];
    const messages = [];
    const push = createWindowsPush({
        app: {
            getPath: (p) => (p === "exe" ? "C:\\Program Files\\Zam.exe" : dir),
            isPackaged: true,
        },
        fetch: async () => assert.fail("no download"),
        onStatus: (s) => statuses.push(s),
        onMessage: (m) => messages.push(m.toString()),
        settleMs,
        runHelper: async (args) => {
            calls.push(args);
            if (args[0] === "unregister") return { err: null, stdout: "" };
            const next = answers.length > 1 ? answers.shift() : answers[0];
            return { err: null, stdout: JSON.stringify(next) };
        },
        install: async () => {
            calls.push(["install"]);
            await install?.();
        },
    });
    return { push, calls, statuses, messages, dir };
}

test("switching on registers how to start Zam and reports the channel", async (t) => {
    const r = rig();
    t.after(() => r.push.close());
    const status = await r.push.setEnabled(true);
    assert.equal(status.endpoint, URI);
    assert.equal(status.error, null);
    const [mode, , pipe, command] = r.calls[0];
    assert.equal(mode, "register");
    assert.equal(pipe, pipeName(r.dir));
    assert.equal(command, '"C:\\Program Files\\Zam.exe" --push-wake');
});

test("the runtime is installed only when the user switches this on", async (t) => {
    const r = rig({ answers: [{ error: "NO_RUNTIME" }, { uri: URI }] });
    t.after(() => r.push.close());
    const status = await r.push.setEnabled(true);
    assert.deepEqual(
        r.calls.map((c) => c[0]),
        ["register", "install", "register"],
    );
    assert.equal(r.statuses[0].installing, true);
    assert.equal(status.installing, false);
    assert.equal(status.endpoint, URI);
    r.push.close();

    const later = rig({ dir: r.dir, answers: [{ error: "NO_RUNTIME" }] });
    t.after(() => later.push.close());
    await later.push.start();
    assert.deepEqual(
        later.calls.map((c) => c[0]),
        ["register"],
    );
    assert.equal(later.push.status().error, "NO_RUNTIME");
});

test("a failed install is reported and ends the installing state", async (t) => {
    const r = rig({
        answers: [{ error: "NO_RUNTIME" }],
        install: async () => {
            throw new Error("offline");
        },
    });
    t.after(() => r.push.close());
    const status = await r.push.setEnabled(true);
    assert.equal(status.error, "FAILED");
    assert.equal(status.installing, false);
});

test("tries again when Windows' push process crashed, but only once", async (t) => {
    const crash = { error: "FAILED", code: "0x80080005" };
    const r = rig({ answers: [crash, { uri: URI }] });
    t.after(() => r.push.close());
    assert.equal((await r.push.setEnabled(true)).endpoint, URI);

    const stuck = rig({ answers: [crash] });
    t.after(() => stuck.push.close());
    assert.equal((await stuck.push.setEnabled(true)).error, "FAILED");
    assert.equal(stuck.calls.length, 2);
});

test("switched off and on again, it waits for Windows to settle", async (t) => {
    const r = rig({ settleMs: 200 });
    t.after(() => r.push.close());
    let start = Date.now();
    await r.push.setEnabled(true);
    assert.ok(Date.now() - start < 150);
    await r.push.setEnabled(false);
    start = Date.now();
    await r.push.setEnabled(true);
    assert.ok(Date.now() - start >= 150);
    assert.equal(r.calls.at(-1)[0], "register");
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
});

test("switching off unregisters and forgets the channel", async (t) => {
    const r = rig();
    t.after(() => r.push.close());
    await r.push.setEnabled(true);
    const status = await r.push.setEnabled(false);
    assert.equal(r.calls.at(-1)[0], "unregister");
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

test("the installer is not run unless its checksum matches", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zam-wns-"));
    await assert.rejects(
        installRuntime({
            dir,
            fetch: async () => new Response("not the installer"),
            run: async () => assert.fail("ran it"),
        }),
        /checksum/,
    );
    assert.deepEqual(fs.readdirSync(dir), []);
});

test("command line quoting", () => {
    assert.equal(quoteArg("C:\\a b\\"), '"C:\\a b\\\\"');
    assert.equal(quoteArg('a"b'), '"a\\"b"');
});
