const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createPushWake } = require("./pushWake.cjs");

const message = Buffer.from(
    JSON.stringify({ notification: { room_id: "!r", event_id: "$e" } }),
);
const badge = Buffer.from(
    JSON.stringify({ notification: { counts: { unread: 2 } } }),
);
const tick = () => new Promise((r) => setImmediate(r));

function rig({ openPage } = {}) {
    const timers = new Map();
    let timerId = 0;
    const r = {
        sent: [],
        popups: [],
        opened: [],
        replies: [],
        exits: 0,
        pageClosed: 0,
    };
    r.wake = createPushWake({
        openPage:
            openPage ??
            (async () => ({
                send: (...a) => r.sent.push(a),
                close: () => r.pageClosed++,
            })),
        showNotification: (n) => {
            const popup = { ...n, closed: false };
            r.popups.push(popup);
            return {
                onClick: (cb) => (popup.click = cb),
                onClose: (cb) => (popup.dismiss = cb),
                onReply: (cb) => (popup.reply = cb),
                close: () => {
                    popup.closed = true;
                    popup.dismiss();
                },
            };
        },
        onOpen: (d) => r.opened.push(d),
        onReply: (d, text) => r.replies.push([d.roomId, text]),
        exit: () => r.exits++,
        setTimer: (fn, ms) => {
            timers.set(++timerId, { fn, ms });
            return timerId;
        },
        clearTimer: (id) => timers.delete(id),
    });
    r.delays = () => [...timers.values()].map((t) => t.ms);
    r.fire = () => {
        const [id, t] = [...timers][0];
        timers.delete(id);
        t.fn();
    };
    r.show = (id, tag, data = {}) =>
        r.wake.fromWorker(id, {
            type: "show",
            notification: { tag, title: "T", body: "B", data },
        });
    return r;
}

test("leaves when no push follows the start", () => {
    const r = rig();
    r.fire();
    assert.equal(r.exits, 1);
});

test("a badge push with nothing on screen opens no page", async () => {
    const r = rig();
    await r.wake.push(badge);
    assert.equal(r.sent.length, 0);
    assert.deepEqual(r.delays(), [5_000]);
});

test("shows what the worker builds, stays for clicks, then leaves", async () => {
    const r = rig();
    await r.wake.push(message);
    assert.equal(r.sent[0][0], "push-wake:push");
    r.wake.fromWorker(1, { type: "ack" });
    r.show(1, "a", { roomId: "!r" });
    r.wake.fromWorker(1, { type: "done" });
    assert.equal(r.popups[0].title, "T");
    assert.deepEqual(r.delays(), [600_000]);
    r.popups[0].dismiss();
    await tick();
    assert.deepEqual(r.sent.at(-1), ["push-wake:closed", "a"]);
    assert.deepEqual(r.delays(), [5_000]);
    r.fire();
    assert.equal(r.exits, 1);
    assert.equal(r.popups.length, 1);
});

test("a click opens the room, also after becoming the full app", async () => {
    const r = rig();
    await r.wake.push(message);
    r.show(1, "a", { roomId: "!a" });
    r.show(1, "b", { roomId: "!b" });
    r.wake.stop();
    r.popups[0].click();
    r.popups[1].click();
    await tick();
    assert.deepEqual(
        r.opened.map((d) => d.roomId),
        ["!a", "!b"],
    );
    assert.equal(r.pageClosed, 1);
    assert.deepEqual(r.delays(), []);
});

test("a reply goes out through the worker, without opening Zam", async () => {
    const r = rig();
    await r.wake.push(message);
    r.show(1, "a", { roomId: "!a", eventId: "$a", userId: "@me" });
    r.wake.fromWorker(1, { type: "done" });
    r.popups[0].reply("  hello ");
    await tick();
    const [channel, id, sent] = r.sent.at(-1);
    assert.equal(channel, "push-wake:reply");
    assert.equal(sent.text, "hello");
    assert.equal(sent.roomId, "!a");
    assert.equal(sent.userId, "@me");
    assert.match(sent.txnId, /^zam-notif-/);
    assert.deepEqual(r.delays(), [60_000]);
    r.wake.fromWorker(id, { type: "replied", ok: true });
    assert.equal(r.popups.length, 1);
    assert.deepEqual(r.delays(), [5_000]);
    assert.deepEqual(r.opened, []);
});

test("a reply that did not go out is kept, for the composer", async () => {
    const r = rig();
    await r.wake.push(message);
    r.show(1, "a", { roomId: "!a", userId: "@me" });
    r.popups[0].reply("hello");
    await tick();
    r.wake.fromWorker(2, { type: "replied", ok: false });
    assert.equal(r.popups[1].title, "Reply not sent");
    assert.equal(r.popups[1].body, "hello");
    r.popups[1].click();
    assert.equal(r.opened[0].unsentReply, "hello");
    assert.equal(r.opened[0].roomId, "!a");
});

test("opening Zam lets a reply finish; later ones go to the page", async () => {
    const r = rig();
    await r.wake.push(message);
    r.show(1, "a", { roomId: "!a", userId: "@me" });
    r.show(1, "b", { roomId: "!b", userId: "@me" });
    r.popups[0].reply("first");
    await tick();
    r.wake.stop();
    await tick();
    assert.equal(r.pageClosed, 0);
    r.wake.fromWorker(2, { type: "replied", ok: true });
    await tick();
    assert.equal(r.pageClosed, 1);
    r.popups[1].reply("second");
    assert.deepEqual(r.replies, [["!b", "second"]]);
    assert.deepEqual(r.delays(), []);
});

test("a reply to a notification of an earlier process goes out", async () => {
    const r = rig();
    r.wake.reply({ roomId: "!a", userId: "@me" }, " late ");
    await tick();
    assert.equal(r.sent[0][0], "push-wake:reply");
    assert.equal(r.sent[0][2].text, "late");
    assert.deepEqual(r.delays(), [60_000]);
    r.wake.fromWorker(1, { type: "replied", ok: true });
    r.fire();
    assert.equal(r.exits, 1);
});

test("replacing a notification is not reported as a dismissal", async () => {
    const r = rig();
    await r.wake.push(message);
    r.show(1, "a");
    r.show(1, "a");
    await tick();
    assert.equal(r.popups[0].closed, true);
    assert.ok(!r.sent.some((s) => s[0] === "push-wake:closed"));
});

test("an unanswered push still shows a generic notification", async () => {
    const r = rig();
    await r.wake.push(message);
    r.fire();
    assert.equal(r.popups[0].title, "New message");
    const broken = rig({
        openPage: async () => {
            throw new Error("no");
        },
    });
    await broken.wake.push(message);
    assert.equal(broken.popups.length, 1);
});

test("a show is kept when it names a push that is already done", async () => {
    const r = rig();
    await r.wake.push(message);
    await r.wake.push(message);
    r.wake.fromWorker(2, { type: "done" });
    r.show(2, "late");
    assert.equal(r.popups.length, 1);
});
