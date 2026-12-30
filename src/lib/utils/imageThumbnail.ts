/**
 * Small sender-side thumbnails for `m.image` uploads.
 *
 * Receivers show `info.thumbnail_url` / `thumbnail_file` instead of the full
 * image, which matters most in encrypted rooms: the server cannot thumbnail
 * ciphertext, so without one every client downloads the whole original just to
 * draw the timeline tile. The aim is a preview that lands in one round trip,
 * so the budget is ~10 KB rather than a high-fidelity 800×600.
 *
 * WebP: every Matrix client's image stack decodes it, it is roughly a third
 * smaller than JPEG at this size, and keeps alpha. Canvas encodes it in
 * Chromium (web, Electron, Android WebView) and Firefox. Safari's canvas does
 * not and hands back PNG instead, so that case drops to JPEG. AVIF would be
 * smaller still, but no browser canvas can encode it.
 *
 * An animation (GIF, APNG, animated WebP/AVIF) gets an animated WebP
 * thumbnail instead, so a client that shows the thumbnail inline (any client
 * in an encrypted room) shows it moving. It is not held to the still budget,
 * only to being smaller than the original; a still is the fallback.
 */
import { shrinkAnimatedImage } from "./gifToWebp";
import { maybeDecodeHeif } from "./heif";
import { isAnimatedJxl } from "./jxl";
import { createSerialQueue } from "./serialQueue";
import { encodeStillThumbnail, type StillThumbnail } from "./stillThumbnail";
import { animatedMime, fitSize, isAnimatedImage } from "./tileImage";
import { runInUploadWorker } from "./uploadPrep";

/** Images up to this size load fast enough on their own: no thumbnail. */
export const THUMBNAIL_MIN_SOURCE_BYTES = 100 * 1024;

export interface ImageThumbnail extends StillThumbnail {
    /** Full image size, after EXIF orientation. */
    w: number;
    h: number;
    /** Whether the source animates (MSC4230 `is_animated`). */
    animated?: boolean;
}

/** Longest edge of an animated thumbnail: the tile is 512×384 CSS px. */
export const ANIMATED_THUMBNAIL_EDGE = 640;

// How much of the file the animation sniff looks at (see tileImage).
const SNIFF_BYTES = 256 * 1024;

/**
 * Whether an `m.image`'s `info` says it animates, so the receiver should not
 * show a server thumbnail (which drops the animation): MSC4230 `is_animated`
 * (stable or unstable) or an explicit APNG type. GIFs are checked separately.
 */
export function isAnimatedImageInfo(info: unknown): boolean {
    if (typeof info !== "object" || info === null) return false;
    const i = info as Record<string, unknown>;
    if (i.is_animated === true) return true;
    if (i["org.matrix.msc4230.is_animated"] === true) return true;
    const mime = typeof i.mimetype === "string" ? i.mimetype : "";
    return mime.trim().toLowerCase() === "image/apng";
}

/**
 * Whether an image attachment animates as far as its event says: a GIF (by
 * type or file name) or anything isAnimatedImageInfo recognises.
 */
export function isAnimatedAttachment(
    info: unknown,
    filename?: string | null,
): boolean {
    if (isAnimatedImageInfo(info)) return true;
    const mime = (info as { mimetype?: unknown } | null | undefined)?.mimetype;
    return (
        (typeof mime === "string" &&
            mime.split(";")[0].trim().toLowerCase() === "image/gif") ||
        /\.gif$/i.test((filename ?? "").trim())
    );
}

/**
 * The animation MIME type of `file` when it animates, else null. Errs as
 * isAnimatedImage does for formats it cannot walk; the transcode settles it.
 */
async function sniffAnimation(file: Blob): Promise<string | null> {
    try {
        const head = new Uint8Array(
            await file.slice(0, SNIFF_BYTES).arrayBuffer(),
        );
        const type = isAnimatedImage(head) ? animatedMime(head) : null;
        // The JXL sniff can't tell a still from an animation (see tileImage),
        // and a still claimed animated makes receivers skip the thumbnail.
        if (type === "image/jxl" && !(await isAnimatedJxl(file))) return null;
        return type;
    } catch {
        return null;
    }
}

/** Encode the thumbnail off the page's thread where the browser can. `bitmap`
 *  is used up. */
function encodeStill(bitmap: ImageBitmap): Promise<StillThumbnail | null> {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined")
        return encodeStillThumbnail(bitmap);
    return runInUploadWorker("encodeStillThumbnail", bitmap, [bitmap]);
}

/** The whole picture, or null when the browser cannot decode it. Upright:
 *  the EXIF orientation is applied. The caller closes the bitmap. */
export async function decodeImage(file: Blob): Promise<ImageBitmap | null> {
    const options = { imageOrientation: "from-image" } as const;
    try {
        return await createImageBitmap(file, options);
    } catch {
        const decoded = await maybeDecodeHeif(file, { skipNativeCheck: true });
        return decoded && createImageBitmap(decoded, options);
    }
}

interface PictureSize {
    w: number;
    h: number;
}

// A decoded phone photo takes about 50 MB. Many are often attached together,
// so only one is held in memory at a time.
const decodeQueue = createSerialQueue();

/** Decode `file` and pass the picture to `use`. Null when the browser cannot
 *  decode it. */
function withImage<T>(
    file: Blob,
    use: (bitmap: ImageBitmap, size: PictureSize) => T | Promise<T>,
): Promise<T | null> {
    return decodeQueue.run(async () => {
        const bitmap = await decodeImage(file);
        if (!bitmap) return null;
        try {
            const { width: w, height: h } = bitmap;
            return w && h ? await use(bitmap, { w, h }) : null;
        } finally {
            bitmap.close();
        }
    });
}

function imageSize(file: Blob): Promise<PictureSize | null> {
    return withImage(file, (_, size) => size);
}

type StillImage = PictureSize & { still: StillThumbnail | null };

const stillImages = new WeakMap<Blob, Promise<StillImage | null>>();

/** The size and still thumbnail of `file`. Kept per file, because the composer
 *  shows the same thumbnail that the upload sends. */
function stillImage(file: Blob): Promise<StillImage | null> {
    let image = stillImages.get(file);
    if (!image) {
        image = withImage(file, async (bitmap, size) => ({
            ...size,
            still: await encodeStill(bitmap),
        }));
        stillImages.set(file, image);
        // A later attempt may work.
        image.catch(() => stillImages.delete(file));
    }
    return image;
}

/**
 * A small still of a picture attached in the composer. Null when the file
 * itself should be shown: it is small, animated, or cannot be decoded here.
 */
export async function attachmentStill(file: Blob): Promise<Blob | null> {
    if (file.size < THUMBNAIL_MIN_SOURCE_BYTES || !canDecode(file)) return null;
    if (await sniffAnimation(file)) return null;
    try {
        return (await stillImage(file))?.still?.blob ?? null;
    } catch {
        return null;
    }
}

/** An SVG decodes through createImageBitmap in some engines only, and is
 *  usually tiny anyway. */
function canDecode(file: Blob): boolean {
    return (
        file.type !== "image/svg+xml" && typeof createImageBitmap === "function"
    );
}

/**
 * Decode `file` and build a thumbnail for it. Returns the full dimensions
 * alone (`blob` null) when the file is small enough not to need one, and null when
 * the browser cannot decode it (HEIC off Safari, JPEG XL, SVG, anything
 * corrupt). Never throws: a thumbnail is optional and must not block a send.
 */
export async function createImageThumbnail(
    file: Blob,
): Promise<
    | ImageThumbnail
    | { blob: null; w: number; h: number; animated?: boolean }
    | null
> {
    if (!canDecode(file)) return null;
    try {
        const animType = await sniffAnimation(file);
        let animated = animType !== null;
        if (file.size < THUMBNAIL_MIN_SOURCE_BYTES) {
            const size = await imageSize(file);
            return size && { blob: null, ...size, animated };
        }

        if (animType) {
            const size = await imageSize(file);
            if (!size) return null;
            const { w, h } = size;
            const fit = (sw: number, sh: number) =>
                fitSize(
                    sw,
                    sh,
                    ANIMATED_THUMBNAIL_EDGE,
                    ANIMATED_THUMBNAIL_EDGE,
                );
            const out = await shrinkAnimatedImage(file, animType, fit);
            if (out === "still") animated = false;
            else if (out && out.size < file.size) {
                const thumb = fit(w, h) ?? size;
                return {
                    blob: out,
                    w,
                    h,
                    thumbW: thumb.w,
                    thumbH: thumb.h,
                    animated,
                };
            }
        }

        const image = await stillImage(file);
        if (!image) return null;
        const { w, h, still } = image;
        // Not worth sending one that saves nothing over the original.
        if (!still || still.blob.size >= file.size) {
            return { blob: null, w, h, animated };
        }
        return { ...still, w, h, animated };
    } catch {
        return null;
    }
}
