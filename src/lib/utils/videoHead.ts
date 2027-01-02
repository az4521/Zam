/**
 * How much of a video file's start is needed to draw its first picture, read
 * from the file itself. Most homeservers ignore Range, so a `<video>` on the
 * full URL downloads as much as it likes; the caller (matrix/videoHead.ts)
 * stops after these bytes instead.
 */

export const VIDEO_HEAD_MAX = 2 * 1024 * 1024;

/** Media to hold after the index: enough for the first picture. */
const MEDIA_BYTES = 512 * 1024;
const WEBM_BYTES = 1024 * 1024;
/** The longest box header that matters here: size, type and a 64-bit size. */
const MAX_HEADER = 16;

const FIRST_BOXES = ["ftyp", "styp", "moov", "free", "skip", "wide"];

/** The EBML magic: WebM or Matroska. */
function isWebm(head: Uint8Array): boolean {
    return (
        head[0] === 0x1a &&
        head[1] === 0x45 &&
        head[2] === 0xdf &&
        head[3] === 0xa3
    );
}

export function videoHeadMime(head: Uint8Array): "video/webm" | "video/mp4" {
    return isWebm(head) ? "video/webm" : "video/mp4";
}

/**
 * Bytes from the start that are worth having for a first picture. Null: no
 * picture can come from the start of this file. May grow as `head` grows.
 */
export function videoHeadBytes(head: Uint8Array): number | null {
    if (isWebm(head)) return WEBM_BYTES;
    const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
    let at = 0;
    for (;;) {
        const headerEnd = at + MAX_HEADER;
        if (headerEnd > VIDEO_HEAD_MAX) return null;
        if (at + 8 > head.length) return headerEnd;
        const type = String.fromCharCode(...head.subarray(at + 4, at + 8));
        if (at === 0 && !FIRST_BOXES.includes(type)) return null;
        // The media comes before the index, which is at the end of the file.
        if (type === "mdat" || type === "moof") return null;
        let size = view.getUint32(at);
        let headerSize = 8;
        if (size === 1) {
            if (headerEnd > head.length) return headerEnd;
            size = view.getUint32(at + 8) * 2 ** 32 + view.getUint32(at + 12);
            headerSize = MAX_HEADER;
        }
        // Size 0 is a box up to the end of the file: no media follows it.
        if (size < headerSize) return null;
        at += size;
        if (type === "moov") {
            return at > VIDEO_HEAD_MAX
                ? null
                : Math.min(at + MEDIA_BYTES, VIDEO_HEAD_MAX);
        }
    }
}
