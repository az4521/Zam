// Zam started by a push while it was quit (`--push-wake`): no tray icon and no
// visible window. A hidden page passes each push to the service worker, which
// builds the notification exactly as it does for web push (static/sw.js,
// DESKTOP_PUSH) and hands it back to be shown from here. The process leaves
// once nothing is left to do; opening Zam or clicking a notification turns it
// into the normal app (main.cjs startFullApp).

const crypto = require("crypto");

// A push normally follows the start at once.
const FIRST_PUSH_MS = 15_000;
const IDLE_EXIT_MS = 5_000;
// A Linux notification can only be clicked while the process that showed it is
// running, so stay for a while after the last one. On Windows only this process
// can take one down once its message is read elsewhere.
const SHOWN_EXIT_MS = 10 * 60_000;
// The worker is there within moments or not at all (its first start failed,
// or an older worker that does not know DESKTOP_PUSH).
const WORKER_ACK_MS = 10_000;
// Longer than a ring (RING_AUTO_DISMISS_MS) plus the enrichment before it.
const WORKER_DONE_MS = 90_000;
// Longer than a reply takes at worst: key requests, and the wait for the crypto
// store while a push is decrypted.
const REPLY_MS = 60_000;
// Older notifications of one room left in the Action Center, see makeRoom.
const KEPT_PER_TAG = 5;
// A toast has room for about four lines below its title.
const MORE_LINES = 3;
const MORE_LINE_CHARS = 120;

/** The push-gateway body, or null when it is not one. */
function parsePush(message) {
    try {
        const body = JSON.parse(message.toString("utf8"));
        return body && typeof body === "object" && !Array.isArray(body)
            ? body
            : null;
    } catch {
        return null;
    }
}

/** The homeserver's test push of a new pusher (MSC4174), for the worker to
 *  confirm. */
const isAckPush = (body) => typeof body.ack_token === "string";

/** A read receipt moved the unread count; there is no message to show. */
function isBadgePush(body) {
    const n =
        body.notification && typeof body.notification === "object"
            ? body.notification
            : body;
    return !n.event_id;
}

/**
 * @param {object} deps
 * @param {() => Promise<{ send: (channel: string, ...args: unknown[]) => void,
 *   close: () => void }>} deps.openPage the hidden page, ready to receive
 * @param {(n: { title: string, body: string, silent: boolean,
 *   canReply: boolean, plain: boolean, data: object }) => {
 *   onClick: (cb: () => void) => void, onClose: (cb: () => void) => void,
 *   onReply: (cb: (text: string) => void) => void,
 *   onTimedOut: (cb: () => void) => void, holdsDraft: boolean,
 *   setMore: ((text: string) => Promise<boolean>) | null,
 *   close: () => void }} deps.showNotification
 *   `onTimedOut`: it left the screen for the Action Center. `holdsDraft`: a
 *   reply can be typed into it, which closing it would erase. `setMore` sets
 *   the text of later messages in it, and `plain` asks for one without that
 * @param {(data: object) => void} deps.onOpen a notification was clicked; with
 *   `unsentReply` when it was the one about a reply that did not go out
 * @param {(data: object, text: string) => void} deps.onReply a reply, once this
 *   has become the full app, which then sends it
 * @param {() => void} deps.exit
 * @param {typeof setTimeout} [deps.setTimer]
 * @param {typeof clearTimeout} [deps.clearTimer]
 */
function createPushWake({
    openPage,
    showNotification,
    onOpen,
    onReply,
    exit,
    setTimer = setTimeout,
    clearTimer = clearTimeout,
}) {
    const shown = new Map(); // tag -> entries (see post), oldest first
    const working = new Map(); // push id -> { body, timer, acked, showedAny }
    let nextId = 1;
    let page = null;
    let exitTimer = null;
    let stopped = false;

    function armExit(ms) {
        clearTimer(exitTimer);
        if (!stopped) exitTimer = setTimer(leave, ms);
    }
    function leave() {
        if (stopped || working.size) return;
        stop();
        exit();
    }
    function settle() {
        if (!working.size) armExit(shown.size ? SHOWN_EXIT_MS : IDLE_EXIT_MS);
    }

    function show(n) {
        const onScreen = shown.get(n.tag)?.find((e) => !e.timedOut);
        if (n.canReply && onScreen?.popup.setMore) addTo(onScreen, n);
        else post(n);
    }
    /** Add a message to the notification on screen, where a reply may be half
     *  typed. No new popup, so not to one that is in the Action Center. */
    function addTo(entry, n) {
        const text = n.title === entry.title ? n.body : `${n.title}: ${n.body}`;
        entry.more.push(
            String(text).replace(/\s+/g, " ").trim().slice(0, MORE_LINE_CHARS),
        );
        entry.more = entry.more.slice(-MORE_LINES);
        entry.newest = n.data || {};
        void setMore(entry).then((ok) => {
            // Gone in the meantime, or it cannot be changed.
            if (!ok && !entry.done && !stopped) post(n);
        });
    }
    /** One at a time, so that an older text never lands last. */
    function setMore(entry) {
        const { setMore: set } = entry.popup;
        const text = entry.more.join("\n");
        entry.setting = entry.setting.then(() => set(text)).catch(() => false);
        return entry.setting;
    }

    function post({ tag, title, body, silent, data, canReply, plain }) {
        makeRoom(tag);
        const entry = {
            popup: null,
            title,
            data: data || {},
            newest: data || {}, // of the last message in it
            more: [], // messages added since
            setting: Promise.resolve(true),
            timedOut: false,
            done: false, // opened, or taken down by us
        };
        const popup = showNotification({
            title,
            body,
            silent: !!silent,
            canReply: !!canReply,
            plain: !!plain,
            data: entry.data,
        });
        entry.popup = popup;
        shown.set(tag, [...(shown.get(tag) ?? []), entry]);
        popup.onTimedOut(() => (entry.timedOut = true));
        popup.onClick(() => {
            if (!forget(tag, entry)) return;
            // The room opens, so its other notifications are done too.
            entry.done = true;
            close(tag);
            onOpen(entry.newest);
        });
        popup.onReply((text) => {
            if (!text.trim() || !forget(tag, entry)) return;
            reply(entry.data, text);
        });
        popup.onClose(() => {
            // Replaced or taken down by us: already forgotten.
            if (!forget(tag, entry)) return;
            // Ends the worker's ring for a call. The worker knows only the
            // tag, so not while another notification has it.
            if (stopped || shown.has(tag)) return;
            page?.then((p) => p.send("push-wake:closed", tag)).catch(() => {});
            settle();
        });
        // Empties the line for later messages, which shows a placeholder until
        // then. A toast where that fails is replaced by one without the line.
        if (popup.setMore)
            void setMore(entry).then((ok) => {
                if (ok || stopped || !forget(tag, entry)) return;
                // Not `done`: messages added since still need showing.
                popup.close();
                post({ tag, title, body, silent, data, canReply, plain: true });
            });
    }
    /** False when it was already forgotten. */
    function forget(tag, entry) {
        const entries = shown.get(tag);
        if (!entries?.includes(entry)) return false;
        const rest = entries.filter((e) => e !== entry);
        if (rest.length) shown.set(tag, rest);
        else shown.delete(tag);
        return true;
    }
    function close(tag) {
        const entries = shown.get(tag) ?? [];
        shown.delete(tag);
        for (const entry of entries) {
            entry.done = true;
            entry.popup.close();
        }
    }
    /** Take down what a new notification replaces, except where a reply may be
     *  half typed: Windows does not say, and closing the toast erases it. That
     *  is the one on screen, or any in the Action Center. Windows shows one at
     *  a time, so those after the one on screen are still waiting their turn
     *  and a burst of messages pops up only its first and its last. */
    function makeRoom(tag) {
        const entries = shown.get(tag) ?? [];
        const drafts = entries.filter((e) => e.popup.holdsDraft);
        const onScreen = drafts.find((e) => !e.timedOut);
        const inCenter = drafts.filter((e) => e.timedOut).slice(-KEPT_PER_TAG);
        for (const entry of entries) {
            if (entry === onScreen || inCenter.includes(entry)) continue;
            forget(tag, entry);
            entry.done = true;
            entry.popup.close();
        }
    }

    function finish(id) {
        const job = working.get(id);
        if (!job) return;
        clearTimer(job.timer);
        working.delete(id);
        if (stopped) closePage();
        else settle();
    }
    /** Send a reply: from a notification above, or from one an earlier process
     *  left in the Action Center. */
    function reply(data, text) {
        text = text.trim();
        if (!text) return;
        if (stopped) onReply(data, text);
        else void sendReply(data, text);
    }
    /** Have the worker send a reply, without opening Zam. */
    async function sendReply(data, text) {
        const id = nextId++;
        clearTimer(exitTimer);
        working.set(id, {
            reply: { data, text },
            timer: setTimer(() => replied(id, false), REPLY_MS),
        });
        try {
            page ??= openPage();
            const p = await page;
            if (working.has(id))
                p.send("push-wake:reply", id, {
                    roomId: data.roomId,
                    eventId: data.eventId,
                    userId: data.userId,
                    text,
                    txnId: `zam-notif-${crypto.randomUUID()}`,
                });
        } catch (err) {
            console.error("[push] could not open the page:", err);
            page = null;
            replied(id, false);
        }
    }
    function replied(id, ok) {
        const job = working.get(id);
        if (!job?.reply) return;
        // It may have gone through after all, so never send it again unasked.
        if (!ok)
            show({
                tag: `reply:${id}`,
                title: "Reply not sent",
                body: job.reply.text,
                data: { ...job.reply.data, unsentReply: job.reply.text },
            });
        finish(id);
    }

    /** The worker never answered: a message must still not go missing. */
    function fallBack(id) {
        const job = working.get(id);
        if (!job) return;
        if (!job.acked && !isBadgePush(job.body))
            show({
                tag: `push:${id}`,
                title: "New message",
                body: "You have a new message",
                data: {},
            });
        finish(id);
    }

    async function push(message) {
        if (stopped) return;
        const body = parsePush(message);
        // Nothing on screen that a badge push could take down.
        if (
            !body ||
            (isBadgePush(body) &&
                !isAckPush(body) &&
                !shown.size &&
                !working.size)
        ) {
            settle();
            return;
        }
        const id = nextId++;
        const job = { body, acked: false, timer: null };
        working.set(id, job);
        clearTimer(exitTimer);
        job.timer = setTimer(() => fallBack(id), WORKER_ACK_MS);
        try {
            page ??= openPage();
            const p = await page;
            if (working.has(id) && !stopped)
                p.send(
                    "push-wake:push",
                    id,
                    body,
                    [...shown].map(([tag, entries]) => ({
                        tag,
                        data: entries.at(-1).newest,
                    })),
                );
        } catch (err) {
            console.error("[push] could not open the page:", err);
            page = null;
            fallBack(id);
        }
    }

    /** What the worker says about push `id`. */
    function fromWorker(id, message) {
        if (!message) return;
        // Then only the replies still on their way count.
        if (stopped && message.type !== "replied") return;
        // Pushes that overlap share the newest one's port, so these can name
        // a push that is already done.
        if (message.type === "show") return show(message.notification);
        if (message.type === "close") return close(message.tag);
        const job = working.get(id);
        if (!job) return;
        if (message.type === "ack") {
            job.acked = true;
            clearTimer(job.timer);
            job.timer = setTimer(() => finish(id), WORKER_DONE_MS);
        } else if (message.type === "done") finish(id);
        else if (message.type === "replied") replied(id, message.ok === true);
    }

    /** Stop handling pushes, taking the hidden page down. Notifications stay
     *  up: they belong to the full app from here on. */
    function stop() {
        stopped = true;
        clearTimer(exitTimer);
        for (const [id, job] of working) {
            if (job.reply) continue;
            clearTimer(job.timer);
            working.delete(id);
        }
        closePage();
    }
    /** Once stopped, but not before the replies on their way are out. */
    function closePage() {
        if (working.size) return;
        page?.then((p) => p.close()).catch(() => {});
        page = null;
    }

    armExit(FIRST_PUSH_MS);
    return { push, reply, fromWorker, stop };
}

module.exports = { createPushWake };
