// Per-room FIFO send queue for offline messages. Holds messages in the app layer
// (queued/sending/failed states) so they never reach the SDK while disconnected,
// which is what keeps a failed send from blocking the room's SDK send queue. Pure
// state machine — no SDK, no Svelte, no stores — so the correctness of FIFO order,
// single-flight per room, and deduplication can be unit-tested in isolation.

export type OutboxStatus = "queued" | "sending" | "failed";

export interface OutboxItem {
    readonly id: string;
    readonly roomId: string;
    readonly content: Readonly<Record<string, unknown>>;
    readonly status: OutboxStatus;
    readonly attempts: number;
    readonly error?: string;
    readonly seq: number;
    /** Held until this attachment send is done (stores/attachmentSends). Not
     *  saved: after a reload there is no send left to wait for. */
    readonly after?: string;
    /** Send it as the "hide edit history" setting asks. Not saved. */
    readonly hideHistory?: boolean;
}

export interface OutboxState {
    readonly items: readonly OutboxItem[];
}

// Frozen shared empty state so "no items" reads as a stable reference and a
// caller can't mutate it. Frozen in separate statements because freezing inline
// in the type assertion is a type error.
const frozenItems: readonly OutboxItem[] = Object.freeze([]);
export const emptyOutbox: OutboxState = Object.freeze({
    items: frozenItems,
});

/**
 * Enqueue a new message. If an item with the same `id` already exists, return
 * state unchanged (dedupe — retry must never create a duplicate).
 */
export function enqueue(
    state: OutboxState,
    item: {
        id: string;
        roomId: string;
        content: Record<string, unknown>;
        seq: number;
        after?: string;
        hideHistory?: boolean;
    },
): OutboxState {
    // Dedupe: if id already exists, no-op
    if (state.items.some((i) => i.id === item.id)) {
        return state;
    }

    const newItem: OutboxItem = {
        id: item.id,
        roomId: item.roomId,
        content: item.content,
        status: "queued",
        attempts: 0,
        seq: item.seq,
        after: item.after,
        hideHistory: item.hideHistory,
    };

    return {
        items: [...state.items, newItem],
    };
}

/**
 * Mark an item as sending and increment its attempts counter. No-op if the id
 * is absent or already sending.
 */
export function markSending(state: OutboxState, id: string): OutboxState {
    const index = state.items.findIndex((i) => i.id === id);
    if (index === -1) return state;

    const item = state.items[index];
    // No-op if already sending
    if (item.status === "sending") return state;

    const newItem: OutboxItem = {
        ...item,
        status: "sending",
        attempts: item.attempts + 1,
    };

    return {
        items: [
            ...state.items.slice(0, index),
            newItem,
            ...state.items.slice(index + 1),
        ],
    };
}

/**
 * Mark an item as sent (delivered) by removing it from the outbox.
 */
export function markSent(state: OutboxState, id: string): OutboxState {
    return {
        items: state.items.filter((i) => i.id !== id),
    };
}

/**
 * Mark an item as failed, recording the error. Leaves attempts as-is.
 */
export function markFailed(
    state: OutboxState,
    id: string,
    error: string,
): OutboxState {
    const index = state.items.findIndex((i) => i.id === id);
    if (index === -1) return state;

    const item = state.items[index];
    const newItem: OutboxItem = {
        ...item,
        status: "failed",
        error,
    };

    return {
        items: [
            ...state.items.slice(0, index),
            newItem,
            ...state.items.slice(index + 1),
        ],
    };
}

/**
 * Move a failed or sending item back to queued state and clear its error. A
 * held item stops waiting: this is how the user sends it now.
 * No-op if the id is absent.
 */
export function requeue(state: OutboxState, id: string): OutboxState {
    const index = state.items.findIndex((i) => i.id === id);
    if (index === -1) return state;

    const item = state.items[index];
    const newItem: OutboxItem = {
        ...item,
        status: "queued",
        error: undefined,
        after: undefined,
    };

    return {
        items: [
            ...state.items.slice(0, index),
            newItem,
            ...state.items.slice(index + 1),
        ],
    };
}

/**
 * The attachment send `after` is done: the items that waited for it may go, or
 * wait for `next` when that is given.
 */
export function release(
    state: OutboxState,
    after: string,
    next?: string,
): OutboxState {
    if (!state.items.some((i) => i.after === after)) return state;
    return {
        items: state.items.map((i) =>
            i.after === after ? { ...i, after: next } : i,
        ),
    };
}

/**
 * Remove an item from the outbox.
 */
export function removeItem(state: OutboxState, id: string): OutboxState {
    return {
        items: state.items.filter((i) => i.id !== id),
    };
}

/**
 * Get all items for a given room, in insertion (FIFO) order.
 */
export function itemsForRoom(state: OutboxState, roomId: string): OutboxItem[] {
    return state.items.filter((i) => i.roomId === roomId);
}

/**
 * Check if a room has any item in "sending" status.
 */
export function hasSending(state: OutboxState, roomId: string): boolean {
    return state.items.some(
        (i) => i.roomId === roomId && i.status === "sending",
    );
}

/**
 * Get the next sendable item for a room. Returns null if:
 * - The room has a "sending" item (single-flight ordering guarantee)
 * - No "queued" items exist for the room that are free to go
 *
 * A "failed" or held item earlier in FIFO order does NOT block a later
 * "queued" one.
 */
export function nextSendable(
    state: OutboxState,
    roomId: string,
): OutboxItem | null {
    // Single-flight: if something is sending, block all sends for this room
    if (hasSending(state, roomId)) {
        return null;
    }

    // Return the earliest queued item (FIFO)
    return (
        state.items.find(
            (i) => i.roomId === roomId && i.status === "queued" && !i.after,
        ) ?? null
    );
}

/** The root of the thread this content goes to, or null for the main timeline. */
export function outboxThreadRoot(
    content: Readonly<Record<string, unknown>>,
): string | null {
    const relation = content["m.relates_to"];
    if (typeof relation !== "object" || relation === null) return null;
    if (!("rel_type" in relation) || relation.rel_type !== "m.thread")
        return null;
    return "event_id" in relation && typeof relation.event_id === "string"
        ? relation.event_id
        : null;
}

/** A conversation's items that are queued or sending, held ones included. */
export function waitingFor(
    state: OutboxState,
    roomId: string,
    threadRootId: string | null,
): OutboxItem[] {
    return state.items.filter(
        (i) =>
            i.roomId === roomId &&
            i.status !== "failed" &&
            outboxThreadRoot(i.content) === threadRootId,
    );
}

/** The same without the held ones: what goes out as soon as it can. */
export function pendingFor(
    state: OutboxState,
    roomId: string,
    threadRootId: string | null,
): OutboxItem[] {
    return waitingFor(state, roomId, threadRootId).filter((i) => !i.after);
}

/**
 * Get a list of all room IDs that have at least one item in the outbox.
 */
export function roomsWithItems(state: OutboxState): string[] {
    const roomIds = new Set<string>();
    for (const item of state.items) {
        roomIds.add(item.roomId);
    }
    return Array.from(roomIds);
}

/** What is saved of an item. `error` marks one that was given up on. */
export type SavedOutboxItem = Pick<
    OutboxItem,
    "id" | "roomId" | "content" | "error"
>;

export function serializeOutbox(items: readonly SavedOutboxItem[]): string {
    return JSON.stringify(
        items.map(({ id, roomId, content, error }) => ({
            id,
            roomId,
            content,
            error,
        })),
    );
}

/** Saved items in order, without any that are malformed. */
export function parseOutbox(raw: string | null): SavedOutboxItem[] {
    let saved: unknown;
    try {
        saved = JSON.parse(raw ?? "[]");
    } catch {
        return [];
    }
    if (!Array.isArray(saved)) return [];
    return saved.filter(
        (item) =>
            typeof item?.id === "string" &&
            typeof item.roomId === "string" &&
            typeof item.content === "object" &&
            item.content !== null &&
            (item.error === undefined || typeof item.error === "string"),
    );
}
