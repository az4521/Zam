import { deflateSync, inflateSync } from "fflate";
import { sanitizeThemeColors, type ThemeColors } from "./themePalette";
import type { ThemeBase } from "./themePreset";
import { sanitizeThemeFont, type ThemeFont } from "./themeFont";
import { sanitizeThemeCss } from "./themeCss";

export interface SharedPreset {
    name?: string;
    base: ThemeBase;
    colors: ThemeColors;
    /** Optional font, as the sharer's mxc. The importer copies it to its own
     *  homeserver (see utils/themeCodeApply). */
    font?: ThemeFont;
    /** Optional custom CSS. Sanitised on encode and decode: links, imports
     *  and external resources are removed. */
    css?: string;
}

/** Prefix of every theme code, both formats. */
export const THEME_CODE_PREFIX_V1 = "zam-theme:";
/** Prefix of the current format: raw deflate with THEME_DICT_V1, base64url. */
export const THEME_CODE_PREFIX_V2 = "zam-theme:2.";

/** Largest inflated payload accepted. Stops a zip bomb: inflation writes into
 *  a fixed buffer of this size, so it never grows past it. */
const MAX_INFLATED_BYTES = 96 * 1024;
/** Longest code accepted (characters). Bounds the work done on untrusted text. */
const MAX_CODE_CHARS = 100_000;

/*
 * THEME_DICT_V1: the deflate preset dictionary for format v2.
 *
 * FROZEN FOREVER. Old v2 codes in chat history only decode with exactly these
 * bytes. Never edit, reorder or trim this string. To change it, add a
 * THEME_DICT_V2 and a new prefix ("zam-theme:3.") and keep this one for "2.".
 *
 * A deflate dictionary is a window the compressor may copy from, and the
 * decompressor is given the same bytes first. Matches near the end of the
 * dictionary are cheapest, so the most frequent strings come LAST.
 */
const THEME_DICT_V1 = [
    '@font-face{font-family:"";src:url(data:font/woff2;base64,',
    "url(data:image/svg+xml;utf8,url(data:image/webp;base64,",
    "url(data:image/gif;base64,url(data:image/jpeg;base64,",
    "@supports (@container @layer @keyframes @starting-style ",
    "text-decoration: letter-spacing: line-height: font-weight: ",
    "font-size: font-family: box-shadow: border-radius: transition: ",
    "animation: cursor:pointer opacity: z-index: position:absolute ",
    "display:none display:flex display:block overflow:hidden ",
    "transparent !important rgba( var(--zam- --zam-accent-rgb ",
    "background-color: border: 1px solid border-color: padding: ",
    "margin: margin-top: width: height: max-width: max-height: ",
    "color: background: px :root{ mxc://matrix.org/",
    '{"n":"',
    '","b":"',
    '"b":"dark"',
    '"b":"light"',
    '"b":"amoled"',
    '"c":{"',
    '"},"s":"',
    '"f":{"mxc":"',
    '","name":"',
    '"accent":"#',
    '"background":"#',
    '"backgroundSecondary":"#',
    '"backgroundTertiary":"#',
    '"backgroundHover":"#',
    '"backgroundSelected":"#',
    '"textPrimary":"#',
    '"textSecondary":"#',
    '"textMuted":"#',
    '"danger":"#',
    '"positive":"#',
    '"mention":"#',
    '"link":"#',
    '"warning":"#',
    '"online":"#',
    '"idle":"#',
    '"dnd":"#',
    '"offline":"#',
    '"divider":"#',
    '"spoilerBackground":"#',
    '"ownBubbleBackground":"#',
].join("");

const THEME_DICT_BYTES = new TextEncoder().encode(THEME_DICT_V1);

const B64URL =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function bytesToBase64Url(bytes: Uint8Array): string {
    let out = "";
    const n = bytes.length;
    for (let i = 0; i < n; i += 3) {
        const b0 = bytes[i];
        const b1 = i + 1 < n ? bytes[i + 1] : 0;
        const b2 = i + 2 < n ? bytes[i + 2] : 0;
        const v = (b0 << 16) | (b1 << 8) | b2;
        out += B64URL[(v >> 18) & 63] + B64URL[(v >> 12) & 63];
        if (i + 1 < n) out += B64URL[(v >> 6) & 63];
        if (i + 2 < n) out += B64URL[v & 63];
    }
    return out;
}

/** Unpadded base64url to bytes, or null on a bad character or length. */
function base64UrlToBytes(s: string): Uint8Array | null {
    if (s.length % 4 === 1) return null;
    const out = new Uint8Array(Math.floor((s.length * 3) / 4));
    let acc = 0;
    let bits = 0;
    let o = 0;
    for (let i = 0; i < s.length; i++) {
        const v = B64URL.indexOf(s[i]);
        if (v < 0) return null;
        acc = ((acc << 6) | v) & 0xffff;
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            out[o++] = (acc >> bits) & 0xff;
        }
    }
    return out.subarray(0, o);
}

function toBase64(s: string): string {
    const bytes = new TextEncoder().encode(s);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
}

function fromBase64(b64: string): string {
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
}

/**
 * Encode a shared theme as a v2 code. The payload is compact JSON with short
 * keys (n name, b base, c colours, f font, s css); empty fields are omitted
 * except the base. A font's `sourceMxc` is never sent.
 */
export function encodeThemePreset(preset: SharedPreset): string {
    const font = sanitizeThemeFont(preset.font);
    const css = sanitizeThemeCss(preset.css);
    const payload = {
        ...(preset.name ? { n: preset.name } : {}),
        b: preset.base,
        c: preset.colors,
        ...(font ? { f: font } : {}),
        ...(css ? { s: css } : {}),
    };
    const json = new TextEncoder().encode(JSON.stringify(payload));
    const packed = deflateSync(json, {
        level: 9,
        mem: 12,
        dictionary: THEME_DICT_BYTES,
    });
    return THEME_CODE_PREFIX_V2 + bytesToBase64Url(packed);
}

/** The fields shared by both formats, after their keys are mapped. */
interface RawPreset {
    name: unknown;
    base: unknown;
    colors: unknown;
    font: unknown;
    css: unknown;
}

/** Sanitise decoded fields into a preset, or null when none is a theme. */
function buildPreset(raw: RawPreset): SharedPreset | null {
    const colors = sanitizeThemeColors(raw.colors);

    const name = typeof raw.name === "string" ? raw.name : undefined;

    // Default missing or invalid base to "dark"
    let base: ThemeBase = "dark";
    if (
        typeof raw.base === "string" &&
        ["dark", "light", "amoled"].includes(raw.base)
    ) {
        base = raw.base as ThemeBase;
    }

    // A malformed font or CSS block is dropped; the colours still come through.
    const font = sanitizeThemeFont(raw.font);
    const css = sanitizeThemeCss(raw.css);

    // A theme may change no colours (only the base, a font, or CSS): the
    // encoder always writes the base, so an explicit valid base, a font or
    // CSS is enough. A payload with none of these is not a theme.
    const explicitBase =
        typeof raw.base === "string" &&
        ["dark", "light", "amoled"].includes(raw.base);
    if (Object.keys(colors).length === 0 && !font && !css && !explicitBase) {
        return null;
    }

    const out: SharedPreset = name ? { name, base, colors } : { base, colors };
    if (font) out.font = font;
    if (css) out.css = css;
    return out;
}

function isObject(v: unknown): v is Record<string, unknown> {
    return !!v && typeof v === "object" && !Array.isArray(v);
}

/**
 * Sanitise a plain theme object (a repo theme file, `{ name, base, colors,
 * css }`) with the same rules as a share code. Unlike a share code, the base
 * is required and a font is never read: a repo theme cannot bring a font from
 * someone else's server. Returns null when the object is not a theme.
 */
export function sanitizeSharedPresetObject(
    value: unknown,
): SharedPreset | null {
    if (!isObject(value)) return null;
    const base = value.base;
    if (
        typeof base !== "string" ||
        !["dark", "light", "amoled"].includes(base)
    ) {
        return null;
    }
    return buildPreset({
        name: value.name,
        base,
        colors: value.colors,
        font: undefined,
        css: value.css,
    });
}

/** v2: inflate with the fixed buffer, so a bomb is cut off at the cap. */
function decodeV2(body: string): SharedPreset | null {
    if (body.length === 0 || body.length > MAX_CODE_CHARS) return null;
    const packed = base64UrlToBytes(body);
    if (!packed) return null;
    let raw: Uint8Array;
    try {
        raw = inflateSync(packed, {
            out: new Uint8Array(MAX_INFLATED_BYTES),
            dictionary: THEME_DICT_BYTES,
        });
    } catch {
        return null;
    }
    // A result that fills the buffer was cut short, so it is over the cap.
    if (raw.length >= MAX_INFLATED_BYTES) return null;
    const parsed: unknown = JSON.parse(new TextDecoder().decode(raw));
    if (!isObject(parsed)) return null;
    return buildPreset({
        name: parsed.n,
        base: parsed.b,
        colors: parsed.c,
        font: parsed.f,
        css: parsed.s,
    });
}

/** v1 (legacy): base64 of the JSON payload. Still decoded, never emitted. */
function decodeV1(body: string): SharedPreset | null {
    const json = fromBase64(body);
    const parsed: unknown = JSON.parse(json);
    if (!isObject(parsed)) return null;
    return buildPreset({
        name: parsed.name,
        base: parsed.base,
        colors: parsed.colors,
        font: parsed.font,
        css: parsed.css,
    });
}

export function decodeThemePreset(input: string): SharedPreset | null {
    const s = input.trim();

    if (!s.startsWith(THEME_CODE_PREFIX_V1)) {
        return null;
    }

    try {
        if (s.startsWith(THEME_CODE_PREFIX_V2)) {
            return decodeV2(s.slice(THEME_CODE_PREFIX_V2.length));
        }
        return decodeV1(s.slice(THEME_CODE_PREFIX_V1.length));
    } catch {
        return null;
    }
}
