/**
 * Low-res stand-ins painted behind an `<img>` until its own src loads.
 *
 * They go on the element as CSS background layers rather than as extra
 * `<img>`s, so they share its box, rounding and (in the lightbox) its
 * zoom/pan transform, and need no layering of their own. The `<img>`'s pixels
 * paint over its background, so the real image simply covers them once it
 * decodes; the caller drops them then so a transparent image doesn't show the
 * stand-in through.
 */

import { isMediaPreviewUrl } from "./mediaPreviewFormat";

/**
 * Only URLs we produced ourselves: homeserver media, a decrypted blob, or a
 * kept preview's BMP data URI (utils/mediaPreviewFormat; base64, so
 * nothing to escape).
 */
function cssUrl(url: string): string | null {
    if (isMediaPreviewUrl(url)) return `url("${url}")`;
    let scheme: string;
    try {
        scheme = new URL(url).protocol;
    } catch {
        return null;
    }
    if (scheme !== "https:" && scheme !== "http:" && scheme !== "blob:")
        return null;
    // A CSS string: escape what could end it or the declaration.
    const escaped = url.replace(/[\\"\n\r\f]/g, (c) =>
        c === "\\" || c === '"'
            ? `\\${c}`
            : `\\${c.charCodeAt(0).toString(16)} `,
    );
    return `url("${escaped}")`;
}

/**
 * Inline style for placeholder layers, best first (the first layer paints on
 * top, so a sharper one covers a blurrier one once it arrives). Missing or
 * unusable URLs are skipped; `""` when nothing is left.
 */
export function placeholderStyle(
    urls: readonly (string | null | undefined)[],
): string {
    const layers = urls
        .filter((u): u is string => !!u)
        .map(cssUrl)
        .filter((u): u is string => u !== null);
    if (layers.length === 0) return "";
    return (
        `background-image: ${layers.join(", ")}; ` +
        "background-size: 100% 100%; background-repeat: no-repeat;"
    );
}

/**
 * The viewer's stand-ins with the event's blurhash below them. The blur is
 * opaque and would show through a transparent thumbnail, so it stays out when
 * there is one (an address other than `original`, the file the viewer waits
 * for), unless `mimetype` says that the image is a JPEG.
 */
export function withBlurhash(
    standIns: readonly (string | null)[],
    original: string | null,
    blurhash: string | null,
    mimetype: unknown,
): (string | null)[] {
    return mimetype !== "image/jpeg" &&
        standIns.some((url) => url && url !== original)
        ? [...standIns]
        : [...standIns, blurhash];
}

/** Longest side from which a sender thumbnail looks sharp in a tile. */
const SHARP_THUMB_EDGE = 600;

/**
 * Whether the sender's thumbnail (`info.thumbnail_info`, untrusted) is sharp
 * enough that a coarse partial picture would be worse than leaving it up.
 */
export function hasSharpSenderThumb(info: unknown): boolean {
    const thumb = (info as { thumbnail_info?: unknown } | null | undefined)
        ?.thumbnail_info as { w?: unknown; h?: unknown } | null | undefined;
    return [thumb?.w, thumb?.h].some(
        (side) =>
            typeof side === "number" &&
            Number.isFinite(side) &&
            side >= SHARP_THUMB_EDGE,
    );
}
