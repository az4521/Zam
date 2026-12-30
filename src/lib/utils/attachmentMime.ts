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

import DOMPurify from "dompurify";
import { maybeDecodeJxl } from "./jxl";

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
 * SVG `m.file` shows as an image. Everything else keeps its own msgtype.
 */
export function displayMsgtype(
    msgtype: unknown,
    mimetype: unknown,
    filename: unknown,
): string {
    const type = typeof msgtype === "string" ? msgtype : "";
    if (
        type === "m.file" &&
        isSvg(
            typeof mimetype === "string" ? mimetype : null,
            typeof filename === "string" ? filename : null,
        )
    )
        return "m.image";
    return type;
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
]);

/** True when an attachment is HEIF/HEIC by its mimetype or `.heic`/`.heif`/`.hif` filename. */
export function isHeif(
    mimetype: string | null | undefined,
    filename?: string | null,
): boolean {
    return (
        HEIF_MIMES.has(bareMime(mimetype)) ||
        /\.(heic|heif|hif)$/i.test((filename ?? "").trim())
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
    if (isHeif(mimetype, filename)) {
        return /\.heic$/i.test((filename ?? "").trim())
            ? "image/heic"
            : "image/heif";
    }
    return undefined;
}

/** SMIL animation tags and values. DOMPurify's `svg` profile blocks `<animate>`,
 *  `<set>`, and `from`/`to`/`by`/`values`/`calcMode` because animating `href`,
 *  `xlink:href`, `style`, `src`, `xml:*`, or `on*` could inject scripts or
 *  external fetches; svgPurifier keeps them for harmless attributes so animated
 *  SVGs keep moving. */
const ANIMATION_TAGS = ["animate", "set"] as const;
/** `<use>` is off DOMPurify's SVG profile because it can pull in an external
 *  document; the href hook below keeps only same-document `#id` references,
 *  so it is safe here, and SVGs that draw repeated shapes (sprites, icons)
 *  rendered those shapes blank without it. */
const EXTRA_SVG_TAGS = ["use"] as const;
const ANIMATION_ELEMENT_NAMES = new Set([
    "animate",
    "set",
    "animatecolor",
    "animatemotion",
    "animatetransform",
]);
const ANIMATION_VALUES = new Set(["from", "to", "by", "values"]);
const ANIMATION_ATTRS = [...ANIMATION_VALUES, "calcMode"];

function isUnsafeAnimationTarget(target: string): boolean {
    const name = target.trim().toLowerCase();
    if (!name) return false;
    return (
        name.includes(":") ||
        name === "href" ||
        name === "style" ||
        name === "src" ||
        name.startsWith("on")
    );
}

function hasUnsafeAnimationTarget(el: Element): boolean {
    for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        if (
            attr.name.toLowerCase() === "attributename" &&
            isUnsafeAnimationTarget(attr.value)
        ) {
            return true;
        }
    }
    return false;
}

/** Embedded pictures and fonts, by the start of their `data:` URL. They fetch
 *  nothing and can't run script. */
const DATA_IMAGE_SRC = "data:image/(?:png|jpe?g|gif|webp|avif|jxl)[;,]";
const DATA_FONT_SRC =
    "data:(?:font/|application/(?:x-)?font-|application/(?:x-font-|vnd\\.ms-(?:opentype|fontobject)|octet-stream))";
const SAFE_IMAGE_HREF = new RegExp(`^\\s*(?:#|${DATA_IMAGE_SRC})`, "i");

/** A CSS `url(...)` that points anywhere but the same document (`url(#id)`) or
 *  an embedded picture or font. */
const EXTERNAL_URL_SRC = String.raw`url\((?!\s*['"]?\s*(?:#|${DATA_IMAGE_SRC}|${DATA_FONT_SRC}))\s*[^\s)]`;
const EXTERNAL_URL = new RegExp(EXTERNAL_URL_SRC, "i");
const EXTERNAL_URL_GLOBAL = new RegExp(EXTERNAL_URL_SRC + "[^)]*\\)?", "gi");

let purifier: ReturnType<typeof DOMPurify> | null = null;

/**
 * A DOMPurify instance of our own. The default export is shared with
 * sanitizeHtml.ts, whose global hooks drop every attribute not on its
 * message-HTML allowlist, which left every SVG blank once a formatted message
 * had been rendered.
 */
function svgPurifier(): ReturnType<typeof DOMPurify> {
    if (purifier) return purifier;
    purifier = DOMPurify(window);
    purifier.addHook("beforeSanitizeAttributes", (node) => {
        if (
            node.nodeType === 1 &&
            ANIMATION_ELEMENT_NAMES.has(node.nodeName.toLowerCase()) &&
            hasUnsafeAnimationTarget(node as Element)
        ) {
            node.parentNode?.removeChild(node);
        }
    });
    purifier.addHook("uponSanitizeAttribute", (node, data) => {
        // An SVG opened as a document (blob URL in a tab) fetches whatever it
        // references, which tells the sender who opened it. Keep only
        // same-document references and embedded raster data.
        if (
            /^(?:xlink:)?href$/i.test(data.attrName) &&
            !(
                node.nodeName.toLowerCase() === "use"
                    ? /^\s*#/
                    : SAFE_IMAGE_HREF
            ).test(data.attrValue)
        ) {
            data.keepAttr = false;
            return;
        }
        if (EXTERNAL_URL.test(data.attrValue)) {
            data.keepAttr = false;
            return;
        }
        if (
            data.attrName === "attributename" &&
            isUnsafeAnimationTarget(data.attrValue)
        ) {
            data.keepAttr = false;
            return;
        }
        if (
            ANIMATION_VALUES.has(data.attrName) &&
            hasUnsafeAnimationTarget(node as Element)
        ) {
            data.keepAttr = false;
        }
    });
    // <style> text isn't an attribute: strip imports and external url()s.
    purifier.addHook("afterSanitizeElements", (node) => {
        if (node.nodeName.toLowerCase() !== "style") return;
        node.textContent = (node.textContent ?? "")
            .replace(/@import[^;]*;?/gi, "")
            .replace(EXTERNAL_URL_GLOBAL, "none");
    });
    return purifier;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";
const XMLNS_NS = "http://www.w3.org/2000/xmlns/";

/**
 * The `<svg>` root of `text`, or null if there isn't one. Strict XML first: a
 * well-formed document with an SVG-namespaced root. Otherwise the text is
 * re-read as HTML, which accepts what XML rejects (`&nbsp;`, a bare `&`) and
 * puts an `<svg>` in the SVG namespace even when the file never declared
 * `xmlns`. An `image/svg+xml` document with a null-namespace root renders
 * nothing, so that case takes the HTML path too.
 */
function svgRoot(text: string): Element | null {
    const xml = new DOMParser().parseFromString(text, SVG);
    const root = xml.documentElement;
    if (
        root?.localName === "svg" &&
        root.namespaceURI === SVG_NS &&
        !xml.getElementsByTagName("parsererror").length
    )
        return root;
    return new DOMParser()
        .parseFromString(text, "text/html")
        .querySelector("svg");
}

/**
 * An encrypted SVG made safe to keep its real type. safeAttachmentMimeType
 * turns SVG into octet-stream, which an `<img>` won't render at all, so an
 * E2EE SVG showed as a broken image. Instead the markup is parsed (see
 * svgRoot) and run through DOMPurify's SVG profile (no `<script>`, no `on*`
 * handlers, no `javascript:` links, no `<foreignObject>`), so the
 * `image/svg+xml` blob stays inert even if its URL is opened in a tab of our
 * origin. Null when the bytes hold no `<svg>` at all; the caller then keeps the
 * octet-stream blob.
 */
export function sanitizedSvgBlob(bytes: ArrayBuffer | Uint8Array): Blob | null {
    const text = new TextDecoder().decode(bytes);
    const root = svgRoot(text);
    if (!root) return null;
    svgPurifier().sanitize(root, {
        IN_PLACE: true,
        USE_PROFILES: { svg: true, svgFilters: true },
        ADD_TAGS: [...ANIMATION_TAGS, ...EXTRA_SVG_TAGS],
        ADD_ATTR: [...ANIMATION_ATTRS],
    });
    // A root read from HTML may use `xlink:` attributes it never declared.
    if (
        root.hasAttributeNS(XLINK_NS, "href") &&
        !root.hasAttributeNS(XMLNS_NS, "xlink")
    )
        root.setAttributeNS(XMLNS_NS, "xmlns:xlink", XLINK_NS);
    return new Blob([new XMLSerializer().serializeToString(root)], {
        type: SVG,
    });
}

/**
 * `svg` with the JPEG XL pictures embedded in it turned into PNG, where the
 * browser can't decode JPEG XL itself. An SVG shown in an `<img>` leaves such a
 * picture blank and reports no error, so this can't wait for one.
 */
async function decodeSvgJxl(svg: Blob): Promise<Blob> {
    const text = await svg.text();
    if (!/data:image\/jxl/i.test(text)) return svg;
    const doc = new DOMParser().parseFromString(text, SVG);
    let changed = false;
    for (const el of doc.querySelectorAll("image, feImage")) {
        for (const attr of [...el.attributes]) {
            if (
                attr.localName !== "href" ||
                !/^\s*data:image\/jxl/i.test(attr.value)
            )
                continue;
            try {
                const jxl = await (await fetch(attr.value.trim())).blob();
                const png = await maybeDecodeJxl(jxl);
                if (!png) continue;
                attr.value = await dataUrlOf(png);
                changed = true;
            } catch {
                // That picture stays blank; the rest still shows.
            }
        }
    }
    if (!changed) return svg;
    return new Blob([new XMLSerializer().serializeToString(doc)], {
        type: SVG,
    });
}

function dataUrlOf(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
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
        const svg = sanitizedSvgBlob(await blob.arrayBuffer());
        if (svg) return decodeSvgJxl(svg);
    }
    const type = safeAttachmentMimeType(mimetype);
    // slice() re-types without copying the bytes.
    return type === blob.type ? blob : blob.slice(0, blob.size, type);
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
