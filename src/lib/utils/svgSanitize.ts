/**
 * Makes a sender's SVG safe to show and to open. An `<img>` never loads what an
 * SVG links to, but an SVG opened as a document does, which tells the sender
 * who opened it. So nothing in the result may cause a network request: every
 * link is taken apart and written back only when it points inside the document
 * (`#id`) or is data embedded in it. Anything not recognised is removed.
 */

import DOMPurify from "dompurify";
import { isHeifBytes, maybeDecodeHeif } from "./heif";
import { isJxlBytes, maybeDecodeJxl } from "./jxl";

const SVG = "image/svg+xml";

/** How deep SVGs embedded in SVGs are followed; deeper ones are removed. */
const MAX_DEPTH = 4;
/** Most embedded pictures converted for one SVG. */
const MAX_CONVERSIONS = 64;

interface CleanContext {
    /** 0 for the SVG itself, 1 for one embedded in it, and so on. */
    depth: number;
    /** Embedded pictures not every browser shows, as canonical data URLs. */
    convertible: Set<string>;
    /** What to write in place of those already converted. */
    converted: ReadonlyMap<string, string>;
    /** Picture data held out of the text being read (see holdPictureData). */
    held: Map<string, string>;
}

// ── Large pictures ──────────────────────────────────────────────────────────

/** Embedded pictures with less data than this stay in the text. */
const HOLD_MIN_CHARS = 4096;
/** How much of a held picture stays, to tell its type (see cleanDataUrl). */
const HOLD_HEAD_CHARS = 88;
/** How base64 of a GIF, PNG, JPEG or WebP starts. */
const HELD_PICTURE =
    /^(?:R0lGOD[dl]|iVBORw0KGgo|\/9j\/|UklGR[A-Za-z0-9+/]{6}XRUJQ)/;

/** Index just past the base64 characters (without `=`) from `at` on. */
function base64End(text: string, at: number): number {
    let i = at;
    for (; i < text.length; i++) {
        const c = text.charCodeAt(i);
        const inSet =
            (c >= 97 && c <= 122) || // a-z
            (c >= 65 && c <= 90) || // A-Z
            (c >= 47 && c <= 57) || // / 0-9
            c === 43; // +
        if (!inSet) break;
    }
    return i;
}

/**
 * `text` with the bulk of each large embedded picture replaced by a short
 * random name, added to `held`. The XML parser spends 17 ms or more per MB on
 * such data, on the main thread, and nothing in it needs checking.
 *
 * Only an unbroken run of base64 characters that a quote or `)` ends is taken,
 * and its name is made of the same characters, so the text reads the same with
 * either. In particular the run can't end in the name of a CSS function
 * (`…/url` before a `(`, however that is written) that cleanCss would miss.
 */
function holdPictureData(text: string, held: Map<string, string>): string {
    const MARK = ";base64,";
    let out = "";
    let copied = 0;
    for (
        let at = text.indexOf(MARK);
        at >= 0;
        at = text.indexOf(MARK, at + MARK.length)
    ) {
        const start = at + MARK.length;
        if (!HELD_PICTURE.test(text.slice(start, start + 24))) continue;
        const end = base64End(text, start);
        if (end - start < HOLD_MIN_CHARS) continue;
        if (!/^={0,2}["')]/.test(text.slice(end, end + 3))) continue;
        const name = `zamHeld${crypto.getRandomValues(new Uint32Array(4)).join("x")}z`;
        held.set(name, text.slice(start + HOLD_HEAD_CHARS, end));
        out += text.slice(copied, start + HOLD_HEAD_CHARS) + name;
        copied = end;
    }
    return copied ? out + text.slice(copied) : text;
}

/** `text` with the data taken out by holdPictureData put back. */
function restorePictureData(
    text: string,
    held: ReadonlyMap<string, string>,
): string {
    if (!held.size) return text;
    return text.replace(/zamHeld[0-9x]+z/g, (name) => held.get(name) ?? name);
}

// ── Embedded data ───────────────────────────────────────────────────────────

function ascii(bytes: Uint8Array, at: number, length: number): string {
    return String.fromCharCode(...bytes.subarray(at, at + length));
}

/** The type of a picture by its first bytes, whatever its label says. */
function sniffImage(b: Uint8Array): string | null {
    if (ascii(b, 0, 4) === "\x89PNG") return "image/png";
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
    if (/^GIF8[79]a/.test(ascii(b, 0, 6))) return "image/gif";
    if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP")
        return "image/webp";
    if (isJxlBytes(b)) return "image/jxl";
    if (isHeifBytes(b)) return "image/heic";
    if (ascii(b, 4, 4) === "ftyp" && /avi[fs]/.test(ascii(b, 8, 56)))
        return "image/avif";
    if (/^(?:II\*\0|MM\0\*)/.test(ascii(b, 0, 4))) return "image/tiff";
    if (/^\0\0[\x01\x02]\0/.test(ascii(b, 0, 4))) return "image/x-icon";
    if (ascii(b, 0, 2) === "BM") return "image/bmp";
    return null;
}

const FONT_TYPE =
    /^(?:font\/|application\/(?:x-)?font-|application\/vnd\.ms-(?:opentype|fontobject)$)/;
const FONT_BYTES = /^(?:wOFF|wOF2|OTTO|true|ttcf|\0\x01\0\0)/;

function bytesOfBase64(base64: string): Uint8Array {
    const bin = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

function base64Of(bytes: Uint8Array): string {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
}

function percentDecode(text: string): Uint8Array {
    const raw = new TextEncoder().encode(text);
    const out = new Uint8Array(raw.length);
    let n = 0;
    for (let i = 0; i < raw.length; i++) {
        const hex = raw[i] === 0x25 ? ascii(raw, i + 1, 2) : "";
        if (/^[0-9a-f]{2}$/i.test(hex)) {
            out[n++] = parseInt(hex, 16);
            i += 2;
        } else out[n++] = raw[i];
    }
    return out.subarray(0, n);
}

/**
 * `url` rebuilt as `data:<type>;base64,<data>` when it embeds a picture (or a
 * font, where `fonts`), typed by its bytes; null for anything else. An embedded
 * SVG is itself cleaned. The result holds no quote, space or backslash, so it
 * can be put back in an attribute or in CSS as it is.
 */
function cleanDataUrl(
    url: string,
    fonts: boolean,
    ctx: CleanContext,
): string | null {
    const comma = url.indexOf(",");
    const head = url.slice(0, comma).trim();
    if (comma < 0 || !/^data:/i.test(head)) return null;
    const label = head.slice(5).split(";")[0].trim().toLowerCase();

    let payload = url.slice(comma + 1);
    // Which part of an embedded SVG is meant, as in url(data:…#filter).
    let fragment = "";
    const hash = payload.lastIndexOf("#");
    if (hash >= 0 && /^#[\w.-]+\s*$/.test(payload.slice(hash, hash + 200))) {
        fragment = payload.slice(hash).trim();
        payload = payload.slice(0, hash);
    }

    let bytes: Uint8Array | null = null;
    let base64: string;
    try {
        if (/;\s*base64$/i.test(head)) {
            base64 = payload;
            if (base64.includes("%"))
                base64 = new TextDecoder().decode(percentDecode(base64));
            base64 = base64.replace(/\s+/g, "");
            if (/[^A-Za-z0-9+/=_-]/.test(base64)) return null;
        } else {
            bytes = percentDecode(payload);
            base64 = base64Of(bytes);
        }
        // Enough to recognise the type without decoding a large picture.
        const start = bytes ?? bytesOfBase64(base64.slice(0, 88));

        const isFont = FONT_TYPE.test(label);
        const image = isFont ? null : sniffImage(start);
        if (image) {
            const clean = `data:${image};base64,${base64}`;
            if (image === "image/jxl" || image === "image/heic") {
                ctx.convertible.add(clean);
                return ctx.converted.get(clean) ?? clean;
            }
            return clean;
        }
        if (isFont || FONT_BYTES.test(ascii(start, 0, 4))) {
            if (!fonts) return null;
            const type = /^[\w.+/-]+$/.test(label) ? label : "";
            return `data:${isFont && type ? type : "font/sfnt"};base64,${base64}`;
        }

        // Neither: an SVG, or a picture of a type not known here.
        const text = new TextDecoder().decode(bytes ?? bytesOfBase64(base64));
        if (/<(?:[\w-]+:)?svg[\s>/]/i.test(text)) {
            if (ctx.depth >= MAX_DEPTH) return null;
            const svg = cleanSvg(text, { ...ctx, depth: ctx.depth + 1 });
            if (svg === null) return null;
            const data = base64Of(new TextEncoder().encode(svg));
            return `data:${SVG};base64,${data}${fragment}`;
        }
        return /^image\/[\w.-]+$/.test(label)
            ? `data:${label};base64,${base64}`
            : null;
    } catch {
        return null;
    }
}

// ── CSS ─────────────────────────────────────────────────────────────────────

/**
 * `css` with escaped letters written plainly, which means the same: `\75rl(` is
 * `url(` to a browser, and has to be to the checks below too.
 */
function plainLetters(css: string): string {
    if (!css.includes("\\")) return css;
    return css.replace(
        /\\(?:([0-9a-f]{1,6})(?:\r\n|[ \t\r\n\f])?|([g-z])|[\s\S])/gi,
        (all, hex?: string, letter?: string) => {
            if (letter) return letter;
            if (!hex) return all;
            const code = parseInt(hex, 16);
            const char = code < 128 ? String.fromCharCode(code) : "";
            return /[a-z]/i.test(char) ? char : all;
        },
    );
}

/** Everything in CSS that can name something to load. */
const LOADS = /@import|(?:url|src|image-set|image|cross-fade)\(/gi;

/** As above, except the forms cleanCss writes itself. */
const LOADS_UNCLEAN =
    /@import|(?:src|image-set|image|cross-fade)\(|url\((?!"data:[\w.+-]+\/[\w.+-]+;base64,|"?#)/i;

/** Index just past the quoted string at `at`. One that never closes ends at a
 *  line break or the end of the text, as it does for a browser. */
function stringEnd(css: string, at: number): number {
    for (let i = at + 1; i < css.length; i++) {
        if (css[i] === "\\") i++;
        else if (css[i] === css[at]) return i + 1;
        else if (/[\n\r\f]/.test(css[i])) return i;
    }
    return css.length;
}

/** Index just past the `)` that closes the function whose arguments start at `at`. */
function argsEnd(css: string, at: number): number {
    let open = 1;
    for (let i = at; i < css.length; i++) {
        const c = css[i];
        if (c === "\\") i++;
        else if (c === '"' || c === "'") i = stringEnd(css, i) - 1;
        else if (c === "(") open++;
        else if (c === ")" && --open === 0) return i + 1;
    }
    return css.length;
}

/** The target of the `url(` whose argument starts at `at`, and where it ends. */
function readUrl(css: string, at: number): { url: string; end: number } {
    let i = at;
    while (/\s/.test(css[i] ?? "")) i++;
    let url: string;
    let end: number;
    if (css[i] === '"' || css[i] === "'") {
        const close = stringEnd(css, i);
        url = css.slice(i + 1, css[close - 1] === css[i] ? close - 1 : close);
        end = argsEnd(css, close);
    } else {
        end = i;
        while (end < css.length && css[end] !== ")")
            end += css[end] === "\\" ? 2 : 1;
        url = css.slice(i, end).trim();
        end++;
    }
    url = url.replace(
        /\\(?:([0-9a-f]{1,6})(?:\r\n|[ \t\r\n\f])?|(\r\n|[\s\S]))/gi,
        (_all, hex?: string, char?: string) => {
            if (hex) {
                const code = parseInt(hex, 16);
                return code && code <= 0x10ffff
                    ? String.fromCodePoint(code)
                    : "";
            }
            return /[\r\n\f]/.test(char!) ? "" : char!;
        },
    );
    return { url, end: Math.min(end, css.length) };
}

/** `css` (a stylesheet, a `style`, or one property's value) with everything it
 *  would load removed, except embedded pictures and fonts. */
function cleanCss(css: string, ctx: CleanContext): string {
    const text = plainLetters(css);
    let out = "";
    let at = 0;
    LOADS.lastIndex = 0;
    const found: { index: number; what: string }[] = [];
    for (let m = LOADS.exec(text); m; m = LOADS.exec(text))
        found.push({ index: m.index, what: m[0].toLowerCase() });
    for (const { index, what } of found) {
        // Inside something already read or removed.
        if (index < at) continue;
        out += text.slice(at, index);
        at = index + what.length;
        if (what === "@import") {
            while (at < text.length && !/[;{}]/.test(text[at])) {
                if (/["']/.test(text[at])) at = stringEnd(text, at);
                else if (text[at] === "(") at = argsEnd(text, at + 1);
                else at++;
            }
            if (text[at] === ";") at++;
            out += "@removed;";
        } else if (what === "url(") {
            const { url, end } = readUrl(text, at);
            at = end;
            if (/^#[^\s"'()\\]*$/.test(url)) out += `url(${url})`;
            else if (/^#[^"\\\r\n\f]*$/.test(url)) out += `url("${url}")`;
            else {
                const data = cleanDataUrl(url, true, ctx);
                out += data ? `url("${data}")` : "none";
            }
        } else {
            at = argsEnd(text, at);
            out += "none";
        }
    }
    out += text.slice(at);
    // Should anything have slipped past the reading above, keep none of it.
    return LOADS_UNCLEAN.test(plainLetters(out)) ? "" : out;
}

/** Whether `value` holds CSS that could load something. */
function mayLoad(value: string): boolean {
    LOADS.lastIndex = 0;
    return LOADS.test(plainLetters(value));
}

// ── Markup ──────────────────────────────────────────────────────────────────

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

/** The context of the clean in progress. Cleaning is synchronous, and one that
 *  starts another (an embedded SVG) puts its own back afterwards. */
let current: CleanContext;

/** One per depth: DOMPurify keeps state while it runs. */
const purifiers: ReturnType<typeof DOMPurify>[] = [];

/**
 * A DOMPurify instance of our own. The default export is shared with
 * sanitizeHtml.ts, whose global hooks drop every attribute not on its
 * message-HTML allowlist, which left every SVG blank once a formatted message
 * had been rendered.
 */
function svgPurifier(depth: number): ReturnType<typeof DOMPurify> {
    if (purifiers[depth]) return purifiers[depth];
    const purifier = DOMPurify(window);
    purifiers[depth] = purifier;
    // <style> text isn't an attribute. Cleaned first: DOMPurify removes a
    // stylesheet that holds markup, such as an SVG embedded as plain text.
    purifier.addHook("beforeSanitizeElements", (node) => {
        if (node.nodeName.toLowerCase() !== "style") return;
        node.textContent = cleanCss(node.textContent ?? "", current);
    });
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
        if (/^(?:.*:)?href$/i.test(data.attrName)) {
            const value = data.attrValue.trim();
            if (value.startsWith("#")) return;
            const clean = /^(?:image|feimage)$/i.test(node.nodeName)
                ? cleanDataUrl(value, false, current)
                : null;
            if (clean) data.attrValue = clean;
            else data.keepAttr = false;
            return;
        }
        // Any attribute, as many of them take CSS (fill, mask, style, values).
        if (mayLoad(data.attrValue))
            data.attrValue = cleanCss(data.attrValue, current);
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

/** The SVG in `text` cleaned, or null when it holds none. */
function cleanSvg(text: string, ctx: CleanContext): string | null {
    const root = svgRoot(holdPictureData(text, ctx.held));
    if (!root) return null;
    const outer = current;
    current = ctx;
    try {
        svgPurifier(ctx.depth).sanitize(root, {
            IN_PLACE: true,
            USE_PROFILES: { svg: true, svgFilters: true },
            ADD_TAGS: [...ANIMATION_TAGS, ...EXTRA_SVG_TAGS],
            ADD_ATTR: [...ANIMATION_ATTRS],
            ADD_DATA_URI_TAGS: ["feimage"],
        });
    } finally {
        current = outer;
    }
    // A root read from HTML may use `xlink:` attributes it never declared.
    if (
        root.hasAttributeNS(XLINK_NS, "href") &&
        !root.hasAttributeNS(XMLNS_NS, "xlink")
    )
        root.setAttributeNS(XMLNS_NS, "xmlns:xlink", XLINK_NS);
    // Here for an embedded SVG too: its text is about to become base64, where
    // the names could no longer be found.
    return restorePictureData(
        new XMLSerializer().serializeToString(root),
        ctx.held,
    );
}

/**
 * An SVG made safe to keep its real type. safeAttachmentMimeType turns SVG into
 * octet-stream, which an `<img>` won't render at all, so an E2EE SVG showed as
 * a broken image. Instead the markup is parsed (see svgRoot) and run through
 * DOMPurify's SVG profile (no `<script>`, no `on*` handlers, no `javascript:`
 * links, no `<foreignObject>`) with every link checked, so the `image/svg+xml`
 * blob runs and fetches nothing even if its URL is opened in a tab of our
 * origin. Null when the bytes hold no `<svg>` at all; the caller then keeps the
 * octet-stream blob.
 */
export function sanitizedSvgBlob(
    bytes: ArrayBuffer | Uint8Array,
    converted: ReadonlyMap<string, string> = new Map(),
    convertible: Set<string> = new Set(),
): Blob | null {
    const svg = cleanSvg(new TextDecoder().decode(bytes), {
        depth: 0,
        convertible,
        converted,
        held: new Map(),
    });
    return svg === null ? null : new Blob([svg], { type: SVG });
}

/**
 * sanitizedSvgBlob, with embedded JPEG XL and HEIC pictures converted where the
 * browser can't show them. An SVG in an `<img>` leaves such a picture blank and
 * reports no error, so this can't wait for one.
 */
export async function safeSvgBlob(bytes: ArrayBuffer): Promise<Blob | null> {
    const convertible = new Set<string>();
    const svg = sanitizedSvgBlob(bytes, undefined, convertible);
    const converted = new Map<string, string>();
    for (const url of [...convertible].slice(0, MAX_CONVERSIONS)) {
        try {
            const [head, base64] = url.split(",");
            const picture = new Blob([bytesOfBase64(base64) as BlobPart], {
                type: head.slice(5).split(";")[0],
            });
            const shown =
                (await maybeDecodeJxl(picture)) ??
                (await maybeDecodeHeif(picture));
            if (!shown) continue;
            const data = base64Of(new Uint8Array(await shown.arrayBuffer()));
            converted.set(url, `data:${shown.type};base64,${data}`);
        } catch {
            // That picture stays blank; the rest still shows.
        }
    }
    return converted.size ? sanitizedSvgBlob(bytes, converted) : svg;
}
