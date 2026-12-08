/**
 * Images too big to show inline.
 *
 * Zam holds an image's whole file in memory to show it (and in an encrypted
 * room decrypts and hash-checks all of it first), then decodes every pixel.
 * A print-resolution upload breaks both: a 12 GB JPEG XL can't be buffered,
 * and a 45680x28406 image (1.3 gigapixels, 5 GB as RGBA) can't be decoded:
 * Chromium refuses it, and the JPEG XL wasm fallback spends half a minute on
 * an 80 MP image. File size and pixel count are separate limits because one
 * does not predict the other: a small PNG of flat colour can be a gigapixel.
 *
 * Over either limit the timeline shows a download card instead (the sender's
 * thumbnail when there is one); the original is fetched only if asked for.
 * Both limits are debug settings (settings.svelte imageMaxMegabytes /
 * imageMaxMegapixels); 0 turns one off.
 */

export const DEFAULT_IMAGE_MAX_MEGABYTES = 100;
export const DEFAULT_IMAGE_MAX_MEGAPIXELS = 64;

export interface ImageLimits {
    /** Largest file shown inline, in bytes; 0 = no limit. */
    maxBytes: number;
    /** Most pixels shown inline; 0 = no limit. */
    maxPixels: number;
}

/** Limits from the settings' megabytes / megapixels (0 or invalid = none). */
export function imageLimits(
    megabytes: number,
    megapixels: number,
): ImageLimits {
    const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
    return {
        maxBytes: Math.round(pos(megabytes) * 1024 * 1024),
        maxPixels: Math.round(pos(megapixels) * 1_000_000),
    };
}

function dimension(v: unknown): number | null {
    return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
}

/** Whether a file of `bytes` is over the size limit. */
export function overByteLimit(bytes: number, limits: ImageLimits): boolean {
    return limits.maxBytes > 0 && bytes > limits.maxBytes;
}

/**
 * Whether an image with this `info` (from the event, so untrusted) declares a
 * file size or pixel count over `limits`. False for what it doesn't declare;
 * a download is capped separately for a size that is missing or wrong.
 */
export function isOversizedImage(info: unknown, limits: ImageLimits): boolean {
    if (typeof info !== "object" || info === null) return false;
    const i = info as Record<string, unknown>;
    const size = dimension(i.size);
    if (size !== null && overByteLimit(size, limits)) return true;
    const w = dimension(i.w);
    const h = dimension(i.h);
    return (
        limits.maxPixels > 0 &&
        w !== null &&
        h !== null &&
        w * h > limits.maxPixels
    );
}
