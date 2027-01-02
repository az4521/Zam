/**
 * Scrollback sizing: aim for visible messages, not raw events.
 *
 * The server pages history in events, and in rooms full of joins, leaves or
 * reactions most of them render nothing; a fixed 15-event page could show one
 * message. Instead the timeline keeps a buffer of visible messages above the
 * viewport, and each request is sized from how many events have recently
 * turned out visible, so every page shows about the same amount.
 *
 * Towards older messages the buffer and page sizes here are minimums:
 * utils/backfillPace raises them while the user scrolls fast or pages are slow.
 */

/** Visible messages to keep loaded above the viewport while scrolling up. */
export const BACKFILL_BUFFER_ROWS = 30;
/** The same where the timeline cancels shifts with its top spacer (WebKit).
 *  Loaded rows above the view are what the spacer has to give: once a flick
 *  has used them up, holding the view takes a scroll write, and that stops the
 *  flick on iOS. */
export const BACKFILL_BUFFER_ROWS_SPACER = 90;
/** Visible messages one page aims to add: each lands in one frame, and ~28
 *  rows measured as a ~50ms frame, so pages stay below that unless the user
 *  would otherwise run out of messages. */
export const BACKFILL_ROWS_PER_PAGE = 15;
/** The same for the larger spacer buffer, which 15 at a time doesn't refill
 *  between two flicks. Rows outside the window aren't mounted, so a page this
 *  size doesn't cost a frame either. */
export const BACKFILL_ROWS_PER_PAGE_SPACER = 40;
export const BACKFILL_MIN_EVENTS = 15;
export const BACKFILL_MAX_EVENTS = 300;
/** Escalating page sizes when consecutive pages yield zero visible messages. */
export const EMPTY_STREAK_LIMITS = [15, 60, 150, 300] as const;
/** Try jumping over an invisible dead zone via the local index after this many empty pages. */
export const INDEX_JUMP_MIN_EMPTY_STREAK = 2;
/** Starting guess for a room: an ordinary chat shows nearly every event. */
export const INITIAL_VISIBLE_RATIO = 1;
// Below this a page is effectively empty; keeps the division finite.
const MIN_RATIO = 0.01;

/** Events to request for the next page. */
export function nextBackfillLimit(
    _rowsNeeded: number,
    visibleRatio: number,
    emptyStreak = 0,
    rowsPerPage = BACKFILL_ROWS_PER_PAGE,
): number {
    const ratioLimit = Math.ceil(
        rowsPerPage / Math.max(visibleRatio, MIN_RATIO),
    );
    const streakFloor =
        emptyStreak > 0
            ? EMPTY_STREAK_LIMITS[
                  Math.min(emptyStreak, EMPTY_STREAK_LIMITS.length - 1)
              ]
            : BACKFILL_MIN_EVENTS;
    return Math.min(
        BACKFILL_MAX_EVENTS,
        Math.max(BACKFILL_MIN_EVENTS, ratioLimit, streakFloor),
    );
}

/** Whether backfill should attempt jumping over an invisible stretch via the local search index. */
export function shouldTryIndexJump(
    emptyStreak: number,
    showAllEvents: boolean,
): boolean {
    return !showAllEvents && emptyStreak >= INDEX_JUMP_MIN_EMPTY_STREAK;
}

/** Blend the last page's share of visible events into the running estimate
 *  (half and half: reacts within a page or two, ignores a one-off). */
export function updateVisibleRatio(
    previous: number,
    rowsGained: number,
    eventsRequested: number,
): number {
    if (eventsRequested <= 0) return previous;
    const page = Math.min(1, Math.max(0, rowsGained) / eventsRequested);
    return previous * 0.5 + page * 0.5;
}

/**
 * How many of `rows` (top-to-bottom, in document order) end above `top`:
 * a binary search, so a long timeline costs a handful of layout reads
 * rather than one per row.
 */
export function countRowsAbove(
    rows: ArrayLike<{ getBoundingClientRect(): { bottom: number } }>,
    top: number,
): number {
    let lo = 0;
    let hi = rows.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (rows[mid].getBoundingClientRect().bottom <= top) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

/**
 * How many of `rows` (top-to-bottom, in document order) start at or below `bottom`:
 * symmetric mirror of `countRowsAbove` for forward-pagination lookahead.
 */
export function countRowsBelow(
    rows: ArrayLike<{ getBoundingClientRect(): { top: number } }>,
    bottom: number,
): number {
    let lo = 0;
    let hi = rows.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (rows[mid].getBoundingClientRect().top < bottom) lo = mid + 1;
        else hi = mid;
    }
    return rows.length - lo;
}
