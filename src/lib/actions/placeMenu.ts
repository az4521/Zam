const EDGE = 4;

/** Where a menu opens. */
export interface MenuPoint {
    x: number;
    /** Top edge of a menu that opens downwards. */
    y: number;
    /** Bottom edge of a menu that opens upwards. Defaults to `y`. */
    aboveY?: number;
    /** The menu ends at `x` instead of starting there. */
    endAtX?: boolean;
}

export interface MenuPlacement {
    left: number;
    top: number;
    maxHeight: number;
    /** The menu opened upwards. */
    above: boolean;
}

export function isRtl(): boolean {
    return getComputedStyle(document.documentElement).direction === "rtl";
}

/**
 * Keeps a menu inside the viewport. It opens downwards when it fits there, else
 * upwards, else it moves up just far enough to fit. `side` keeps the direction
 * of a menu that is already open, so it does not jump over the pointer when its
 * content grows.
 */
export function menuPlacement(
    point: MenuPoint,
    size: { width: number; height: number },
    viewport: { width: number; height: number },
    side?: "above" | "below",
): MenuPlacement {
    const maxHeight = Math.max(0, viewport.height - EDGE * 2);
    const height = Math.min(size.height, maxHeight);
    const lowestTop = viewport.height - height - EDGE;
    const topAbove = (point.aboveY ?? point.y) - height;
    const above = side
        ? side === "above"
        : point.y > lowestTop && topAbove >= EDGE;
    const left = point.endAtX ? point.x - size.width : point.x;
    return {
        left: Math.max(
            EDGE,
            Math.min(left, viewport.width - size.width - EDGE),
        ),
        top: Math.max(EDGE, Math.min(above ? topAbove : point.y, lowestTop)),
        maxHeight,
        above,
    };
}

/**
 * Svelte action for a `position: fixed` menu with `overflow-y: auto`, opened at
 * a point. Places it again when its content or the window changes size. Use it
 * on a portaled node, and before `focusTrap`: the menu is hidden until its first
 * frame, and a hidden element can't take the focus.
 */
export function placeMenu(node: HTMLElement, point: MenuPoint) {
    let current = point;
    let side: "above" | "below" | undefined;
    let raf = 0;

    function measure() {
        // The full height of the content, also while maxHeight limits the node.
        const border = node.offsetHeight - node.clientHeight;
        const pos = menuPlacement(
            current,
            { width: node.offsetWidth, height: node.scrollHeight + border },
            { width: window.innerWidth, height: window.innerHeight },
            side,
        );
        side = pos.above ? "above" : "below";
        node.style.left = pos.left + "px";
        node.style.top = pos.top + "px";
        node.style.maxHeight = pos.maxHeight + "px";
    }

    function open(next: MenuPoint) {
        current = next;
        side = undefined;
        node.style.visibility = "hidden";
        // At the far edge the menu would be measured squeezed.
        node.style.left = "0px";
        node.style.top = "0px";
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
            measure();
            node.style.visibility = "";
        });
    }

    const remeasure = () => {
        if (side) measure();
    };
    open(point);
    const observer =
        typeof ResizeObserver === "undefined"
            ? null
            : new ResizeObserver(remeasure);
    observer?.observe(node);
    window.addEventListener("resize", remeasure);
    return {
        // A menu reopened on another target can reuse the node. The parameter
        // is a new object on every render, so compare the values.
        update(next: MenuPoint) {
            if (
                next.x === current.x &&
                next.y === current.y &&
                next.aboveY === current.aboveY &&
                next.endAtX === current.endAtX
            )
                return;
            open(next);
        },
        destroy() {
            cancelAnimationFrame(raf);
            observer?.disconnect();
            window.removeEventListener("resize", remeasure);
        },
    };
}
