/**
 * How far before its end a scrolling list loads more. All distances are shares
 * of the scroller's height. A metered connection loads less ahead.
 */
const AHEAD = 1.5;
const AHEAD_METERED = 0.5;
/** A very small scroller still loads this many pixels before its end. */
const MIN_AHEAD_PX = 200;

/** The `rootMargin` for an observer whose root is the scroller. */
export function aheadMargin(metered: boolean): string {
    return `${(metered ? AHEAD_METERED : AHEAD) * 100}% 0px`;
}

/** Whether the view is close enough to the end to load the next page. */
export function nearEnd(
    scroller: Pick<Element, "scrollTop" | "clientHeight" | "scrollHeight">,
    metered: boolean,
): boolean {
    const { scrollTop, clientHeight, scrollHeight } = scroller;
    const ahead = clientHeight * (metered ? AHEAD_METERED : AHEAD);
    return (
        scrollHeight - scrollTop - clientHeight <= Math.max(MIN_AHEAD_PX, ahead)
    );
}

/**
 * Whether a list may load its next part on its own. After a load the end is
 * often still close, so without a limit the list would load to its very end:
 * one load per scroll, and none after a load that added nothing to the list.
 */
export function mayAutoLoad(state: {
    hasMore: boolean;
    loading: boolean;
    failed: boolean;
    /** Items the last load added; null before the first one. */
    lastGain: number | null;
    /** Loads that started on their own since the user last scrolled. */
    autoSinceScroll: number;
}): boolean {
    return (
        state.hasMore &&
        !state.loading &&
        !state.failed &&
        state.lastGain !== 0 &&
        state.autoSinceScroll < 1
    );
}
