// Custom theme fonts: the data model, strict sanitizing, file checks and the
// FontFace lifecycle for the active preset's font.
//
// A theme font is an mxc URI on the user's homeserver plus a display name and
// a mimetype. Everything here that reads untrusted input (sanitizeThemeFont,
// the share-code decoder, the preset wire format) is pure and unit-tested.
// FontFace and document.fonts calls are DOM-guarded and live-verified only.
//
// The font is registered from an ArrayBuffer (the FontFace binary constructor),
// never from a URL, so the production CSP `font-src` does not apply to it.

import { tForPlatform } from "$lib/i18n/appText";
import { parseMxc } from "./mxcUri";
import { setThemeFontFamily } from "./messageDisplay";
import { themeFontStatus } from "./themeFontStatus.svelte";

/** Largest font accepted, both when picked and when copied from a share code. */
export const THEME_FONT_MAX_BYTES = 2 * 1024 * 1024;
/** Longest display name kept (code points). */
export const THEME_FONT_NAME_MAX = 80;
/** Longest mxc URI accepted. */
const MXC_MAX = 255;
/** How long a FontFace may take to reach a settled state before it is
 *  treated as failed. WebKit can leave load() pending forever (for example a
 *  font its Lockdown Mode policy denies), so an unbounded await hangs. */
export const FONT_LOAD_TIMEOUT_MS = 8000;
let fontLoadTimeoutMs = FONT_LOAD_TIMEOUT_MS;

/** Tests only: shorten the load timeout. Pass null to restore the default. */
export function setFontLoadTimeoutForTests(ms: number | null): void {
    fontLoadTimeoutMs = ms ?? FONT_LOAD_TIMEOUT_MS;
}

/** Family name used by the preview line in the editor. */
export const THEME_FONT_PREVIEW_FAMILY = "ZamThemeFontPreview";

export interface ThemeFont {
    /** mxc URI of the font file on the homeserver. */
    mxc: string;
    /** Plain-text display name, length-capped. */
    name: string;
    /** One of ACCEPTED_FONT_MIMETYPES; absent when unknown. */
    mimetype?: string;
    /** On a saved preset only: the mxc the font was copied from, kept so a
     *  later identical share code matches without uploading again. */
    sourceMxc?: string;
}

/** Mimetype by file extension, for the formats the picker accepts. */
const MIMETYPE_BY_EXT: Record<string, string> = {
    woff2: "font/woff2",
    woff: "font/woff",
    ttf: "font/ttf",
    otf: "font/otf",
};

/** Mimetypes a font may carry. Anything else is dropped from the font. */
export const ACCEPTED_FONT_MIMETYPES: readonly string[] = [
    "font/woff2",
    "font/woff",
    "font/ttf",
    "font/otf",
    "application/font-woff",
    "application/font-woff2",
    "application/x-font-ttf",
    "application/x-font-otf",
];

/** Pure: the mxc if `value` is a valid mxc URI of sane length, else null. */
export function validMxc(value: unknown): string | null {
    if (typeof value !== "string" || value.length > MXC_MAX) return null;
    return parseMxc(value) ? value : null;
}

/**
 * Plain-text name: control characters and angle brackets removed, trimmed,
 * capped at THEME_FONT_NAME_MAX code points. Null when nothing is left.
 */
export function cleanThemeFontName(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const cleaned = value.replace(/[\u0000-\u001f\u007f<>]/g, "").trim();
    const capped = Array.from(cleaned).slice(0, THEME_FONT_NAME_MAX).join("");
    return capped.length > 0 ? capped : null;
}

/**
 * Validate a font from untrusted input. Returns undefined when the mxc or the
 * name is unusable (the whole font is dropped, never half-kept). An unknown
 * mimetype is dropped but the font is kept. `sourceMxc` survives only when
 * `allowSource` is set, which is true for saved presets and false for share
 * codes.
 */
export function sanitizeThemeFont(
    value: unknown,
    opts: { allowSource?: boolean } = {},
): ThemeFont | undefined {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return undefined;
    }
    const obj = value as Record<string, unknown>;
    const mxc = validMxc(obj.mxc);
    const name = cleanThemeFontName(obj.name);
    if (mxc === null || name === null) return undefined;

    const font: ThemeFont = { mxc, name };
    if (
        typeof obj.mimetype === "string" &&
        ACCEPTED_FONT_MIMETYPES.includes(obj.mimetype)
    ) {
        font.mimetype = obj.mimetype;
    }
    if (opts.allowSource) {
        const source = validMxc(obj.sourceMxc);
        if (source !== null) font.sourceMxc = source;
    }
    return font;
}

export type ThemeFontProblem = "type" | "empty" | "large";

export type ThemeFontFileCheck =
    | { ok: true; mimetype: string; displayName: string }
    | { ok: false; problem: ThemeFontProblem };

/**
 * Pure: check a picked file before reading it. The extension decides the
 * format; a browser-reported type is only checked when it is a real type
 * (many systems report font files as an empty or generic type).
 */
export function themeFontFileCheck(file: {
    name: string;
    size: number;
    type?: string;
}): ThemeFontFileCheck {
    const base = file.name.split(/[\\/]/).pop() ?? file.name;
    const dot = base.lastIndexOf(".");
    const ext = dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
    const mimetype = MIMETYPE_BY_EXT[ext];
    if (!mimetype) return { ok: false, problem: "type" };
    const reported = (file.type ?? "").toLowerCase();
    if (
        reported !== "" &&
        reported !== "application/octet-stream" &&
        !ACCEPTED_FONT_MIMETYPES.includes(reported)
    ) {
        return { ok: false, problem: "type" };
    }
    if (file.size <= 0) return { ok: false, problem: "empty" };
    if (file.size > THEME_FONT_MAX_BYTES) {
        return { ok: false, problem: "large" };
    }
    const stem = dot > 0 ? base.slice(0, dot) : base;
    const displayName = cleanThemeFontName(stem) ?? "Custom font";
    return { ok: true, mimetype, displayName };
}

/**
 * Pure: the mimetype of a font from its first bytes, or null when it is not a
 * font this app accepts. Used when copying a font whose mimetype is unknown.
 */
export function sniffFontMimetype(bytes: ArrayBuffer): string | null {
    const head = new Uint8Array(bytes.slice(0, 4));
    if (head.length < 4) return null;
    const tag = String.fromCharCode(head[0], head[1], head[2], head[3]);
    if (tag === "wOF2") return "font/woff2";
    if (tag === "wOFF") return "font/woff";
    if (tag === "OTTO") return "font/otf";
    if (
        (head[0] === 0x00 &&
            head[1] === 0x01 &&
            head[2] === 0x00 &&
            head[3] === 0x00) ||
        tag === "true"
    ) {
        return "font/ttf";
    }
    return null;
}

/**
 * Pure: the document font-family name for a theme font. Stable for an mxc, so
 * the same font always registers under the same name. Only letters and digits.
 */
export function themeFontFamily(mxc: string): string {
    let hash = 5381;
    for (let i = 0; i < mxc.length; i++) {
        hash = ((hash * 33) ^ mxc.charCodeAt(i)) >>> 0;
    }
    return `ZamThemeFont${hash.toString(36)}${mxc.length.toString(36)}`;
}

/**
 * Pure: whether two fonts are the same file for matching purposes. A copied
 * font matches its original through `sourceMxc`.
 */
export function themeFontIdentity(font: ThemeFont | undefined): string | null {
    if (!font) return null;
    return font.sourceMxc ?? font.mxc;
}

/** Pure: the mxcs of the fonts a set of presets carries. */
export function presetFontMxcs(
    presets: Iterable<{ font?: ThemeFont } | undefined>,
): Set<string> {
    const mxcs = new Set<string>();
    for (const preset of presets) {
        if (preset?.font?.mxc) mxcs.add(preset.font.mxc);
    }
    return mxcs;
}

/**
 * Pure: fonts a preset change stopped using. An mxc counts when `before`
 * carried it and neither `after` nor `keep` (other accounts' presets) does.
 */
export function droppedThemeFonts(
    before: Set<string>,
    after: Set<string>,
    keep: Set<string> = new Set(),
): string[] {
    return [...before].filter((mxc) => !after.has(mxc) && !keep.has(mxc));
}

// ---- Device cache (Cache Storage, keyed by mxc) ----
// The bytes are written by matrix/themeFont (fetchThemeFontBytes). The key and
// eviction live here so the settings store can drop a font without importing
// the media layer.

export const THEME_FONT_CACHE_NAME = "zam-theme-fonts-v1";
const CACHE_HOST = "https://themefont.invalid/";

export const themeFontCacheRequest = (mxc: string) =>
    new Request(`${CACHE_HOST}${encodeURIComponent(mxc)}`);

export async function openThemeFontCache(): Promise<Cache | null> {
    if (typeof caches === "undefined") return null;
    try {
        return await caches.open(THEME_FONT_CACHE_NAME);
    } catch {
        return null; // storage blocked: every call just skips the cache
    }
}

/** Delete these fonts' cached bytes from the device. Never throws. */
export async function evictThemeFonts(mxcs: readonly string[]): Promise<void> {
    if (mxcs.length === 0) return;
    const cache = await openThemeFontCache();
    if (!cache) return;
    await Promise.all(
        mxcs.map((mxc) =>
            cache.delete(themeFontCacheRequest(mxc)).catch(() => false),
        ),
    );
}

// ---- FontFace lifecycle (DOM-guarded, live-verified) ----

type ByteLoader = (mxc: string) => Promise<ArrayBuffer>;

let loader: ByteLoader | null = null;
/** The font the active preset asks for, or null. */
let wanted: ThemeFont | null = null;
/** The face currently registered for the document, if any. */
let applied: { mxc: string; family: string; face: FontFace } | null = null;
/** Bumped on every request so a slow load cannot overwrite a newer one. */
let generation = 0;

function fontSet(): FontFaceSet | null {
    if (typeof document === "undefined") return null;
    const set = (document as unknown as { fonts?: FontFaceSet }).fonts;
    return set ?? null;
}

/** Pure: the CSS `format()` keyword for a font mimetype, or null. */
export function fontFormatHint(mimetype: string): string | null {
    switch (mimetype.toLowerCase()) {
        case "font/woff2":
        case "application/font-woff2":
            return "woff2";
        case "font/woff":
        case "application/font-woff":
            return "woff";
        case "font/ttf":
        case "application/x-font-ttf":
            return "truetype";
        case "font/otf":
        case "application/x-font-otf":
            return "opentype";
        default:
            return null;
    }
}

/**
 * Pure: standard base64 of the bytes. Encoded in fixed-size chunks so a large
 * font never becomes one huge argument list (String.fromCharCode(...all)).
 */
export function bytesToBase64(bytes: ArrayBuffer | Uint8Array): string {
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const CHUNK = 0x2000;
    const parts: string[] = [];
    for (let i = 0; i < view.length; i += CHUNK) {
        const slice = view.subarray(i, i + CHUNK);
        parts.push(String.fromCharCode(...slice));
    }
    return btoa(parts.join(""));
}

/**
 * Pure: a CSS `src` value that embeds the font as a data: URL, with the
 * mimetype and format sniffed from the bytes. Null when the bytes are not a
 * font this app accepts. Used as the fallback source when the ArrayBuffer
 * FontFace constructor fails (WebKit has been seen to reject it).
 */
export function fontDataUrlSource(bytes: ArrayBuffer): string | null {
    try {
        const mimetype = sniffFontMimetype(bytes);
        const format = mimetype ? fontFormatHint(mimetype) : null;
        if (!mimetype || !format) return null;
        return `url(data:${mimetype};base64,${bytesToBase64(bytes)}) format("${format}")`;
    } catch {
        return null;
    }
}

/** Pure: a short, markup-free reason for why a font could not be applied. */
export function themeFontFailureReason(err: unknown): string {
    const raw = err instanceof Error ? err.message : String(err ?? "");
    const cleaned = raw
        .replace(/[\u0000-\u001f\u007f<>]/g, "")
        .trim()
        .slice(0, 160);
    return cleaned || "unknown error";
}

/**
 * Wait for face.load(), but no longer than the load timeout. On timeout the
 * rejection says the browser never finished loading the font, with the
 * face's status for diagnosis. The timer is cleared once load settles.
 */
async function loadWithTimeout(face: FontFace): Promise<FontFace> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            reject(
                new Error(
                    `${tForPlatform("themeColorEditor.fontLoadTimedOut")} (status: ${face.status})`,
                ),
            );
        }, fontLoadTimeoutMs);
    });
    try {
        await Promise.race([face.load(), timeout]);
    } finally {
        clearTimeout(timer);
    }
    return face;
}

/**
 * Build a FontFace from bytes and wait until it parses. Rejects for bytes
 * that are not a usable font. The face is NOT added to the document.
 *
 * The first attempt gets a copy of the buffer, since WebKit may detach or
 * consume what it is given. If that fails (throws, or does not reach
 * "loaded", or does not settle within FONT_LOAD_TIMEOUT_MS), one retry uses a
 * data: URL source built from a sniffed copy of the same bytes, with its own
 * timeout. The error of the last attempt is what gets thrown.
 */
export async function loadFontFace(
    family: string,
    bytes: ArrayBuffer,
): Promise<FontFace> {
    let firstError: unknown;
    try {
        const face = new FontFace(family, bytes.slice(0));
        await loadWithTimeout(face);
        if (face.status === "loaded") return face;
        firstError = new Error(`font status ${face.status}`);
    } catch (err) {
        firstError = err;
    }
    const source = fontDataUrlSource(bytes);
    if (source === null) throw firstError;
    const face = new FontFace(family, source);
    await loadWithTimeout(face);
    if (face.status !== "loaded") {
        throw new Error(`font status ${face.status}`);
    }
    return face;
}

/**
 * Replace a registered face (or add the first one): validate the new bytes
 * first, and only then remove `previous` and add the new face. Rejects, and
 * leaves `previous` registered, when the bytes are not a font.
 */
export async function swapFontFace(
    previous: FontFace | null,
    family: string,
    bytes: ArrayBuffer,
): Promise<FontFace> {
    const face = await loadFontFace(family, bytes);
    const set = fontSet();
    if (set) {
        if (previous) set.delete(previous);
        set.add(face);
    }
    return face;
}

/** Remove a face registered with swapFontFace. */
export function removeFontFace(face: FontFace | null): void {
    if (!face) return;
    fontSet()?.delete(face);
}

/** Install the function that fetches a font's bytes (the authed media path).
 *  Registering re-applies the font the active preset wants. */
export function setThemeFontLoader(fn: ByteLoader | null): void {
    loader = fn;
    void refreshThemeFont();
}

/** The active preset's font changed (or none is active). Idempotent. */
export function syncThemeFont(font: ThemeFont | null): void {
    if (
        (wanted?.mxc ?? null) === (font?.mxc ?? null) &&
        (wanted?.mimetype ?? null) === (font?.mimetype ?? null)
    ) {
        return;
    }
    wanted = font;
    void refreshThemeFont();
}

function detachThemeFont(): void {
    removeFontFace(applied?.face ?? null);
    applied = null;
    setThemeFontFamily(null);
}

async function refreshThemeFont(): Promise<void> {
    const mine = ++generation;
    const want = wanted;
    if (!want || !loader) {
        detachThemeFont();
        themeFontStatus.error = null;
        return;
    }
    if (applied?.mxc === want.mxc) {
        setThemeFontFamily(applied.family);
        themeFontStatus.error = null;
        return;
    }
    const family = themeFontFamily(want.mxc);
    try {
        const bytes = await loader(want.mxc);
        const face = await loadFontFace(family, bytes);
        if (mine !== generation) return; // superseded while loading
        removeFontFace(applied?.face ?? null);
        fontSet()?.add(face);
        applied = { mxc: want.mxc, family, face };
        setThemeFontFamily(family);
        themeFontStatus.error = null;
    } catch (err) {
        if (mine !== generation) return;
        console.warn("Theme font unavailable, using the default font", err);
        detachThemeFont();
        themeFontStatus.error = themeFontFailureReason(err);
    }
}
