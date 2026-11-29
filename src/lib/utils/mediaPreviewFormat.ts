/**
 * The stored form of a kept image preview (utils/mediaPreview), and turning it
 * back into something an `<img>` or CSS background can draw.
 *
 * A canvas WebP or JPEG of even an 8px image is 500+ bytes, nearly all of it
 * fixed headers, so the pixels are stored raw instead: at most 10px on the
 * longest edge, 8-bit RGB, base64. That is 300 bytes at most (a square),
 * ~180 for 16:9. Drawing wraps them in a 24-bit BMP, which needs no canvas
 * and which every browser decodes; the placeholder blurs it.
 *
 * Stored as `"<w>x<h>:<base64 rgb>"`.
 */

/** Longest edge of a preview, in pixels. */
export const PREVIEW_EDGE = 10;

const STORED_RE = /^([1-9]\d?)x([1-9]\d?):([A-Za-z0-9+/]+={0,2})$/;
const BMP_URI_RE = /^data:image\/bmp;base64,[A-Za-z0-9+/]+={0,2}$/;

/** The longest-edge-fitted size of a w×h image, never upscaled. */
export function previewSize(
    w: number,
    h: number,
    edge = PREVIEW_EDGE,
): { w: number; h: number } {
    const scale = Math.min(1, edge / Math.max(w, h));
    return {
        w: Math.max(1, Math.round(w * scale)),
        h: Math.max(1, Math.round(h * scale)),
    };
}

function toBase64(bytes: Uint8Array): string {
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
}

function fromBase64(b64: string): Uint8Array | null {
    try {
        const bin = atob(b64);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    } catch {
        return null;
    }
}

interface Decoded {
    w: number;
    h: number;
    rgb: Uint8Array;
}

function decode(raw: unknown): Decoded | null {
    if (typeof raw !== "string") return null;
    const m = STORED_RE.exec(raw);
    if (!m) return null;
    const w = Number(m[1]);
    const h = Number(m[2]);
    if (w > PREVIEW_EDGE || h > PREVIEW_EDGE) return null;
    const rgb = fromBase64(m[3]!);
    if (!rgb || rgb.length !== w * h * 3) return null;
    return { w, h, rgb };
}

/** Whether `raw` is a well-formed stored preview. */
export function isMediaPreview(raw: unknown): boolean {
    return decode(raw) !== null;
}

/**
 * The stored preview of RGBA pixels (as from getImageData), w×h no bigger
 * than PREVIEW_EDGE. Null when any pixel is not fully opaque: a preview has
 * no alpha, and a transparent image's stand-in would be wrong on any theme.
 */
export function encodeMediaPreview(
    rgba: ArrayLike<number>,
    w: number,
    h: number,
): string | null {
    if (w < 1 || h < 1 || w > PREVIEW_EDGE || h > PREVIEW_EDGE) return null;
    if (rgba.length !== w * h * 4) return null;
    const rgb = new Uint8Array(w * h * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
        if (rgba[i + 3] !== 255) return null;
        rgb[j] = rgba[i]!;
        rgb[j + 1] = rgba[i + 1]!;
        rgb[j + 2] = rgba[i + 2]!;
    }
    return `${w}x${h}:${toBase64(rgb)}`;
}

/** A stored preview as a BMP data URI, or null when it is not well-formed. */
export function mediaPreviewUrl(raw: unknown): string | null {
    const d = decode(raw);
    if (!d) return null;
    const { w, h, rgb } = d;
    const stride = (w * 3 + 3) & ~3;
    const size = 54 + stride * h;
    const bmp = new Uint8Array(size);
    const v = new DataView(bmp.buffer);
    bmp[0] = 0x42; // "BM"
    bmp[1] = 0x4d;
    v.setUint32(2, size, true);
    v.setUint32(10, 54, true); // pixel data offset
    v.setUint32(14, 40, true); // BITMAPINFOHEADER
    v.setInt32(18, w, true);
    v.setInt32(22, -h, true); // negative: rows run top-down
    v.setUint16(26, 1, true); // planes
    v.setUint16(28, 24, true); // bits per pixel
    v.setUint32(34, stride * h, true);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const s = (y * w + x) * 3;
            const o = 54 + y * stride + x * 3;
            bmp[o] = rgb[s + 2]!; // BMP pixels are BGR
            bmp[o + 1] = rgb[s + 1]!;
            bmp[o + 2] = rgb[s]!;
        }
    }
    return `data:image/bmp;base64,${toBase64(bmp)}`;
}

/** Whether `url` has the shape mediaPreviewUrl produces (safe in CSS). */
export function isMediaPreviewUrl(url: string): boolean {
    return url.length <= 4096 && BMP_URI_RE.test(url);
}
