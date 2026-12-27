// Pure display logic for the message timeline, written against events in
// chronological order (oldest first) — the natural DOM order of the list.

/** Structural subset of MatrixEvent the timeline display logic needs. */
export interface TimelineDisplayEvent {
    getId(): string | undefined;
    getSender(): string | undefined;
    getTs(): number;
    /** Optional: lets a membership line break a message group. */
    getType?(): string;
}

const GROUP_WINDOW_MS = 5 * 60 * 1000;
/**
 * Whether the message at `index` starts a new visual group (avatar + name +
 * timestamp header). Consecutive messages from the same sender within five
 * minutes are grouped under one header.
 */
export function shouldShowHeader(
    events: TimelineDisplayEvent[],
    index: number,
): boolean {
    if (index === 0) return true;
    const prev = events[index - 1];
    const curr = events[index];
    // A membership line sits between the two, so the next message starts a
    // fresh header even when the same person sent both.
    if (prev.getType?.() === "m.room.member") return true;
    if (prev.getSender() !== curr.getSender()) return true;
    return curr.getTs() - prev.getTs() > GROUP_WINDOW_MS;
}

/** Messages in a row from blocked or ignored people, shown as one block. */
export interface HiddenRun<R> {
    /** Index of the first message, which carries the block's header. */
    start: number;
    ids: string[];
    reason: R;
    /** The user chose to show the block. */
    open: boolean;
}

/**
 * The hidden block each row belongs to, or null, by index. A block ends where
 * the reason changes and where something is drawn between two rows (`breakAt`).
 * One shown message opens its whole block, so a message that joins the block
 * later is shown too.
 */
export function hiddenRuns<E extends TimelineDisplayEvent, R>(
    events: E[],
    reasonOf: (event: E) => R | null,
    isShown: (eventId: string) => boolean,
    breakAt: (index: number) => boolean = () => false,
): (HiddenRun<R> | null)[] {
    let run: HiddenRun<R> | null = null;
    return events.map((event, i) => {
        const reason = reasonOf(event);
        if (reason === null) return (run = null);
        if (!run || run.reason !== reason || breakAt(i))
            run = { start: i, ids: [], reason, open: false };
        const id = event.getId() ?? "";
        run.ids.push(id);
        if (isShown(id)) run.open = true;
        return run;
    });
}

/**
 * The timestamp a date separator should be rendered for ABOVE the message at
 * `index`, or null when the message continues the previous message's day. The
 * caller formats it (see timeFormat.daySeparator) — this keeps only the "is
 * this a new day" decision, so timestamp-format settings don't reach here.
 */
export function dateSeparatorLabel(
    events: TimelineDisplayEvent[],
    index: number,
): number | null {
    const curr = events[index];
    if (index > 0) {
        const prev = events[index - 1];
        const sameDay =
            new Date(prev.getTs()).toDateString() ===
            new Date(curr.getTs()).toDateString();
        if (sameDay) return null;
    }
    return curr.getTs();
}

/**
 * Whether the "New Messages" divider belongs directly above the message at
 * `index` — i.e. the previous message is the one the user has read up to.
 */
export function unreadDividerBefore(
    events: TimelineDisplayEvent[],
    index: number,
    readUpToEventId: string | null,
): boolean {
    if (!readUpToEventId || index === 0) return false;
    return events[index - 1].getId() === readUpToEventId;
}

/**
 * How many rows count as messages for the unread bar: membership lines are
 * shown but were never counted, so they stay out of the total.
 */
export function countMessageRows(events: TimelineDisplayEvent[]): number {
    let n = 0;
    for (const e of events) if (e.getType?.() !== "m.room.member") n++;
    return n;
}

/**
 * Index of the first unread row (where the "New Messages" divider goes), or
 * -1 when the loaded rows don't reach back to the read position.
 *
 * The read receipt's event is often not a loaded row: sliding sync opens a
 * room with only its newest event, and a receipt can sit on a hidden event
 * (a reaction). Then the receipt's timestamp places the divider, but only
 * once the rows reach back past it; until then every loaded row may be unread
 * and the divider's spot is still unknown.
 */
export function unreadDividerIndex(
    events: TimelineDisplayEvent[],
    readUpToId: string | null,
    readTs: number | null,
): number {
    if (readUpToId) {
        const i = events.findIndex((e) => e.getId() === readUpToId);
        if (i >= 0) return i + 1 < events.length ? i + 1 : -1;
    }
    if (readTs === null || !events.length || events[0].getTs() > readTs)
        return -1;
    return events.findIndex((e) => e.getTs() > readTs);
}

/**
 * The `{#each}` key for a timeline row: the transaction id when the event has
 * one, else the event id. Our own message starts as a local echo with a
 * `~room:txn` id that the SDK swaps for the real `$id` on the SAME event object
 * once the server accepts it. Keyed by event id, that swap destroyed and
 * rebuilt the row, so its image or link-preview card collapsed to nothing and
 * grew back, and the chat jumped up and back right after sending (issue #38).
 */
export function timelineKey(event: {
    getId(): string | undefined;
    getTxnId(): string | undefined;
}): string | undefined {
    return event.getTxnId() ?? event.getId();
}

/**
 * Whether a scroll position counts as "at the bottom" of a normal
 * top-to-bottom scroll container, within `slack` pixels.
 */
export function isNearBottom(
    scrollTop: number,
    clientHeight: number,
    scrollHeight: number,
    slack = 100,
): boolean {
    return scrollHeight - scrollTop - clientHeight < slack;
}
