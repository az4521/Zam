// Where a room opens: at its newest message, at a read position that is
// loaded, or in a window that has to be fetched around the read position.
// getUnreadAnchor in matrix/client.ts mirrors these rules for the prefetch.

import {
    unreadDividerIndex,
    type TimelineDisplayEvent,
} from "$lib/utils/timelineDisplay";

export type OpenEvent = TimelineDisplayEvent;

export type RoomOpenPlan =
    | { kind: "newest"; readTs: number | null }
    | {
          kind: "loaded" | "window";
          readUpTo: string;
          readTs: number | null;
          fromFirst: boolean;
      };

/**
 * Row the "New Messages" divider sits above; -1 while the rows don't reach
 * back to the read position. `fromFirst`: `id` is the first unread message
 * ("Mark as unread"), not the last read one.
 */
export function dividerRow(
    events: OpenEvent[],
    id: string,
    ts: number | null,
    fromFirst: boolean,
): number {
    if (!fromFirst) return unreadDividerIndex(events, id, ts);
    const i = events.findIndex((e) => e.getId() === id);
    return i >= 0 ? i : unreadDividerIndex(events, null, ts);
}

export function planRoomOpen(input: {
    /** The rows the room would show now. */
    shown: OpenEvent[];
    /** The live timeline, hidden events included. */
    live: OpenEvent[];
    me: string | null;
    /** The event we have read up to, when it is known. */
    marker: string | null;
    /** Our newest receipt, also when its event isn't loaded. */
    receipt: { eventId: string; ts: number } | null;
    marked: { from?: { eventId: string; ts: number } | null } | null;
}): RoomOpenPlan {
    const { shown, live, me, marker, receipt, marked } = input;
    const last = shown[shown.length - 1];
    const lastId = last?.getId();

    const at = (
        readUpTo: string,
        readTs: number | null,
        fromFirst: boolean,
    ): RoomOpenPlan => ({
        kind:
            dividerRow(shown, readUpTo, readTs, fromFirst) < 0
                ? "window"
                : "loaded",
        readUpTo,
        readTs,
        fromFirst,
    });

    // "Mark as unread" wins over the receipt (which can't move back): from
    // the chosen message, or the newest one when the room was marked without
    // a position (room menu, another client).
    const from =
        marked?.from ??
        (marked && lastId ? { eventId: lastId, ts: last.getTs() } : null);
    if (from) return at(from.eventId, from.ts - 1, true);

    // Unread when our receipt is behind the newest event. Under sliding sync
    // the receipt's event is usually not loaded yet (rooms open with only
    // their newest event), so there is no marker and the receipt's own time
    // has to tell.
    const readTs = receipt && receipt.ts > 0 ? receipt.ts : null;
    let readUpTo: string | null = null;
    if (marker) {
        // Unread only when a shown message from someone else follows the
        // receipt. It often sits on a hidden event (a join, a reaction, an
        // edit) newer than the last shown message; a plain "not the last
        // shown message" check called such a fully read room unread and
        // opened it at the receipt.
        const i = live.findIndex((e) => e.getId() === marker);
        if (i < 0) {
            if (marker !== lastId) readUpTo = marker;
        } else {
            const rows = new Set(shown);
            if (
                live
                    .slice(i + 1)
                    .some((e) => rows.has(e) && e.getSender() !== me)
            )
                readUpTo = marker;
        }
    } else if (
        receipt &&
        readTs !== null &&
        last &&
        lastId !== receipt.eventId &&
        last.getSender() !== me &&
        last.getTs() > readTs
    ) {
        readUpTo = receipt.eventId;
    }
    return readUpTo ? at(readUpTo, readTs, false) : { kind: "newest", readTs };
}
