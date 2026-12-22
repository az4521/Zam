// The theme a deployment set as its default in config.json: one of the
// built-in presets by name, or a zam-theme code, which becomes an extra
// read-only preset.

import { decodeThemePreset } from "./themeShare";
import { BUILTIN_PRESETS, type BuiltinPreset } from "./themePreset";

const NAME_MAX = 60;

/** The preset a config value names, or null when it is not a theme. */
export function parseDeploymentTheme(
    value: string | undefined,
): BuiltinPreset | null {
    if (!value) return null;
    const wanted = value.trim().toLowerCase();
    const builtin = BUILTIN_PRESETS.find(
        (p) => p.base === wanted || p.name.toLowerCase() === wanted,
    );
    if (builtin) return builtin;

    const shared = decodeThemePreset(value);
    if (!shared) return null;
    // Named like the built-ins ("Default Dark"), which also keeps it apart
    // from a user's own copy of the same theme.
    const own = Array.from(shared.name?.trim() ?? "")
        .slice(0, NAME_MAX)
        .join("");
    let name = /^default /i.test(own) ? own : `Default ${own || "Theme"}`;
    if (BUILTIN_PRESETS.some((p) => p.name === name)) name += " (Custom)";
    return {
        name,
        base: shared.base,
        colors: shared.colors,
        ...(shared.font ? { font: shared.font } : {}),
        ...(shared.css ? { css: shared.css } : {}),
    };
}
