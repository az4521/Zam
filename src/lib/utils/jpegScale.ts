/**
 * Scaled JPEG decoding for shrinking large photos.
 *
 * createImageBitmap decodes the whole photo at full size, even when it is
 * asked for a smaller resizeWidth. libjpeg can decode at n/8 of the size
 * instead, and WebCodecs' ImageDecoder exposes that through desiredWidth and
 * desiredHeight: a fraction of the memory and time for a thumbnail. The
 * returned frame already carries the EXIF orientation.
 */

/** Coded size of a JPEG from its header, or null when it can't be read. */
export function jpegSize(head: Uint8Array): { w: number; h: number } | null {
    if (head.length < 4 || head[0] !== 0xff || head[1] !== 0xd8) return null;
    let at = 2;
    while (at < head.length) {
        if (head[at] !== 0xff) return null;
        // Fill bytes may pad any marker.
        while (at < head.length && head[at] === 0xff) at++;
        if (at >= head.length) return null;
        const marker = head[at];
        at++;
        // Standalone markers (TEM, RSTn) carry no length.
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
        // Start of scan: the frame header has already gone by.
        if (marker === 0xda) return null;
        if (at + 2 > head.length) return null;
        const len = (head[at] << 8) | head[at + 1];
        if (len < 2) return null;
        const isFrame =
            marker >= 0xc0 &&
            marker <= 0xcf &&
            marker !== 0xc4 &&
            marker !== 0xc8 &&
            marker !== 0xcc;
        if (isFrame) {
            // Payload: precision (1), height (2), width (2).
            if (at + 7 > head.length) return null;
            const h = (head[at + 3] << 8) | head[at + 4];
            const w = (head[at + 5] << 8) | head[at + 6];
            if (!w || !h) return null;
            return { w, h };
        }
        at += len;
    }
    return null;
}

/**
 * Size to ask the decoder for, so that the result is at least the fitted
 * target, or null when the full image is needed (or is already small).
 * `w` and `h` are coded dimensions whose orientation is not known yet, so
 * both orientations are tried and the larger scale wins.
 */
export function jpegDecodeSize(
    w: number,
    h: number,
    maxW: number,
    maxH: number,
    fit: "contain" | "cover",
): { w: number; h: number } | null {
    const scaleFor = (a: number, b: number) =>
        fit === "cover"
            ? Math.max(maxW / a, maxH / b)
            : Math.min(maxW / a, maxH / b);
    const scale = Math.max(scaleFor(w, h), scaleFor(h, w));
    const n = Math.max(1, Math.ceil(scale * 8));
    if (n >= 8) return null;
    return { w: Math.ceil((w * n) / 8), h: Math.ceil((h * n) / 8) };
}

/**
 * Decode a JPEG at the smallest n/8 scale that still covers the box. `head`
 * is the start of the file, for its size. The caller closes the returned
 * frame. Null when scaled decoding isn't available or fails.
 */
export async function decodeJpegScaled(
    blob: Blob,
    head: Uint8Array,
    maxW: number,
    maxH: number,
    fit: "contain" | "cover",
): Promise<{ frame: VideoFrame; width: number; height: number } | null> {
    if (typeof ImageDecoder === "undefined") return null;
    const size = jpegSize(head);
    if (!size) return null;
    const target = jpegDecodeSize(size.w, size.h, maxW, maxH, fit);
    if (!target) return null;
    let decoder: ImageDecoder | null = null;
    let frame: VideoFrame | null = null;
    try {
        decoder = new ImageDecoder({
            type: "image/jpeg",
            data: await blob.arrayBuffer(),
            desiredWidth: target.w,
            desiredHeight: target.h,
        });
        frame = (await decoder.decode({ frameIndex: 0 })).image;
        // The frame is already oriented: a rotated photo is the coded size
        // turned on its side.
        const swapped =
            frame.displayWidth > frame.displayHeight !== size.w > size.h;
        const result = {
            frame,
            width: swapped ? size.h : size.w,
            height: swapped ? size.w : size.h,
        };
        frame = null;
        return result;
    } catch {
        return null;
    } finally {
        frame?.close();
        decoder?.close();
    }
}
