/**
 * Emoji and stickers that are really short videos (MP4, WebM). Safari plays an
 * MP4 in an `<img>`, so some clients let people put one in a pack, but Chromium
 * and Firefox just fire `error`. As with JPEG XL (utils/jxl), the image error
 * paths in mediaAuth.svelte hand over the bytes they fetched, and a small clip
 * comes back as an animated image.
 */

import { isHeifBytes } from "./heif";

/** A larger or longer clip is a real video whose thumbnail failed, not an
 *  emoji or sticker. */
export const MAX_VIDEO_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_IMAGE_SECONDS = 20;
/** Stickers are shown up to 192 CSS px wide, so this stays sharp at 2x. */
const MAX_SIDE = 384;
const MAX_FRAMES = 120;
/** The size the spec asks of stickers, for a video added to a pack. */
const PACK_MAX_SIDE = 512;

const EBML = [0x1a, 0x45, 0xdf, 0xa3];
// Major brands of still and animated images, which share MP4's container.
const IMAGE_BRANDS = new Set(["avif", "avis"]);

/** The video type `bytes` begin with, or null. */
export function videoMimeOf(bytes: Uint8Array): string | null {
    if (bytes.length >= 4 && EBML.every((b, i) => bytes[i] === b))
        return "video/webm";
    if (bytes.length < 12) return null;
    const ascii = (at: number) =>
        String.fromCharCode(...bytes.subarray(at, at + 4));
    if (ascii(4) !== "ftyp") return null;
    if (IMAGE_BRANDS.has(ascii(8)) || isHeifBytes(bytes)) return null;
    return "video/mp4";
}

/**
 * If `blob` is a short video, an animated image of it (no sound); otherwise
 * null. Never throws.
 */
export async function maybeDecodeVideoImage(
    blob: Blob,
    maxSide = MAX_SIDE,
): Promise<Blob | null> {
    if (blob.size > MAX_VIDEO_IMAGE_BYTES) return null;
    try {
        const head = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
        const type = videoMimeOf(head);
        if (!type) return null;
        const { convertVideo } = await import("./animationEncode");
        const image = await convertVideo(blob.slice(0, blob.size, type), {
            maxSide,
            maxFrames: MAX_FRAMES,
            maxDuration: MAX_VIDEO_IMAGE_SECONDS,
        });
        return new Blob([image.bytes as BlobPart], { type: image.mimetype });
    } catch (err) {
        console.warn("Video image decode failed", err);
        return null;
    }
}

/**
 * A picked file as an image pack may hold it, or null when it can't be. The
 * spec accepts what `m.image` does: any image, but no video, so a short video
 * is made into an animated image. The bytes decide, since a renamed video
 * claims to be an image.
 */
export async function packImageFile(file: File): Promise<File | null> {
    const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    if (videoMimeOf(head)) {
        const image = await maybeDecodeVideoImage(file, PACK_MAX_SIDE);
        if (!image) return null;
        const name = file.name.replace(/\.[^.]*$/, "");
        const ext = image.type.split("/")[1] || "webp";
        return new File([image], `${name}.${ext}`, { type: image.type });
    }
    // Some systems give no type for newer formats such as JXL.
    if (file.type.startsWith("image/")) return file;
    return !file.type &&
        /\.(jxl|avif|heic|heif|avci|avcs|apng|webp)$/i.test(file.name)
        ? file
        : null;
}
