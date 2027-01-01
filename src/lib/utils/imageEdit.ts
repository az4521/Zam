// Pure geometry for the photo editor: quarter turns, mirror, and a crop rectangle.
//
// The edit describes the picture as the user sees it. The source is turned
// clockwise by `turns` quarter turns first, then mirrored horizontally when
// `flip` is set. `crop` is a fraction (0..1) of that visible picture.

export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface ImageEdit {
    turns: 0 | 1 | 2 | 3;
    flip: boolean;
    crop: CropRect;
}

/** Pixel width / height of the crop; null means free. */
export type CropAspect = number | null;

export type CropHandle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export const FULL_CROP: CropRect = Object.freeze({
    x: 0,
    y: 0,
    width: 1,
    height: 1,
}) as CropRect;

const EPS = 1e-6;

const clamp = (v: number, lo: number, hi: number): number =>
    hi < lo ? lo : Math.min(Math.max(v, lo), hi);

const fullCrop = (): CropRect => ({ x: 0, y: 0, width: 1, height: 1 });

export function initialEdit(): ImageEdit {
    return { turns: 0, flip: false, crop: fullCrop() };
}

export function isIdentityEdit(e: ImageEdit): boolean {
    const c = e.crop;
    return (
        ((e.turns % 4) + 4) % 4 === 0 &&
        !e.flip &&
        Math.abs(c.x) < EPS &&
        Math.abs(c.y) < EPS &&
        Math.abs(c.width - 1) < EPS &&
        Math.abs(c.height - 1) < EPS
    );
}

export function turnedSize(
    w: number,
    h: number,
    turns: number,
): { width: number; height: number } {
    return turns % 2 === 1 ? { width: h, height: w } : { width: w, height: h };
}

/**
 * Rotate what the user sees by a quarter turn.
 *
 * Visible = F^flip(R^turns(source)). Turning the visible picture clockwise is
 * R90 applied on the outside. Without a mirror that is one more turn; with a
 * mirror, R90 F = F R-90, so it is one fewer turn. The crop lives in visible
 * space, so it is mapped directly: a clockwise turn sends (x, y, w, h) to
 * (1 - y - h, x, h, w), and a counter-clockwise turn sends it to
 * (y, 1 - x - w, h, w).
 */
export function rotateEdit(e: ImageEdit, clockwise: boolean): ImageEdit {
    const step = clockwise === e.flip ? -1 : 1;
    const turns = ((((e.turns + step) % 4) + 4) % 4) as 0 | 1 | 2 | 3;
    const c = e.crop;
    const crop: CropRect = clockwise
        ? {
              x: clamp(1 - (c.y + c.height), 0, 1),
              y: clamp(c.x, 0, 1),
              width: c.height,
              height: c.width,
          }
        : {
              x: clamp(c.y, 0, 1),
              y: clamp(1 - (c.x + c.width), 0, 1),
              width: c.height,
              height: c.width,
          };
    return { turns, flip: e.flip, crop };
}

/** Mirror what the user sees horizontally, crop included. */
export function flipEdit(e: ImageEdit): ImageEdit {
    const c = e.crop;
    return {
        turns: e.turns,
        flip: !e.flip,
        crop: {
            x: clamp(1 - (c.x + c.width), 0, 1),
            y: c.y,
            width: c.width,
            height: c.height,
        },
    };
}

/**
 * Largest centred rectangle with the given pixel aspect inside a picture of
 * `width` x `height` pixels (the turned size). A null aspect gives the full
 * picture.
 */
export function centredCrop(
    width: number,
    height: number,
    aspect: CropAspect,
): CropRect {
    if (aspect === null || !(aspect > 0) || !Number.isFinite(aspect)) {
        return fullCrop();
    }
    const W = Math.max(1, width);
    const H = Math.max(1, height);
    let w: number;
    let h: number;
    if (W / H > aspect) {
        h = 1;
        w = (aspect * H) / W;
    } else {
        w = 1;
        h = W / (aspect * H);
    }
    return { x: (1 - w) / 2, y: (1 - h) / 2, width: w, height: h };
}

/** Move the crop by a fraction of the picture, staying inside it. */
export function moveCrop(crop: CropRect, dx: number, dy: number): CropRect {
    return {
        x: clamp(crop.x + dx, 0, Math.max(0, 1 - crop.width)),
        y: clamp(crop.y + dy, 0, Math.max(0, 1 - crop.height)),
        width: crop.width,
        height: crop.height,
    };
}

/**
 * Drag one handle of the crop. `dx` and `dy` are fractions of the picture,
 * like `moveCrop`. `width` and `height` are the turned picture size in pixels,
 * which convert the pixel aspect and minimum size.
 *
 * Without an aspect each edge moves on its own. With an aspect the rectangle
 * always keeps it: corners pick the larger of the two growths; an edge handle
 * grows the other axis symmetrically about its centre. Results are clamped to
 * the picture, and the minimum size (in pixels, on both sides) is capped by
 * the picture itself.
 */
export function resizeCrop(
    crop: CropRect,
    handle: CropHandle,
    dx: number,
    dy: number,
    opts: {
        aspect: CropAspect;
        width: number;
        height: number;
        minPx: number;
    },
): CropRect {
    const W = Math.max(1, opts.width);
    const H = Math.max(1, opts.height);
    const minPx = Math.max(0, opts.minPx);
    const left = crop.x;
    const right = crop.x + crop.width;
    const top = crop.y;
    const bottom = crop.y + crop.height;
    const east = handle.includes("e");
    const west = handle.includes("w");
    const north = handle.includes("n");
    const south = handle.includes("s");

    const aspect = opts.aspect;
    if (aspect === null || !(aspect > 0) || !Number.isFinite(aspect)) {
        const minW = Math.min(1, minPx / W);
        const minH = Math.min(1, minPx / H);
        let l = left;
        let r = right;
        let t = top;
        let b = bottom;
        if (west) l = clamp(left + dx, 0, Math.max(0, right - minW));
        if (east) r = clamp(right + dx, Math.min(1, left + minW), 1);
        if (north) t = clamp(top + dy, 0, Math.max(0, bottom - minH));
        if (south) b = clamp(bottom + dy, Math.min(1, top + minH), 1);
        return { x: l, y: t, width: r - l, height: b - t };
    }

    // Fraction height per fraction width that keeps the pixel aspect.
    const k = W / (aspect * H);
    // Both sides at least minPx: w >= minPx / W and h * H >= minPx.
    const minWanted = (minPx * Math.max(1, aspect)) / W;

    if (east !== west && north !== south) {
        // Corner: the opposite corner is the anchor.
        const ax = east ? left : right;
        const ay = south ? top : bottom;
        const px = (east ? right : left) + dx;
        const py = (south ? bottom : top) + dy;
        const roomX = east ? 1 - ax : ax;
        const roomY = south ? 1 - ay : ay;
        const maxW = Math.min(roomX, roomY / k);
        const minW = Math.min(minWanted, maxW);
        const w = clamp(
            Math.max(Math.abs(px - ax), Math.abs(py - ay) / k),
            minW,
            maxW,
        );
        const h = w * k;
        return {
            x: east ? ax : ax - w,
            y: south ? ay : ay - h,
            width: w,
            height: h,
        };
    }

    if (east !== west) {
        // Left or right edge: the opposite edge anchors, the height grows about
        // the vertical centre.
        const ax = east ? left : right;
        const room = east ? 1 - ax : ax;
        const cy = (top + bottom) / 2;
        const maxW = Math.min(room, (2 * Math.min(cy, 1 - cy)) / k);
        const minW = Math.min(minWanted, maxW);
        const px = (east ? right : left) + dx;
        const w = clamp(Math.abs(px - ax), minW, maxW);
        const h = w * k;
        return {
            x: east ? ax : ax - w,
            y: clamp(cy - h / 2, 0, 1 - h),
            width: w,
            height: h,
        };
    }

    // Top or bottom edge: the opposite edge anchors, the width grows about the
    // horizontal centre.
    const ay = south ? top : bottom;
    const room = south ? 1 - ay : ay;
    const cx = (left + right) / 2;
    const maxW = Math.min(2 * Math.min(cx, 1 - cx), room / k);
    const minW = Math.min(minWanted, maxW);
    const py = (south ? bottom : top) + dy;
    const w = clamp(Math.abs(py - ay) / k, minW, maxW);
    const h = w * k;
    return {
        x: clamp(cx - w / 2, 0, 1 - w),
        y: south ? ay : ay - h,
        width: w,
        height: h,
    };
}

/**
 * Pixel size of the crop, as an integer of at least 1 px. Only ever shrunk to
 * fit `maxSide` (longest side) and `maxPixels` (area).
 */
export function outputSize(
    srcW: number,
    srcH: number,
    edit: ImageEdit,
    maxSide?: number,
    maxPixels?: number,
): { width: number; height: number } {
    const turned = turnedSize(srcW, srcH, edit.turns);
    const cw = Math.max(1, Math.round(turned.width * edit.crop.width));
    const ch = Math.max(1, Math.round(turned.height * edit.crop.height));
    let scale = 1;
    if (maxSide !== undefined && maxSide > 0) {
        scale = Math.min(scale, maxSide / Math.max(cw, ch));
    }
    if (maxPixels !== undefined && maxPixels > 0) {
        scale = Math.min(scale, Math.sqrt(maxPixels / (cw * ch)));
    }
    if (scale >= 1) return { width: cw, height: ch };
    return {
        width: Math.max(1, Math.floor(cw * scale)),
        height: Math.max(1, Math.floor(ch * scale)),
    };
}
