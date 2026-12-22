const EDGE = 4;
const GAP = 4;

/**
 * Where a menu of `menuWidth` goes under `anchor`: its end edge lined up with
 * the anchor's, kept inside the viewport, and never taller than the space left.
 */
export function belowAnchorPosition(
    anchor: { left: number; right: number; bottom: number },
    menuWidth: number,
    viewport: { width: number; height: number },
    rtl: boolean,
): { left: number; top: number; maxHeight: number } {
    const wanted = rtl ? anchor.left : anchor.right - menuWidth;
    const left = Math.max(
        EDGE,
        Math.min(wanted, viewport.width - menuWidth - EDGE),
    );
    const top = anchor.bottom + GAP;
    return { left, top, maxHeight: Math.max(0, viewport.height - top - EDGE) };
}

/**
 * Svelte action for a `position: fixed` menu opened from a button. Use it on a
 * portaled node: a transformed ancestor would become its containing block.
 * The size observer also places a menu that stays mounted and is toggled with
 * `hidden`, since showing it changes its size.
 */
export function placeBelow(node: HTMLElement, anchor: HTMLElement | null) {
    let current = anchor;
    const place = () => {
        if (!current || node.offsetWidth === 0) return;
        const pos = belowAnchorPosition(
            current.getBoundingClientRect(),
            node.offsetWidth,
            { width: window.innerWidth, height: window.innerHeight },
            getComputedStyle(current).direction === "rtl",
        );
        node.style.left = pos.left + "px";
        node.style.top = pos.top + "px";
        node.style.maxHeight = pos.maxHeight + "px";
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(node);
    window.addEventListener("resize", place);
    return {
        update(next: HTMLElement | null) {
            current = next;
            place();
        },
        destroy() {
            observer.disconnect();
            window.removeEventListener("resize", place);
        },
    };
}
