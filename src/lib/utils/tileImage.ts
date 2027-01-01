/**
 * Receiver-side downscaling of images shown much smaller than they are:
 * decrypted `m.image` tiles, avatars, link-preview cards.
 *
 * An encrypted image arrives as one plaintext blob (the server cannot
 * thumbnail ciphertext). Pointing the tile's <img> at it makes the browser
 * keep a full-resolution decode for as long as the tile is mounted — tens of
 * MB for a phone photo shown at 512×384. The tile gets a copy sized to its
 * box instead; the original blob stays for the lightbox, where an <img> only
 * decodes it while open.
 *
 * Avatars are the same problem at a larger scale: they are loaded at full
 * size so animated ones keep animating (server thumbnails drop frames), and a
 * 4K avatar costs ~32 MB decoded at every place it is drawn at 40 px. They get
 * a small copy (mediaAuth's shrunkMediaUrl); animated ones are re-encoded
 * frame by frame as a smaller animated WebP (utils/gifToWebp).
 */
import { settingsState } from "$lib/stores/settings.svelte";
import { shrinkAnimatedImage } from "./gifToWebp";
import { isHeifBytes, maybeDecodeHeif } from "./heif";
import { isJxlBytes } from "./jxl";
import { decodeJpegScaled } from "./jpegScale";
import { createRequestLimiter } from "./requestLanes";

/** Tile bounds (CSS max-w-lg / max-h-96) at 2× for high-DPI screens. */
export const TILE_MAX_W = 1024;
export const TILE_MAX_H = 768;

// A decoded phone photo takes about 50 MB (a 48 MP one about 190 MB), and a
// room of encrypted photos asks for all its tiles at once. iOS kills the page
// for that, and again after the reload, as the same room opens. There, and
// where the debug setting is on, only one is held in memory at a time, as when
// sending (imageThumbnail.ts).
const stillDecodes = createRequestLimiter(() =>
    settingsState.lowMemoryDecoding ? 1 : Infinity,
);
// The media panel asks for a whole grid at once everywhere: decoding all of a
// room's photos together took over 2 GB, and the GPU process kept hundreds of
// MB afterwards. Its tiles have a queue of their own, so the timeline's images
// and avatars never wait behind them.
const PANEL_DECODES_AT_ONCE = 4;
const panelDecodes = createRequestLimiter(() => PANEL_DECODES_AT_ONCE);
// A decode that never finishes must not hold up every tile after it: past this
// the next one starts. The slow one still gives its result when it is done.
const STILL_DECODE_SLOT_MS = 20_000;

// How much of the file isAnimatedImage may look at: PNG metadata chunks
// (iCCP, eXIf) can sit before the first frame.
const SNIFF_BYTES = 256 * 1024;

/**
 * Downscaled size, or null when the image is already small enough. "contain"
 * fits the whole image inside the box; "cover" only shrinks it until it still
 * covers the box, for an `object-fit: cover` element that crops the rest.
 */
export function fitSize(
    w: number,
    h: number,
    maxW: number,
    maxH: number,
    fit: "contain" | "cover" = "contain",
): { w: number; h: number } | null {
    const scale =
        fit === "cover"
            ? Math.max(maxW / w, maxH / h)
            : Math.min(maxW / w, maxH / h);
    if (!(scale < 1)) return null;
    return {
        w: Math.max(1, Math.round(w * scale)),
        h: Math.max(1, Math.round(h * scale)),
    };
}

/** Downscaled size for the timeline tile, or null when it already fits. */
export function tileSize(
    w: number,
    h: number,
): { w: number; h: number } | null {
    return fitSize(w, h, TILE_MAX_W, TILE_MAX_H);
}

const ascii = (b: Uint8Array, at: number, s: string) =>
    at + s.length <= b.length &&
    [...s].every((c, i) => b[at + i] === c.charCodeAt(0));

/**
 * Whether the file is, or might be, animated: a canvas copy would keep only
 * the first frame. Errs towards true (GIF always, anything it can't walk far
 * enough to rule out); a false positive only costs the downscale.
 */
export function isAnimatedImage(b: Uint8Array): boolean {
    if (ascii(b, 0, "GIF8")) return true;
    if (b[0] === 0x89 && ascii(b, 1, "PNG")) {
        // APNG declares acTL before the first IDAT.
        let at = 8;
        while (at + 8 <= b.length) {
            const len =
                ((b[at] << 24) |
                    (b[at + 1] << 16) |
                    (b[at + 2] << 8) |
                    b[at + 3]) >>>
                0;
            if (ascii(b, at + 4, "acTL")) return true;
            if (ascii(b, at + 4, "IDAT")) return false;
            at += 12 + len;
        }
        return true;
    }
    if (ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP")) {
        // Simple (VP8/VP8L) WebP is a single frame; VP8X carries an
        // animation flag.
        if (!ascii(b, 12, "VP8X")) return false;
        return b.length <= 20 || (b[20] & 0x02) !== 0;
    }
    if (ascii(b, 4, "ftyp")) {
        // ISO-BMFF (AVIF/HEIF): an image sequence lists an avis/msf1 brand.
        const size = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
        for (let at = 8; at + 4 <= Math.min(size, b.length); at += 4) {
            if (ascii(b, at, "avis") || ascii(b, at, "msf1")) return true;
        }
        return false;
    }
    // JPEG and BMP are single-frame; JPEG XL and anything unknown may not be.
    if (b[0] === 0xff && b[1] === 0xd8) return false;
    if (ascii(b, 0, "BM")) return false;
    return true;
}

/** MIME type of an animation-capable image from its header, or null. */
export function animatedMime(b: Uint8Array): string | null {
    if (ascii(b, 0, "GIF8")) return "image/gif";
    if (b[0] === 0x89 && ascii(b, 1, "PNG")) return "image/png";
    if (ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP")) return "image/webp";
    if (ascii(b, 4, "ftyp")) return "image/avif";
    // Whether a JXL animates is deep in its bit-packed header; the decoder
    // settles it (a still comes back from shrinkAnimatedImage as "still").
    if (isJxlBytes(b)) return "image/jxl";
    return null;
}

function canvasToBlob(
    canvas: HTMLCanvasElement,
    type: string,
    quality: number,
): Promise<Blob | null> {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * A copy of `blob` sized to the timeline tile, or null when the original
 * should be shown as is. See downscaleImage.
 */
export function createTileImage(
    blob: Blob,
    signal?: AbortSignal,
): Promise<Blob | null> {
    return downscaleImage(blob, TILE_MAX_W, TILE_MAX_H, "contain", signal);
}

/**
 * Longest side of the media panel's grid tile. The panel draws tiles about
 * 130 CSS px, so 400 leaves room for high-DPI screens. Until the full image
 * lands, the viewer also stretches this tile as a stand-in.
 */
export const PANEL_TILE_PX = 400;

/**
 * A copy of `blob` sized for a media panel grid tile (see PANEL_TILE_PX).
 * Animations keep the timeline tile's bounds: resampling a GIF's frames to fit
 * the smaller box makes the lossless WebP far bigger than the GIF.
 */
export function createPanelTileImage(
    blob: Blob,
    signal?: AbortSignal,
): Promise<Blob | null> {
    return downscaleImage(
        blob,
        PANEL_TILE_PX,
        PANEL_TILE_PX,
        "cover",
        signal,
        settingsState.lowMemoryDecoding ? stillDecodes : panelDecodes,
        (w, h) => tileSize(w, h),
    );
}

/**
 * A copy of `blob` no bigger than `maxW`×`maxH` needs (see fitSize), or null
 * when the original should be shown as is: it is already that small, is an
 * animation that can't be re-encoded here, is SVG, or the browser can't decode
 * it. Animations come back as animated WebP. Null too when `signal` aborts
 * before the decode starts. Never throws.
 */
export async function downscaleImage(
    blob: Blob,
    maxW: number,
    maxH: number,
    fit: "contain" | "cover" = "contain",
    signal?: AbortSignal,
    decodes = stillDecodes,
    animationSize = (w: number, h: number) => fitSize(w, h, maxW, maxH, fit),
): Promise<Blob | null> {
    if (blob.type === "image/svg+xml") return null;
    if (typeof createImageBitmap !== "function") return null;
    try {
        const head = new Uint8Array(
            await blob.slice(0, SNIFF_BYTES).arrayBuffer(),
        );
        if (isAnimatedImage(head)) {
            const type = animatedMime(head);
            if (!type) return null;
            const small = await shrinkAnimatedImage(blob, type, animationSize);
            if (small !== "still") return small;
        }
        let copy: Promise<Blob | null> = Promise.resolve(null);
        await decodes.run(async () => {
            copy = downscaleStill(blob, head, maxW, maxH, fit);
            let timer: ReturnType<typeof setTimeout> | undefined;
            const slotOver = new Promise<void>((resolve) => {
                timer = setTimeout(resolve, STILL_DECODE_SLOT_MS);
            });
            await Promise.race([copy, slotOver]);
            clearTimeout(timer);
        }, signal);
        return await copy;
    } catch {
        return null;
    }
}

/** Draws `source` at `size` and encodes it as WebP; null when that fails. */
async function drawToWebp(
    source: CanvasImageSource,
    size: { w: number; h: number },
): Promise<Blob | null> {
    const canvas = document.createElement("canvas");
    canvas.width = size.w;
    canvas.height = size.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, size.w, size.h);
    // WebP keeps alpha; Safari has no WebP encoder and hands back PNG,
    // which is fine for a local-only copy.
    const out = await canvasToBlob(canvas, "image/webp", 0.9);
    canvas.width = canvas.height = 0;
    return out;
}

/**
 * downscaleStill for a JPEG, decoded at a fraction of its size (see
 * jpegScale). Null when that path doesn't apply or fails.
 */
async function downscaleJpegScaled(
    blob: Blob,
    head: Uint8Array,
    maxW: number,
    maxH: number,
    fit: "contain" | "cover",
): Promise<Blob | null> {
    const scaled = await decodeJpegScaled(blob, head, maxW, maxH, fit);
    if (!scaled) return null;
    try {
        const size = fitSize(scaled.width, scaled.height, maxW, maxH, fit);
        if (!size) return null;
        return await drawToWebp(scaled.frame, size);
    } catch {
        return null;
    } finally {
        scaled.frame.close();
    }
}

/** downscaleImage for a picture that doesn't animate; `head` is its start. */
async function downscaleStill(
    blob: Blob,
    head: Uint8Array,
    maxW: number,
    maxH: number,
    fit: "contain" | "cover",
): Promise<Blob | null> {
    const scaledCopy = await downscaleJpegScaled(blob, head, maxW, maxH, fit);
    if (scaledCopy) return scaledCopy;
    let bitmap: ImageBitmap | null = null;
    try {
        let sourceBlob = blob;
        let wasHeifDecoded = false;
        try {
            bitmap = await createImageBitmap(blob, {
                imageOrientation: "from-image",
            });
        } catch (err) {
            if (!isHeifBytes(head)) throw err;
            const decoded = await maybeDecodeHeif(blob, {
                skipNativeCheck: true,
            });
            if (!decoded) throw err;
            sourceBlob = decoded;
            wasHeifDecoded = true;
            bitmap = await createImageBitmap(decoded, {
                imageOrientation: "from-image",
            });
        }
        const size = fitSize(bitmap.width, bitmap.height, maxW, maxH, fit);
        if (!size) return wasHeifDecoded ? sourceBlob : null;
        return await drawToWebp(bitmap, size);
    } catch {
        return null;
    } finally {
        bitmap?.close();
    }
}
