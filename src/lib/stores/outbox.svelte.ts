// Per-room offline outbox store. Owns the reducer state (from utils/outbox),
// exposes per-room reads for the UI, and drives flushing.
//
// Flushing is IMPERATIVE and per-room single-flight. It runs only from event
// triggers — `onSyncReconnected`, the window `online` event, manual retry, and
// the end of an attachment send a text was held for (`releaseOutbox`) — NEVER
// from a tracked `$effect` that reads outbox state. An effect that both
// reads and (via the flush) writes this state would retrigger itself
// (`effect_update_depth_exceeded`, a documented CLAUDE.md landmine). The only
// `$effect`-adjacent code is `initOutbox`, and it just wires listeners.
//
// `queueMessage` deliberately does NOT flush: we queue precisely because we are
// offline, so an immediate send would just fail and requeue. Delivery waits for
// a reconnect / online / manual-retry trigger.
//
// Saved per account in localStorage, so a message written offline or before the
// room loaded survives a reload or the app being killed. An item's id is also its
// transaction id, so sending it again after a restart cannot post it twice.
// Saving it is adapted from Zami by leonsilicon (GPL-3.0-or-later):
// https://github.com/leonsilicon/Zami
import { t } from "$lib/i18n";
import { auth } from "$lib/stores/auth.svelte";
import {
    readScoped,
    removeScoped,
    writeScoped,
} from "$lib/utils/scopedStorage";

import {
    emptyOutbox,
    enqueue,
    markSending,
    markSent,
    markFailed,
    requeue,
    release,
    removeItem,
    itemsForRoom,
    nextSendable,
    parseOutbox,
    pendingFor,
    serializeOutbox,
    roomsWithItems,
    waitingFor,
    type OutboxItem,
    type OutboxState,
    type SavedOutboxItem,
} from "$lib/utils/outbox";
import { classifySendError } from "$lib/utils/sendGating";
import { matrixErrorMessage } from "$lib/utils/knock";
import {
    sendOutboxMessage,
    onSyncReconnected,
    onRoomsMayBeReady,
    isRoomReadyToSend,
} from "$lib/matrix/client";

/** Give up on an item after this many send attempts and mark it failed. */
export const OUTBOX_MAX_ATTEMPTS = 5;

// Whole-record reactivity: reassign `state.s` (never mutate the reducer state in
// place) and bump `state.tick` on every transition so a `$derived` re-runs even
// though the item objects are structurally similar. Callers pair a read with
// `void outboxTick()`.
const state = $state<{ s: OutboxState; tick: number }>({
    s: emptyOutbox,
    tick: 0,
});

// Monotonic counter → stable id + FIFO seq for each queued message.
let counter = 0;

// Single-flight guard: at most one in-flight `flushRoom` per room. Combined with
// `nextSendable` returning null while a room `hasSending`, this guarantees one
// send in flight per room and preserves FIFO order.
const flushing = new Set<string>();

/** queueMessage's `onSent`, by item id, until sent or removed. */
const sentCallbacks = new Map<string, (eventId: string) => void>();

/** Callers of whenOutboxDrained that still wait. */
interface DrainWaiter {
    roomId: string;
    threadRootId: string | null;
    resolve: () => void;
}
const drainWaiters = new Set<DrainWaiter>();

/** Let go of the waiters that `done` matches. */
function resolveDrained(done: (waiter: DrainWaiter) => boolean): void {
    for (const waiter of [...drainWaiters]) {
        if (!done(waiter)) continue;
        drainWaiters.delete(waiter);
        waiter.resolve();
    }
}

const STORAGE_KEY = "zam_outbox";

/** The account whose messages are in `state`. */
let owner: string | null = null;

function save(userId: string, items: readonly SavedOutboxItem[]): void {
    if (items.length === 0) removeScoped(STORAGE_KEY, userId);
    else writeScoped(STORAGE_KEY, userId, serializeOutbox(items));
}

/**
 * Load the signed-in account's saved messages. An expired session gives way to
 * the next account without a reload: what the last one left is not the next
 * one's to send, and stays saved for its own account.
 */
function takeOutbox(): void {
    const userId = auth.userId;
    if (!userId || userId === owner) return;
    if (owner !== null) {
        flushing.clear();
        sentCallbacks.clear();
        state.s = emptyOutbox;
        resolveDrained(() => true);
    }
    owner = userId;
    let next = state.s;
    for (const item of parseOutbox(readScoped(STORAGE_KEY, userId))) {
        next = enqueue(next, { ...item, seq: ++counter });
        // Given up on before: that waits for the user's retry.
        if (item.error !== undefined)
            next = markFailed(next, item.id, item.error);
    }
    commit(next);
}

/** Apply a reducer result, save it and bump the reactivity tick. */
function commit(next: OutboxState): void {
    state.s = next;
    state.tick++;
    if (owner !== null) save(owner, next.items);
    resolveDrained(
        ({ roomId, threadRootId }) =>
            pendingFor(next, roomId, threadRootId).length === 0,
    );
}

/**
 * Enqueue a message for a room. Does NOT flush — flushing happens on the
 * reconnect/online triggers and on manual retry (see module header).
 */
export function queueMessage(
    roomId: string,
    content: Record<string, unknown>,
    /** Called with the event id once the message is really sent. */
    onSent?: (eventId: string) => void,
    opts?: {
        /** Hold it until this attachment send is done (releaseOutbox). */
        after?: string;
        /** Send it as the "hide edit history" setting asks. */
        hideHistory?: boolean;
    },
): void {
    takeOutbox();
    // Also the transaction id, so unique across restarts.
    const id = `zam${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    if (onSent) sentCallbacks.set(id, onSent);
    commit(enqueue(state.s, { id, roomId, content, seq: ++counter, ...opts }));
}

/** Reactive per-room read. Components pair this with `void outboxTick()`. */
export function getOutboxItems(roomId: string): OutboxItem[] {
    return itemsForRoom(state.s, roomId);
}

/** Whether any room has a message waiting. */
export function hasOutboxItems(): boolean {
    return state.s.items.length > 0;
}

/** Whether a text of this conversation waits or is being sent, held or not. */
export function hasOutboxWaiting(
    roomId: string,
    threadRootId: string | null,
): boolean {
    return waitingFor(state.s, roomId, threadRootId).length > 0;
}

/**
 * Resolves once no text of this conversation is on its way out, so that what
 * follows arrives after it. Held and failed texts do not count: those wait for
 * something else. Rejects with an AbortError when `signal` aborts.
 */
export function whenOutboxDrained(
    roomId: string,
    threadRootId: string | null,
    signal: AbortSignal,
): Promise<void> {
    return new Promise((resolve, reject) => {
        const onAbort = () => {
            drainWaiters.delete(waiter);
            reject(new DOMException("Send cancelled", "AbortError"));
        };
        const waiter: DrainWaiter = {
            roomId,
            threadRootId,
            resolve: () => {
                signal.removeEventListener("abort", onAbort);
                resolve();
            },
        };
        if (signal.aborted) onAbort();
        else if (pendingFor(state.s, roomId, threadRootId).length === 0)
            resolve();
        else {
            drainWaiters.add(waiter);
            signal.addEventListener("abort", onAbort, { once: true });
        }
    });
}

/** Reactivity counter — bumped on every outbox transition. */
export function outboxTick(): number {
    return state.tick;
}

/**
 * Flush a single room's queued items, one at a time, in FIFO order.
 * Single-flight: re-entrant calls for a room already flushing are ignored.
 */
async function flushRoom(roomId: string): Promise<void> {
    if (flushing.has(roomId)) return;
    flushing.add(roomId);
    const account = owner;
    try {
        for (;;) {
            // A message written before sync delivered the room waits here;
            // onRoomsMayBeReady flushes again when it arrives.
            if (!isRoomReadyToSend(roomId)) break;
            const item = nextSendable(state.s, roomId);
            if (!item) break;

            // markSending increments attempts; `item` is the pre-send snapshot.
            commit(markSending(state.s, item.id));
            try {
                const eventId = await sendOutboxMessage(
                    roomId,
                    { ...item.content },
                    item.hideHistory ?? false,
                    item.id,
                );
                if (owner !== account) {
                    // Another account signed in meanwhile: only the saved
                    // copy is left to update.
                    if (account !== null)
                        save(
                            account,
                            parseOutbox(
                                readScoped(STORAGE_KEY, account),
                            ).filter((saved) => saved.id !== item.id),
                        );
                    return;
                }
                commit(markSent(state.s, item.id));
                const onSent = sentCallbacks.get(item.id);
                sentCallbacks.delete(item.id);
                onSent?.(eventId);
            } catch (err) {
                if (owner !== account) return;
                const attempts = item.attempts + 1; // post-markSending value
                const cls = classifySendError(err);
                if (cls === "retriable" && attempts < OUTBOX_MAX_ATTEMPTS) {
                    // The room is likely still down — requeue this item and stop.
                    // The next reconnect/online/retry trigger resumes it.
                    commit(requeue(state.s, item.id));
                    break;
                }
                // Terminal, or retriable at/over the attempt cap → mark failed
                // and CONTINUE so a failed item never blocks later queued ones.
                commit(
                    markFailed(
                        state.s,
                        item.id,
                        matrixErrorMessage(err, t("outbox.failedToSend")),
                    ),
                );
            }
        }
    } finally {
        if (owner === account) flushing.delete(roomId);
    }
}

/** Flush every room that has items. Fire-and-forget per room (single-flight). */
export function flushOutbox(): void {
    for (const roomId of roomsWithItems(state.s)) {
        void flushRoom(roomId);
    }
}

/** Flush one room, for a text queued while nothing keeps it from going. */
export function flushRoomOutbox(roomId: string): void {
    void flushRoom(roomId);
}

/**
 * The attachment send `after` is done: send the texts that waited for it. With
 * `next` they go on waiting, for that send (a send was cancelled before its
 * turn came, and the one ahead of it still runs).
 */
export function releaseOutbox(after: string, next?: string): void {
    const rooms = new Set(
        state.s.items.filter((i) => i.after === after).map((i) => i.roomId),
    );
    if (rooms.size === 0) return;
    commit(release(state.s, after, next));
    if (next) return;
    for (const roomId of rooms) void flushRoom(roomId);
}

/** Let every held text go at the next flush: no attachment send is left. */
export function releaseAllHeld(): void {
    let next = state.s;
    for (const { after } of state.s.items)
        if (after) next = release(next, after);
    if (next !== state.s) commit(next);
}

/** Requeue one failed or held item, then flush its room. */
export function retryOutboxItem(roomId: string, id: string): void {
    commit(requeue(state.s, id));
    void flushRoom(roomId);
}

/** Requeue every failed item in a room, then flush it. */
export function retryRoomOutbox(roomId: string): void {
    let next = state.s;
    for (const item of itemsForRoom(next, roomId)) {
        if (item.status === "failed") next = requeue(next, item.id);
    }
    commit(next);
    void flushRoom(roomId);
}

/** Drop an item from the outbox without sending it. */
export function removeOutboxItem(_roomId: string, id: string): void {
    sentCallbacks.delete(id);
    commit(removeItem(state.s, id));
}

/**
 * Wire the flush triggers: a sync reconnect and the browser coming back online.
 * Returns a disposer that removes BOTH. Called once from the app shell (Task 6).
 * Also loads what an earlier page left unsent, and sends it if its room is ready.
 */
export function initOutbox(): () => void {
    takeOutbox();
    const unsubReconnect = onSyncReconnected(flushOutbox);
    window.addEventListener("online", flushOutbox);
    // Only when something is waiting (and not already failed/sending): this
    // fires on every sync response.
    const unsubReady = onRoomsMayBeReady(() => {
        if (hasOutboxItems()) flushOutbox();
    });
    flushOutbox();
    return () => {
        unsubReady();
        unsubReconnect();
        window.removeEventListener("online", flushOutbox);
    };
}

/**
 * Reset the store to empty, leaving what is saved. For test isolation: it also
 * stands in for a page reload there.
 */
export function resetOutbox(): void {
    state.s = emptyOutbox;
    state.tick = 0;
    counter = 0;
    owner = null;
    flushing.clear();
    sentCallbacks.clear();
    resolveDrained(() => true);
}
