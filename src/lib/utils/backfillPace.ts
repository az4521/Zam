/**
 * How far ahead of the reader to load history.
 *
 * Every page needs the token of the one before, so pages can't load side by
 * side: on a slow connection a fixed buffer runs out during a fast fling and
 * the reader waits at the spinner. This sizes the buffer and the pages from how
 * fast the timeline scrolls up and how long a page takes. At rest on a fast
 * connection it asks for the fixed minimum (utils/backfillSizing).
 */
import {
    BACKFILL_BUFFER_ROWS,
    BACKFILL_BUFFER_ROWS_SPACER,
    BACKFILL_ROWS_PER_PAGE,
    BACKFILL_ROWS_PER_PAGE_SPACER,
} from "./backfillSizing";

/** Assumed time of one page until pages have been measured. */
const DEFAULT_PAGE_MS = 300;
/** A faster page came from memory and says nothing about the connection. */
const LOCAL_PAGE_MS = 10;
const MAX_PAGE_MS = 5000;
const MAX_ROWS_PER_S = 300;
/** Moving down further than this in one event is the reader turning round. */
const DOWN_PX = 4;
/** The most rows one page asks for. */
const MAX_PAGE_ROWS = 100;
const MAX_BUFFER_ROWS = 300;
/** The most to keep ready at rest, and the most at all on a metered
 *  connection. */
const MAX_BUFFER_ROWS_SAVING = 150;

export interface BackfillTarget {
    /** Rows to keep loaded above the viewport. */
    buffer: number;
    /** Rows the next page should add. */
    page: number;
}

export interface BackfillConditions {
    /** Load nothing extra at rest: the connection is metered. */
    metered: boolean;
    rowsLoaded: number;
    /** The most rows the list can hold above the viewport, if it has a limit. */
    maxBuffer?: number;
}

const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

/** `spacer`: the timeline cancels shifts with its top spacer (WebKit), which
 *  needs the larger minimum. */
export function createBackfillPace({ spacer }: { spacer: boolean }) {
    const minBuffer = spacer
        ? BACKFILL_BUFFER_ROWS_SPACER
        : BACKFILL_BUFFER_ROWS;
    const minPage = spacer
        ? BACKFILL_ROWS_PER_PAGE_SPACER
        : BACKFILL_ROWS_PER_PAGE;
    // The fastest recent scroll up in rows per second. It fades over about a
    // second, so the pause between two flings doesn't end the loading ahead.
    let peak = 0;
    let peakAt = 0;
    let lastScrollAt = 0;
    let pageMs = DEFAULT_PAGE_MS;

    const speed = (now: number) =>
        peak * Math.exp(-Math.max(0, now - peakAt) / 1000);

    return {
        /** The timeline moved `upPx` towards older messages (negative: down). */
        scrolled(upPx: number, rowPx: number, now: number) {
            const dt = clamp(now - lastScrollAt, 16, 100);
            lastScrollAt = now;
            if (upPx < -DOWN_PX) peak = 0;
            if (upPx <= 0 || rowPx <= 0) return;
            const rowsPerS = Math.min(
                MAX_ROWS_PER_S,
                ((upPx / rowPx) * 1000) / dt,
            );
            if (rowsPerS >= speed(now)) {
                peak = rowsPerS;
                peakAt = now;
            }
        },

        /** A page of history arrived after `ms`. */
        pageTook(ms: number) {
            if (ms >= LOCAL_PAGE_MS)
                pageMs = pageMs * 0.6 + Math.min(ms, MAX_PAGE_MS) * 0.4;
        },

        target(
            now: number,
            { metered, rowsLoaded, maxBuffer = Infinity }: BackfillConditions,
        ): BackfillTarget {
            const pageS = pageMs / 1000;
            // What the reader passes while two pages load.
            const need = 2 * speed(now) * pageS;
            // A room that is just opening wants its first messages soonest.
            const page =
                rowsLoaded < BACKFILL_ROWS_PER_PAGE
                    ? minPage
                    : clamp(
                          Math.ceil(Math.max(need, metered ? 0 : 50 * pageS)),
                          minPage,
                          MAX_PAGE_ROWS,
                      );
            const standing = metered
                ? minBuffer
                : clamp(
                      Math.ceil(100 * pageS),
                      minBuffer,
                      MAX_BUFFER_ROWS_SAVING,
                  );
            const most = metered ? MAX_BUFFER_ROWS_SAVING : MAX_BUFFER_ROWS;
            const buffer = clamp(
                Math.ceil(need + page / 2),
                standing,
                Math.min(most, Math.max(minBuffer, maxBuffer)),
            );
            return { buffer, page };
        },

        /** The reader is somewhere else now. The measured page time stays. */
        stop() {
            peak = 0;
            lastScrollAt = 0;
        },
    };
}
