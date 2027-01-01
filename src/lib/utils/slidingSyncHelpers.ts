// Pure decisions behind the sliding-sync wiring in matrix/client.ts, split out
// so they can be tested without a homeserver.

/**
 * The next range end for a growing list, or null once the window already
 * covers all `total` rooms. `end` is the inclusive index the list currently
 * requests up to.
 */
export function nextWindowEnd(
    end: number | undefined,
    total: number,
    step: number,
): number | null {
    if (end === undefined || total <= 0) return null;
    if (end + 1 >= total) return null;
    return Math.min(end + step, total - 1);
}

/**
 * Whether a failed sliding-sync probe means the homeserver lacks the endpoint
 * (so we should fall back to classic /sync). Transient failures (network
 * errors, 5xx, rate limits, auth) return false: those are not evidence the
 * server can't do it, and silently downgrading on a blip would be worse.
 */
export function isSlidingSyncUnsupportedError(err: unknown): boolean {
    const e = err as { httpStatus?: number; errcode?: string } | null;
    if (!e || typeof e !== "object") return false;
    if (e.errcode === "M_UNRECOGNIZED") return true;
    return e.httpStatus === 404 || e.httpStatus === 405 || e.httpStatus === 501;
}

/**
 * Whether a sliding-sync room update skipped over events we never received,
 * so the room's live timeline must be reset before the update is applied.
 *
 * matrix-js-sdk's sliding-sync layer never does this itself (its reset code
 * is a commented-out TODO): a `limited` update with no overlap is appended
 * straight onto the old timeline with no gap marker, and when a later update
 * DOES overlap, every unknown event before the known one is treated as
 * scrollback and inserted at the START of the timeline. With a room-list
 * timeline_limit of 1 that happens whenever two messages land in a room you
 * aren't viewing, so opening it (say, from a notification) showed the newest
 * message but put the ones in between above all the older history. Classic
 * /sync resets the live timeline on a gap; this restores that behaviour.
 *
 * A gap is a `limited` update, into a room whose live timeline already has
 * events, where none of the update's events is known ANYWHERE in the room.
 * Known means any timeline, not just the live one: a notification tap opens
 * the notified message in a separate context timeline before sync catches
 * up, and thread replies live in thread timelines. Treating those as unknown
 * reset the room under an open context view, which discarded the timeline
 * on screen. Any overlap means the update joins on and the SDK's own
 * dedupe/scrollback split places it correctly.
 */
export function isSlidingTimelineGap(
    update: { limited?: boolean; timelineEventIds: string[] },
    room: { liveIsEmpty: boolean; isKnown: (eventId: string) => boolean },
): boolean {
    if (!update.limited) return false;
    if (update.timelineEventIds.length === 0 || room.liveIsEmpty) return false;
    return !update.timelineEventIds.some((id) => room.isKnown(id));
}

/**
 * Whether an update carries history the SDK would mistake for new messages.
 *
 * The SDK only splits scrollback from new events on a `limited`, `initial` or
 * `expanded_timeline` update; anything else is appended to the live timeline
 * as it comes. Raising
 * a room's timeline_limit (opening a room goes from the list's 1 to the
 * subscription's 30) makes Synapse resend a page of history with `initial`
 * false and `limited` set only if the room has MORE history than that page. So
 * in a small room the older messages landed BELOW the newest one. Synapse also
 * flags these `unstable_expanded_timeline`, which the SDK reads since 45, but
 * a server that leaves the flag off still needs this.
 *
 * The tell is an unknown event before a known one: a true update can't be
 * older than something we already hold. Known means the LIVE timeline, the
 * same set the SDK's own split checks.
 */
export function hasUnflaggedScrollback(
    update: {
        limited?: boolean;
        initial?: boolean;
        timelineEventIds: string[];
    },
    isInLiveTimeline: (eventId: string) => boolean,
): boolean {
    if (update.limited || update.initial) return false;
    let sawUnknown = false;
    for (const id of update.timelineEventIds) {
        if (!isInLiveTimeline(id)) sawUnknown = true;
        else if (sawUnknown) return true;
    }
    return false;
}

/**
 * Whether an update skipped messages but delivered none, into a room that
 * already holds some.
 *
 * Synapse picks the newest events up to timeline_limit first and only then
 * removes those the user may not see (soft-failed ones, ignored senders). A
 * list room asks for one event, so when that one is removed the update says
 * `limited` with no timeline at all. Nothing can be placed yet, but the gap is
 * real: the next update that brings events starts after it and is usually not
 * `limited`, so the caller has to remember the gap until then. The caller must
 * also drop `limited`, or the SDK takes the update's prev_batch (the present)
 * as the back token of the old timeline, and scrolling back would put the
 * skipped messages above the old ones.
 */
export function isEmptyTimelineGap(
    update: { limited?: boolean; timelineEventIds: string[] },
    liveIsEmpty: boolean,
): boolean {
    return (
        !!update.limited && update.timelineEventIds.length === 0 && !liveIsEmpty
    );
}

/**
 * Whether an update shows that our live timeline is missing messages in the
 * middle, left by an earlier gap nobody flagged (isSlidingTimelineGap needs
 * `limited`). The room must then be reset before the update is applied.
 *
 * Say a room holds old messages, others post in it, and a message of our own
 * (a forward, sent without opening the room) arrives in an update that doesn't
 * say it skipped theirs: we hold [old, own]. Opening the room brings the page
 * [new, own]. The SDK takes everything before a known event for scrollback and
 * puts it at the START of the timeline: [new, old, own].
 *
 * An update is one unbroken stretch of the room. So when an unknown message
 * comes right before the first event we hold, that event must be our oldest.
 * If we hold others before it, and the update has none of them, the unknown
 * message belongs in between. Relations don't count as unknown messages: the
 * SDK keeps some of them out of every timeline, so they never become known.
 */
export function hasTimelineHole(
    update: { id: string; isRelation: boolean }[],
    liveIds: string[],
    isKnown: (eventId: string) => boolean,
): boolean {
    const live = new Set(liveIds);
    const overlap = update.findIndex((e) => live.has(e.id));
    if (overlap <= 0) return false;
    if (!update.slice(0, overlap).some((e) => !e.isRelation && !isKnown(e.id)))
        return false;
    const heldBefore = liveIds.slice(0, liveIds.indexOf(update[overlap].id));
    if (heldBefore.length === 0) return false;
    const updateIds = new Set(update.map((e) => e.id));
    return !heldBefore.some((id) => updateIds.has(id));
}

/** Long-poll timeout both sync loops use (classic pollTimeout default and
 *  SLIDING_TIMEOUT_MS): a healthy loop answers at least this often. */
export const SYNC_POLL_MS = 30_000;

/**
 * Whether to abort the in-flight sync request and restart it now.
 *
 * After a network blip or an OS suspend (app backgrounded, notification tap
 * back in) the long-poll can sit on a dead connection without erroring, and
 * matrix-js-sdk only gives up on it after poll + 80s (110s), so new messages
 * just don't arrive for up to two minutes. The SDK's own `online` handler
 * only helps once a request has already FAILED. So restart when:
 *   - the browser says we're back online,
 *   - the app becomes visible after being hidden for at least a second
 *     (timers and sockets may have been frozen; a quick app switch or a
 *     Wi-Fi/cellular handover can leave the long-poll on a dead socket), or
 *     the last response is overdue. The one-second floor only keeps pure
 *     focus flicker from aborting a healthy poll, or
 *   - no sync response has landed for well over a poll interval (watchdog,
 *     for blips that fire no event at all).
 */
export function shouldKickSync(
    trigger: "online" | "visible" | "watchdog",
    sinceLastSyncMs: number,
    hiddenForMs = 0,
    overdueAfterMs = SYNC_POLL_MS + 15_000,
): boolean {
    const overdue = sinceLastSyncMs > overdueAfterMs;
    switch (trigger) {
        case "online":
            return true;
        case "visible":
            return hiddenForMs >= 1_000 || overdue;
        case "watchdog":
            return overdue;
    }
}

/**
 * How long without a sync response before the watchdog restarts the request.
 *
 * A fixed threshold never let a slow connection finish: a catch-up response
 * still downloading after 45s was aborted and re-requested, forever. Each
 * watchdog restart that brings no response doubles the wait (`strikes`, reset
 * by any response), capped at 5 minutes, and it never undercuts the time the
 * in-flight request is itself allowed (`requestTimeoutMs`).
 */
export function watchdogOverdueMs(
    strikes: number,
    requestTimeoutMs = 0,
): number {
    const base = SYNC_POLL_MS + 15_000;
    const backedOff = Math.min(base * 2 ** strikes, 5 * 60_000);
    return Math.max(backedOff, requestTimeoutMs + 15_000);
}

/**
 * Rooms a sliding-sync response sent timeline events for that still have an
 * empty live timeline once the SDK has processed it. A list room gets a
 * single event, and when that is a relation (reaction, edit) to an event the
 * client doesn't have, the SDK keeps it out of every timeline (with thread
 * support on it can't tell which thread it belongs to), so the room is left
 * with no events at all. Classic /sync never hits this: its batches carry the
 * related event too.
 */
export function roomsWithDroppedTimeline(
    rooms: Record<string, { timeline?: unknown[] }> | undefined,
    liveTimelineIsEmpty: (roomId: string) => boolean,
): string[] {
    return Object.entries(rooms ?? {})
        .filter(
            ([roomId, data]) =>
                (data.timeline?.length ?? 0) > 0 && liveTimelineIsEmpty(roomId),
        )
        .map(([roomId]) => roomId);
}

/**
 * Whether a sliding-sync gap may have skipped a message the user should have
 * been alerted to. A list room gets only its newest event per update, so
 * messages in between never arrive live and never reach the notification
 * path. Worth fetching them back when the server's counts say one mattered:
 * the mention count rose, or, in an encrypted room (where the server can't see
 * mentions, so only the total moves), more notifying messages arrived than the
 * update delivered.
 *
 * Synapse reports zero for every count, so its counts say nothing. From a
 * server that has not counted anything yet, every gap is looked into, except
 * in muted rooms.
 */
export function shouldRecoverSkippedEvents(input: {
    encrypted: boolean;
    /** Counts before the update. */
    prevHighlight: number;
    prevTotal: number;
    /** Counts the update reports; absent when unchanged. */
    highlight: number | undefined;
    total: number | undefined;
    /** Timeline events the update delivered. */
    delivered: number;
    /** The server has reported a count above zero, for any room. */
    countsSeen: boolean;
    /** The room is muted here, mentions included. */
    muted: boolean;
}): boolean {
    const { encrypted, prevHighlight, prevTotal, highlight, total, delivered } =
        input;
    if (!input.countsSeen) return !input.muted;
    if (highlight !== undefined && highlight > prevHighlight) return true;
    return encrypted && total !== undefined && total - prevTotal > delivered;
}
