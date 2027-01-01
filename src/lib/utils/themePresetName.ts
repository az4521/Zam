// Pick the custom preset name for a theme that arrived as a share code.
//
// Built-in and custom presets share one name namespace (resolveActivePreset
// checks built-ins first, and saveCustomPreset refuses built-in names), so a
// built-in name counts as taken. A custom preset with the same base and the
// same colors, font and CSS under "base" or "base N" is reused instead of
// duplicated.

import type { ThemeBase } from "./themePreset";
import { themeFontIdentity, type ThemeFont } from "./themeFont";

export interface PresetNameEntry {
    base: ThemeBase;
    colors: Partial<Record<string, string>>;
    /** Compared by identity: a copied font matches its original (sourceMxc). */
    font?: ThemeFont;
    /** Optional theme CSS, compared as text. */
    css?: string;
    /** The repo theme installed, as repo and theme id (the version and commit
     *  are not compared, so the same theme at a later commit still reuses). */
    source?: { repo: string; id: string };
}

/**
 * Whether an existing preset can stand for the shared one on the source
 * axis. A shared preset with no source (a plain share code) matches any
 * existing preset. A shared repo theme only matches a preset installed from
 * that same repo theme, so an identical hand-made preset is not taken over.
 */
export function sameSource(
    existing: PresetNameEntry["source"],
    shared: PresetNameEntry["source"],
): boolean {
    if (shared === undefined) return true;
    return (
        existing !== undefined &&
        existing.repo === shared.repo &&
        existing.id === shared.id
    );
}

export interface PresetNameChoice {
    name: string;
    /** True when an identical custom preset already exists under `name`. */
    reuse: boolean;
}

/** Compare two color maps by key and value, ignoring key order and empty values. */
export function sameColors(
    a: Partial<Record<string, string>>,
    b: Partial<Record<string, string>>,
): boolean {
    const keysA = Object.keys(a).filter((k) => a[k]);
    const keysB = Object.keys(b).filter((k) => b[k]);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => b[k] === a[k]);
}

/** The "N" of a "base N" name (N >= 2), or null when `key` is not one. */
function suffixNumber(base: string, key: string): number | null {
    const prefix = `${base} `;
    if (!key.startsWith(prefix)) return null;
    const rest = key.slice(prefix.length);
    if (!/^\d+$/.test(rest)) return null;
    const n = Number(rest);
    return n >= 2 ? n : null;
}

/**
 * Choose the name for a shared preset.
 *
 * 1. If a custom preset under `base` or "base N" has the same base, colors, font and CSS,
 *    reuse it (the smallest such N wins).
 * 2. Otherwise return the first free name: `base`, then "base 2", "base 3", ...
 *    A name is free when it is neither a custom preset nor a built-in.
 */
export function pickThemePresetName(
    base: string,
    shared: PresetNameEntry,
    existing: Readonly<Record<string, PresetNameEntry>>,
    isBuiltin: (name: string) => boolean,
): PresetNameChoice {
    let match: { name: string; n: number } | null = null;
    for (const key of Object.keys(existing)) {
        const n = key === base ? 1 : suffixNumber(base, key);
        if (n === null) continue;
        const entry = existing[key];
        if (
            entry.base === shared.base &&
            sameColors(entry.colors, shared.colors) &&
            themeFontIdentity(entry.font) === themeFontIdentity(shared.font) &&
            (entry.css ?? "") === (shared.css ?? "") &&
            sameSource(entry.source, shared.source) &&
            (match === null || n < match.n)
        ) {
            match = { name: key, n };
        }
    }
    if (match) return { name: match.name, reuse: true };

    for (let n = 1; ; n++) {
        const name = n === 1 ? base : `${base} ${n}`;
        if (!isBuiltin(name) && !(name in existing)) {
            return { name, reuse: false };
        }
    }
}
