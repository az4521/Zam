/**
 * Where an element will rest once the page it is on has finished sliding in.
 * A page that slides in is translated while it moves, so its bounding box is
 * somewhere else for a moment. Measuring with that translation taken off lets
 * the edge-to-edge layout (edgeToEdge.ts) place things before the page has
 * arrived, so nothing jumps when it does.
 */

export interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

/** How far an element is from where it will rest: the translation of it and
 *  its parents (the `transform` and `translate` properties). */
export function drift(el: Element | null): { x: number; y: number } {
    let x = 0;
    let y = 0;
    for (let e: Element | null = el; e; e = e.parentElement) {
        const css = getComputedStyle(e);
        if (css.transform && css.transform !== "none") {
            const m = new DOMMatrixReadOnly(css.transform);
            x += m.m41;
            y += m.m42;
        }
        if (css.translate && css.translate !== "none") {
            const [tx = "0", ty = "0"] = css.translate.split(/\s+/);
            x += parseFloat(tx) || 0;
            y += parseFloat(ty) || 0;
        }
    }
    return { x, y };
}

/** A measured box moved back by a drift. */
export const rest = (r: DOMRect, d: { x: number; y: number }): Box => ({
    left: r.left - d.x,
    right: r.right - d.x,
    top: r.top - d.y,
    bottom: r.bottom - d.y,
});
