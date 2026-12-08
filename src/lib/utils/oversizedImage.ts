/**
 * Images too big to decode just to draw a small preview.
 *
 * Where the server can't thumbnail a format (JPEG XL, AVIF, HEIF) and in
 * encrypted rooms, a timeline or grid tile otherwise downloads the original
 * and decodes it in full. For a print-resolution upload (a 45680x28406 JPEG XL
 * is 1.3 gigapixels, 5 GB as RGBA) that is a 190 MB download for nothing:
 * Chromium refuses to decode it, and the JPEG XL wasm fallback spends half a
 * minute on an 80 MP image and returns a 150 MB PNG. Such tiles show the
 * sender's thumbnail, or a card, instead; the original is fetched only when
 * the viewer is opened.
 */

/** Above this many pixels (256 MB as RGBA) a tile never decodes the original. */
export const TILE_MAX_PIXELS = 64_000_000;

/** With no usable size, a file this big is treated as oversized. */
export const TILE_MAX_BYTES = 64 * 1024 * 1024;

function dimension(v: unknown): number | null {
    return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
}

/**
 * Whether an image with this `info` (from the event, so untrusted) is too
 * large for a tile to decode its original. Uses the declared size, else the
 * file size; false when neither is known.
 */
export function isTooLargeForTile(info: unknown): boolean {
    if (typeof info !== "object" || info === null) return false;
    const i = info as Record<string, unknown>;
    const w = dimension(i.w);
    const h = dimension(i.h);
    if (w !== null && h !== null) return w * h > TILE_MAX_PIXELS;
    const size = dimension(i.size);
    return size !== null && size > TILE_MAX_BYTES;
}
