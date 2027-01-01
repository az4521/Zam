/**
 * Pin a decrypted attachment's blob MIME type to a safe allowlist (audit
 * SEC-L9). The `mimetype` on an `m.room.encrypted` attachment is
 * sender-controlled, and `fetchDecryptedAttachmentBlob` wraps the plaintext in
 * a `Blob` with that type before handing out an object URL. Today those object
 * URLs are only consumed by `<img>/<video>/<audio>` or `<a download>` — all
 * inert — but the moment any "open in a new tab" / iframe sink appears, a blob
 * typed `text/html` or `image/svg+xml` would execute the sender's script in our
 * origin. Forcing every non-media type to `application/octet-stream` closes
 * that in advance; a downloaded blob is MIME-agnostic (the filename drives the
 * app association), so nothing legitimate regresses.
 */

import { safeSvgBlob } from "./svgSanitize";

export { sanitizedSvgBlob } from "./svgSanitize";

const OCTET_STREAM = "application/octet-stream";
const SVG = "image/svg+xml";

/**
 * The safe blob MIME for a decrypted attachment: the sender's type when it is an
 * inert media type this app renders in `<img>/<video>/<audio>`, otherwise
 * `application/octet-stream`.
 *
 * `image/svg+xml` is deliberately EXCLUDED even though it is `image/*`: an SVG
 * can run script if its blob URL is ever navigated to or iframed. Types are
 * validated case-insensitively and with any `; parameters` stripped, but an
 * allowed value is returned verbatim (trimmed) so a legitimate
 * `video/mp4; codecs="…"` keeps its playback hint.
 */
export function safeAttachmentMimeType(
    mimetype: string | null | undefined,
): string {
    if (!mimetype) return OCTET_STREAM;
    const trimmed = mimetype.trim();
    if (!trimmed) return OCTET_STREAM;
    // Validate on the bare type: lower-cased, parameters removed.
    const base = trimmed.toLowerCase().split(";")[0].trim();
    if (base === "image/svg+xml") return OCTET_STREAM;
    if (
        base.startsWith("image/") ||
        base.startsWith("video/") ||
        base.startsWith("audio/")
    ) {
        return trimmed;
    }
    return OCTET_STREAM;
}

function bareMime(mimetype: string | null | undefined): string {
    return (mimetype ?? "").toLowerCase().split(";")[0].trim();
}

function matchesImageFormat(
    mimetype: string | null | undefined,
    filename: string | null | undefined,
    mime: string,
    extRe: RegExp,
): boolean {
    return bareMime(mimetype) === mime || extRe.test((filename ?? "").trim());
}

/** True when `mimetype` is SVG, ignoring case and parameters. */
export function isSvgMimeType(mimetype: string | null | undefined): boolean {
    return bareMime(mimetype) === SVG;
}

/**
 * True when an attachment is an SVG, by its declared mimetype or, since senders
 * often mislabel it as `image/*` or leave it generic, by a `.svg`/`.svgz` name.
 * Used to keep SVGs at full size (the server thumbnailer rasterizes them small)
 * and to size them as vectors.
 */
export function isSvg(
    mimetype: string | null | undefined,
    filename?: string | null,
): boolean {
    return matchesImageFormat(mimetype, filename, SVG, /\.svgz?$/i);
}

/**
 * The msgtype to render a media event as. Clients that can't thumbnail an SVG
 * (Element among them) send it as `m.file`, which left it a download card; an
 * SVG `m.file` shows as an image, and so does a HEIF one, whose type many
 * systems don't know. A HEIF image sequence is played as a video
 * (utils/heifSequence). Everything else keeps its own msgtype.
 */
export function displayMsgtype(
    msgtype: unknown,
    mimetype: unknown,
    filename: unknown,
): string {
    const type = typeof msgtype === "string" ? msgtype : "";
    if (type !== "m.file" && type !== "m.image") return type;
    const mime = typeof mimetype === "string" ? mimetype : null;
    const name = typeof filename === "string" ? filename : null;
    if (isPlayableHeifSequence(mime, name)) return "m.video";
    return isSvg(mime, name) || isHeif(mime, name) ? "m.image" : type;
}

/** True when an attachment is AVIF by its mimetype or `.avif` filename. */
export function isAvif(
    mimetype: string | null | undefined,
    filename?: string | null,
): boolean {
    return matchesImageFormat(mimetype, filename, "image/avif", /\.avif$/i);
}

/** True when an attachment is JPEG XL by its mimetype or `.jxl` filename. */
export function isJxl(
    mimetype: string | null | undefined,
    filename?: string | null,
): boolean {
    return matchesImageFormat(mimetype, filename, "image/jxl", /\.jxl$/i);
}

const HEIF_MIMES = new Set([
    "image/heic",
    "image/heif",
    "image/heic-sequence",
    "image/heif-sequence",
    "image/avci",
    "image/avcs",
]);

/** The type of a HEIF file by its extension, for the ones a mimetype misses. */
const HEIF_MIME_BY_EXT: Record<string, string> = {
    heic: "image/heic",
    heif: "image/heif",
    hif: "image/heif",
    heics: "image/heic-sequence",
    heifs: "image/heif-sequence",
    avci: "image/avci",
    avcs: "image/avcs",
};

function heifMimeByName(filename: string | null | undefined): string | null {
    const ext = /\.([a-z]+)$/i.exec((filename ?? "").trim())?.[1];
    const key = ext?.toLowerCase() ?? "";
    return Object.hasOwn(HEIF_MIME_BY_EXT, key) ? HEIF_MIME_BY_EXT[key] : null;
}

/** True when an attachment is HEIF by its mimetype or filename: HEIC, or its
 *  H.264 sibling AVCI, still or sequence. */
export function isHeif(
    mimetype: string | null | undefined,
    filename?: string | null,
): boolean {
    return (
        HEIF_MIMES.has(bareMime(mimetype)) || heifMimeByName(filename) !== null
    );
}

let playsHevc: boolean | null = null;

function canPlayHevc(): boolean {
    playsHevc ??=
        typeof document !== "undefined" &&
        document
            .createElement("video")
            .canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') !== "";
    return playsHevc;
}

/**
 * True when an attachment is a HEIF image sequence (.avcs, .heics) this
 * browser can play as a video. One it can't play is shown as a still image.
 */
export function isPlayableHeifSequence(
    mimetype: string | null | undefined,
    filename?: string | null,
): boolean {
    const bare = bareMime(mimetype);
    const mime = HEIF_MIMES.has(bare) ? bare : heifMimeByName(filename);
    if (mime === "image/avcs") return true;
    return (
        (mime === "image/heic-sequence" || mime === "image/heif-sequence") &&
        canPlayHevc()
    );
}

/**
 * True when the image format should skip the homeserver's `/media/thumbnail`
 * endpoint (AVIF, JPEG XL, and HEIF/HEIC are generally unsupported by server
 * thumbnailers; SVG would be rasterized small).
 */
export function shouldSkipServerThumbnail(
    mimetype: string | null | undefined,
    filename?: string | null,
): boolean {
    return (
        isAvif(mimetype, filename) ||
        isJxl(mimetype, filename) ||
        isHeif(mimetype, filename) ||
        isSvg(mimetype, filename)
    );
}

/**
 * Best-effort `image/*` MIME hint for an attachment or upload, used to label
 * untyped blobs (e.g. `application/octet-stream` responses or OSes without a
 * `.avif`/`.jxl`/`.heic` MIME mapping) and to recognize image uploads by extension.
 */
export function imageMimeHint(
    mimetype: string | null | undefined,
    filename?: string | null,
): string | undefined {
    if (isSvg(mimetype, filename)) return SVG;
    const trimmed = (mimetype ?? "").trim();
    if (trimmed && bareMime(trimmed).startsWith("image/")) return trimmed;
    if (isAvif(mimetype, filename)) return "image/avif";
    if (isJxl(mimetype, filename)) return "image/jxl";
    return heifMimeByName(filename) ?? undefined;
}

/**
 * `blob` retyped by the rules above, for any media we wrap in an object URL
 * ourselves. Unencrypted homeserver media is just as sender-controlled as an
 * encrypted attachment: the server's response carries a sandbox CSP that keeps
 * an SVG inert, but a blob URL has no headers and belongs to our origin, so
 * the same allowlist and SVG sanitizing apply. `mimetype` defaults to the
 * blob's own (the response's Content-Type).
 */
export async function safeMediaBlob(
    blob: Blob,
    mimetype: string | null | undefined = blob.type,
): Promise<Blob> {
    if (isSvgMimeType(mimetype)) {
        const svg = await safeSvgBlob(await blob.arrayBuffer());
        if (svg) return svg;
    }
    const type = safeAttachmentMimeType(mimetype);
    // slice() re-types without copying the bytes.
    return type === blob.type ? blob : blob.slice(0, blob.size, type);
}

/**
 * What to preview a file the user picked from. An SVG from their own disk is as
 * likely to come from somebody else as a received one, and "Open image in new
 * tab" would open it as a document of our origin, so the preview is cleaned.
 * The file that gets sent is untouched.
 */
export async function previewBlobOf(file: File): Promise<Blob> {
    return isSvg(file.type, file.name) ? safeMediaBlob(file, SVG) : file;
}

/**
 * True for a MIME type that marks a body as text rather than media: JSON
 * (including `+json` types) and `text/*`. A homeserver or CDN error response
 * arrives as one of these with a 200-ish or 4xx status, so a media download
 * must refuse to save it instead of writing the error to disk as a file.
 */
export function isTextOrJsonMime(mimetype: string | null | undefined): boolean {
    const base = bareMime(mimetype);
    if (!base) return false;
    return (
        base.startsWith("text/") ||
        base === "application/json" ||
        base.endsWith("+json")
    );
}
