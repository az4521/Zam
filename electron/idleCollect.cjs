// When to ask the page for a garbage collection while the window is in sight
// but nobody is using it (a second monitor, a tiled window). Chromium only
// collects when the page allocates enough, so an idle page sits on what its
// last busy spell left: measured 75 MB of a 460 MB renderer. A collection
// blocks the page for about 90 ms, so it never runs while someone types,
// watches a video or is in a call, and only once enough has piled up.
// Out of sight, trimRendererIfIdle (main.cjs) does this.

// Untouched for this long: the window without focus, or the whole computer.
const IDLE_MS = 60_000;
// Heap growth since the last collection that makes the next one worth it.
const MIN_GROWTH_BYTES = 40 * 1024 * 1024;

/** Whether the visible window has been left alone long enough. */
function idleInSight(state) {
    if (state.outOfSight || state.callActive || state.videoPlaying) {
        return false;
    }
    if (state.systemIdleMs >= IDLE_MS) return true;
    return state.unfocusedMs !== null && state.unfocusedMs >= IDLE_MS;
}

/** V8's and Blink's heaps, from the DevTools Runtime.getHeapUsage result. */
function heapBytes(usage) {
    return (usage?.usedSize ?? 0) + (usage?.embedderHeapUsedSize ?? 0);
}

/** `floor` is heapBytes after the last collection, null before the first. */
function worthCollecting(bytes, floor) {
    return floor === null || bytes - floor >= MIN_GROWTH_BYTES;
}

module.exports = {
    IDLE_MS,
    MIN_GROWTH_BYTES,
    idleInSight,
    heapBytes,
    worthCollecting,
};
