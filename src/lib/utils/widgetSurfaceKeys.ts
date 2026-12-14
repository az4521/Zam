/**
 * Pure helpers for room widget surfaces (src/lib/stores/widgetSurfaces.svelte.ts,
 * electron/widgetSurfaces.cjs). electron/widgetSurfaces.cjs matches the frame
 * name prefix below, so the two must stay in step.
 */

export interface SurfaceRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** Frame-name prefix of a surface; the page appends a counter. */
export const WIDGET_SURFACE_FRAME = "zam-widget-surface";

/** How long a surface nobody shows stays alive, for the slot it moves to. */
export const SURFACE_RELEASE_GRACE_MS = 4000;

/** How far in from the slot's edges the occlusion probes sit (CSS px). */
export const SURFACE_PROBE_INSET = 8;

/** A unique window.open name for a surface, given a running counter. */
export function widgetSurfaceFrameName(seq: number): string {
    return `${WIDGET_SURFACE_FRAME}-${seq}`;
}

/** A rect rounded to whole CSS pixels, or null when it shows nothing. */
export function surfaceRectOf(r: {
    left: number;
    top: number;
    width: number;
    height: number;
}): SurfaceRect | null {
    const x = Math.round(r.left);
    const y = Math.round(r.top);
    const width = Math.round(r.left + r.width) - x;
    const height = Math.round(r.top + r.height) - y;
    if (!(width > 0 && height > 0)) return null;
    return { x, y, width, height };
}

export function sameSurfaceRect(
    a: SurfaceRect | null,
    b: SurfaceRect | null,
): boolean {
    if (a === null || b === null) return a === b;
    return (
        a.x === b.x &&
        a.y === b.y &&
        a.width === b.width &&
        a.height === b.height
    );
}

/**
 * Points to hit-test over a slot, to tell whether something of the page (a
 * menu, a dialog) is drawn over it. A grid of `n` x `n` points, kept
 * `inset` px inside the edges: what reaches only a few pixels in from a
 * neighbour (the panel's resize handle) does not count.
 */
export function occlusionProbePoints(
    rect: SurfaceRect,
    n = 6,
    inset = SURFACE_PROBE_INSET,
): Array<{ x: number; y: number }> {
    const pts: Array<{ x: number; y: number }> = [];
    // A slot too small for the inset keeps its points near the middle.
    const ix = Math.min(inset, Math.max(0, (rect.width - 1) / 2));
    const iy = Math.min(inset, Math.max(0, (rect.height - 1) / 2));
    const w = Math.max(0, rect.width - 1 - ix * 2);
    const h = Math.max(0, rect.height - 1 - iy * 2);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            pts.push({
                x: rect.x + ix + (n === 1 ? w / 2 : (w * i) / (n - 1)),
                y: rect.y + iy + (n === 1 ? h / 2 : (h * j) / (n - 1)),
            });
        }
    }
    return pts;
}
