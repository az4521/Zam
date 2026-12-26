/**
 * Scales a decoded picture down to a small WebP (or JPEG) thumbnail. Works on
 * the page and in a worker (workers/uploadPrep.worker.ts); see
 * imageThumbnail.ts for why thumbnails are sent and how they are chosen.
 */

/** Size budget for a thumbnail. */
export const THUMBNAIL_TARGET_BYTES = 10 * 1024;

// Longest edge to try, largest first. A bigger edge at lower quality loses to
// a smaller edge at decent quality once the artifacts show, so each size gets
// only a couple of qualities before stepping down.
const THUMBNAIL_EDGES = [640, 480, 360, 256];
const THUMBNAIL_QUALITIES = [0.8, 0.6];

export type ThumbnailEncoder = (
    width: number,
    height: number,
    quality: number,
) => Promise<Blob | null>;

export interface StillThumbnail {
    blob: Blob;
    thumbW: number;
    thumbH: number;
}

/**
 * Walk the edge/quality ladder and keep the first encode within budget. If
 * nothing fits, the smallest encode is used: a 12 KB thumbnail still beats
 * fetching the original.
 */
export async function fitThumbnail(
    w: number,
    h: number,
    encode: ThumbnailEncoder,
    targetBytes = THUMBNAIL_TARGET_BYTES,
): Promise<StillThumbnail | null> {
    let smallest: StillThumbnail | null = null;
    const longest = Math.max(w, h);
    // Never upscale; an image already under the first edge starts at its own.
    const edges = [
        ...new Set(THUMBNAIL_EDGES.map((e) => Math.min(e, longest))),
    ];
    for (const edge of edges) {
        const scale = edge / longest;
        const thumbW = Math.max(1, Math.round(w * scale));
        const thumbH = Math.max(1, Math.round(h * scale));
        for (const quality of THUMBNAIL_QUALITIES) {
            const blob = await encode(thumbW, thumbH, quality);
            if (!blob) continue;
            const attempt = { blob, thumbW, thumbH };
            if (blob.size <= targetBytes) return attempt;
            if (!smallest || blob.size < smallest.blob.size) smallest = attempt;
        }
    }
    return smallest;
}

function canvasToBlob(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    type: string,
    quality: number,
): Promise<Blob | null> {
    if ("convertToBlob" in canvas) {
        return canvas.convertToBlob({ type, quality });
    }
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Encode `bitmap` as a thumbnail, and release it. */
export async function encodeStillThumbnail(
    bitmap: ImageBitmap,
): Promise<StillThumbnail | null> {
    const canvas =
        typeof OffscreenCanvas === "undefined"
            ? document.createElement("canvas")
            : new OffscreenCanvas(1, 1);
    // A canvas in memory: one on the GPU has to upload the whole photo first,
    // and that holds up the app's drawing even when a worker asks for it.
    const ctx = canvas.getContext("2d", { willReadFrequently: true }) as
        CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!ctx) return null;

    let type = "image/webp";
    let drawn = "";
    const draw = (tw: number, th: number) => {
        // the next quality of the same size reuses the picture
        const wanted = `${type} ${tw}x${th}`;
        if (drawn === wanted) return;
        drawn = wanted;

        canvas.width = tw;
        canvas.height = th;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        // JPEG has no alpha; transparent pixels would otherwise go black.
        if (type === "image/jpeg") {
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, tw, th);
        }
        ctx.drawImage(bitmap, 0, 0, tw, th);
    };

    const encode: ThumbnailEncoder = async (tw, th, quality) => {
        draw(tw, th);
        let blob = await canvasToBlob(canvas, type, quality);
        // No WebP encoder (Safari): the canvas silently returns PNG.
        if (blob && blob.type !== type && type === "image/webp") {
            type = "image/jpeg";
            draw(tw, th);
            blob = await canvasToBlob(canvas, type, quality);
        }
        return blob && blob.type === type ? blob : null;
    };

    try {
        return await fitThumbnail(bitmap.width, bitmap.height, encode);
    } finally {
        bitmap.close();
    }
}
