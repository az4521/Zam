import { sanitizeThemeColors, type ThemeColors } from "./themePalette";
import type { ThemeBase } from "./themePreset";
import { sanitizeThemeFont, type ThemeFont } from "./themeFont";

export interface SharedPreset {
    name?: string;
    base: ThemeBase;
    colors: ThemeColors;
    /** Optional font, as the sharer's mxc. The importer copies it to its own
     *  homeserver (see utils/themeCodeApply). */
    font?: ThemeFont;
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
 * Encode a shared theme. The format stays `v: 1`: the font is an extra optional
 * key. Decoders that predate fonts read only name/base/colors and ignore it, so
 * they still apply the colours. A font's `sourceMxc` is never sent.
 */
export function encodeThemePreset(preset: SharedPreset): string {
    const font = sanitizeThemeFont(preset.font);
    const payload = {
        v: 1,
        ...(preset.name ? { name: preset.name } : {}),
        base: preset.base,
        colors: preset.colors,
        ...(font ? { font } : {}),
    };
    return "zam-theme:" + toBase64(JSON.stringify(payload));
}

export function decodeThemePreset(input: string): SharedPreset | null {
    const s = input.trim();

    if (!s.startsWith("zam-theme:")) {
        return null;
    }

    try {
        const b64 = s.slice("zam-theme:".length);
        const json = fromBase64(b64);
        const parsed = JSON.parse(json);

        const colors = sanitizeThemeColors(parsed?.colors);

        if (Object.keys(colors).length === 0) {
            return null;
        }

        const name = typeof parsed?.name === "string" ? parsed.name : undefined;

        // Default missing or invalid base to "dark"
        let base: ThemeBase = "dark";
        if (
            typeof parsed?.base === "string" &&
            ["dark", "light", "amoled"].includes(parsed.base)
        ) {
            base = parsed.base as ThemeBase;
        }

        // A malformed font is dropped; the colours still come through.
        const font = sanitizeThemeFont(parsed?.font);

        const out: SharedPreset = name
            ? { name, base, colors }
            : { base, colors };
        if (font) out.font = font;
        return out;
    } catch {
        return null;
    }
}
