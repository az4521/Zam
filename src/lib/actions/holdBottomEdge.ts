/**
 * Svelte action for a chat's scroller: when it gets shorter or taller (the message
 * box grows while typing, the on-screen keyboard opens), what is at its bottom edge
 * stays there. The browser keeps the top edge in place instead, so the newest
 * lines in view end up behind the message box.
 *
 * `isPaused`: something else is moving the view, such as a jump to a message.
 */
export function holdBottomEdge(node: HTMLElement, isPaused?: () => boolean) {
    if (typeof ResizeObserver === "undefined") return;

    let height = node.clientHeight;
    let width = node.clientWidth;
    let scrollTop = node.scrollTop;

    function onResize() {
        const shorterBy = height - node.clientHeight;
        // Text wraps differently at another width, and a hidden scroller has no
        // height: neither says where the bottom edge was.
        const isComparable =
            height > 0 && node.clientHeight > 0 && width === node.clientWidth;
        if (shorterBy !== 0 && isComparable && !isPaused?.()) {
            const gap = node.scrollHeight - node.scrollTop - node.clientHeight;
            // Getting taller near the end, the browser has already moved the
            // position up to fit, so go by where it was before.
            const from = shorterBy < 0 && gap < 1 ? scrollTop : node.scrollTop;
            const to = Math.max(0, from + shorterBy);
            if (Math.abs(node.scrollTop - to) >= 1) node.scrollTop = to;
        }
        height = node.clientHeight;
        width = node.clientWidth;
        scrollTop = node.scrollTop;
    }

    function onScroll() {
        // With a new height this is the browser's own move, ahead of onResize.
        if (node.clientHeight === height) scrollTop = node.scrollTop;
    }
    node.addEventListener("scroll", onScroll, { passive: true });
    // Runs after layout and before paint, so the wrong position never shows.
    const observer = new ResizeObserver(onResize);
    observer.observe(node);

    return {
        destroy() {
            node.removeEventListener("scroll", onScroll);
            observer.disconnect();
        },
    };
}
