/**
 * Which copy of an unencrypted picture costs the fewest bytes: the server's
 * thumbnail, the original, or a second stand-in from the sender.
 *
 * tuwunel and continuwuity answer `/media/thumbnail` with a PNG. For a photo
 * that is often bigger than the photo itself: seven JPEGs of 100 to 250 KB came
 * to 1.2 MB as files and to 4 MB as 800x600 thumbnails.
 */
import { thumbnailPrefixLength } from "./thumbnailPrefix";

/**
 * A photo up to this size loads as it is. A trade: a server that makes JPEG
 * thumbnails (Synapse) would send roughly 100 KB for a 500 KB photo.
 */
export const SMALL_ORIGINAL_MAX_BYTES = 500 * 1024;
/** For memory: 2.1 megapixels are about 8 MB decoded. */
export const SMALL_ORIGINAL_MAX_PIXELS = 2_100_000;
/** The biggest sender thumbnail worth loading behind a server copy. */
export const STAND_IN_MAX_BYTES = 40 * 1024;
/**
 * The largest thumbnail to ask for. Over either side, tuwunel and continuwuity
 * send the original file instead.
 */
export const SERVER_THUMB_MAX_W = 800;
export const SERVER_THUMB_MAX_H = 600;

function record(v: unknown): Record<string, unknown> {
    return typeof v === "object" && v !== null
        ? (v as Record<string, unknown>)
        : {};
}

function positive(v: unknown): v is number {
    return typeof v === "number" && v > 0;
}

/**
 * Whether an unencrypted image with this `info` (from the event, so untrusted)
 * loads as the original rather than as the server's thumbnail. Not for PNG:
 * its thumbnails are no bigger than the file.
 */
export function originalBeatsServerThumb(info: unknown): boolean {
    const { mimetype, size, w, h } = record(info);
    return (
        typeof mimetype === "string" &&
        /^\s*image\/(jpe?g|webp)\s*(;|$)/i.test(mimetype) &&
        positive(size) &&
        size <= SMALL_ORIGINAL_MAX_BYTES &&
        positive(w) &&
        positive(h) &&
        w * h <= SMALL_ORIGINAL_MAX_PIXELS
    );
}

/**
 * Whether the sender's thumbnail is worth loading as a stand-in. `serverCopy`:
 * the picture itself is a server thumbnail or a small original. Behind that, a
 * prefix thumbnail (up to 1 MB) or any other big one only costs bytes.
 */
export function senderStandInPays(info: unknown, serverCopy: boolean): boolean {
    if (!serverCopy) return true;
    if (thumbnailPrefixLength(info) !== null) return false;
    const { size } = record(record(info).thumbnail_info);
    return !(typeof size === "number" && size > STAND_IN_MAX_BYTES);
}

/**
 * The thumbnail to request for a tile that needs a `box` px square. Servers
 * keep copies of 640x480 and 800x600, so over 480 px the answer is the bigger
 * one anyway: asked for by its own size, the viewer finds it in the cache.
 */
export function serverThumbBox(box: number): { width: number; height: number } {
    return box > 480
        ? { width: SERVER_THUMB_MAX_W, height: SERVER_THUMB_MAX_H }
        : { width: box, height: box };
}
