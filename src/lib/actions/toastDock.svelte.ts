// Keeps toasts clear of the message composers. Whatever holds a composer
// marks itself with `use:toastDock`, and ErrorToasts sits above the ones on
// screen. Measured, since a composer grows with replies, files and long drafts.

/** Never pushed higher than this part of the window, however tall the draft. */
const MAX_SHARE = 0.6;

const docks = $state<{ nodes: readonly HTMLElement[] }>({ nodes: [] });

export function toastDock(node: HTMLElement) {
    docks.nodes = [...docks.nodes, node];
    return {
        destroy() {
            docks.nodes = docks.nodes.filter((n) => n !== node);
        },
    };
}

type Box = Pick<DOMRect, "top" | "left" | "right" | "width" | "height">;

/** How far from the bottom of the window everything in `boxes` reaches; 0 when
 *  none is on screen (hidden, or slid aside behind the room list). */
export function dockedHeight(
    boxes: readonly Box[],
    win: { width: number; height: number },
): number {
    const reach = boxes
        .filter(
            (b) =>
                b.width > 0 &&
                b.height > 0 &&
                b.right > 0 &&
                b.left < win.width &&
                b.top < win.height,
        )
        .map((b) => win.height - b.top);
    return Math.min(Math.max(0, ...reach), win.height * MAX_SHARE);
}

/** Report that height now and whenever it changes. Reads the marked elements,
 *  so an $effect calling this follows them. Returns the teardown. */
export function watchDockedHeight(cb: (height: number) => void): () => void {
    const nodes = docks.nodes;
    const measure = () =>
        cb(
            dockedHeight(
                nodes.map((n) => n.getBoundingClientRect()),
                {
                    width: document.documentElement.clientWidth,
                    height: document.documentElement.clientHeight,
                },
            ),
        );
    // Missing in the oldest WebViews: measured once and on window resizes there.
    const observer =
        typeof ResizeObserver === "undefined"
            ? null
            : new ResizeObserver(measure);
    for (const node of nodes) {
        observer?.observe(node);
        // Something opening below moves the composer without resizing it, but
        // takes the room from the messages above.
        if (node.previousElementSibling)
            observer?.observe(node.previousElementSibling);
    }
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    measure();
    return () => {
        observer?.disconnect();
        window.removeEventListener("resize", measure);
        window.visualViewport?.removeEventListener("resize", measure);
    };
}
