/**
 * Theme preset model: base + overlay.
 *
 * Every preset = { base: "dark"|"light"|"amoled", colors: partial overrides }.
 * Three built-in read-only presets (Default Dark/Light/AMOLED) plus custom user presets.
 */

import { t } from "$lib/i18n";
import {
    sanitizeThemeColors,
    DEFAULT_THEME_COLORS,
    type ThemeTokenKey,
    type ThemeColors,
} from "./themePalette";
import { sanitizeThemeFont, type ThemeFont } from "./themeFont";
import { sanitizeThemeCss } from "./themeCss";
import { isValidSemver } from "$lib/plugins/semver";
import { HOST_SOURCE } from "$lib/plugins/repo";

/**
 * Base theme determining structural CSS vars (data-theme attribute).
 * Defined locally to avoid dependency on theme.ts during the migration.
 */
export type ThemeBase = keyof typeof DEFAULT_THEME_COLORS;

/**
 * Where a preset was installed from: a theme in a plugin repo. `repo` is the
 * normalised owner/repo@branch, `id` the theme id, `version` its semver and
 * `sha` the commit it was fetched from (40 lowercase hex).
 */
export interface ThemePresetSource {
    repo: string;
    id: string;
    version: string;
    sha: string;
}

/**
 * A custom preset: base theme + optional color overrides.
 */
export interface CustomPreset {
    base: ThemeBase;
    colors: Partial<Record<ThemeTokenKey, string>>;
    /** Optional custom font (mxc on the user's own homeserver). */
    font?: ThemeFont;
    /** Optional custom CSS, applied while this preset is active. Sanitised
     *  (no URLs or external resources) wherever it is read or applied. */
    css?: string;
    /** The repo theme this preset was installed from, if any. Local edits keep
     *  it; an update from the repo overwrites the preset and sets it again. */
    source?: ThemePresetSource;
    /** When this preset was last saved (ms since epoch). Absent on presets
     *  saved before sync existed; they count as 0 in the merge. */
    updatedAt?: number;
}

export interface BuiltinPreset {
    name: string;
    base: ThemeBase;
    colors: Partial<Record<ThemeTokenKey, string>>;
    /** Only a deployment's own theme has these. */
    font?: ThemeFont;
    css?: string;
}

/**
 * The 3 built-in presets, ordered: Dark, Light, AMOLED.
 * Read-only, undeletable, base-only (no color overrides).
 */
export const BUILTIN_PRESETS: readonly BuiltinPreset[] = [
    { name: "Default Dark", base: "dark", colors: {} },
    { name: "Default Light", base: "light", colors: {} },
    { name: "Default AMOLED", base: "amoled", colors: {} },
] as const;

/** The preset used until the user picks one. A deployment can change it. */
let defaultPreset: BuiltinPreset = BUILTIN_PRESETS[0];

/** Set the default preset (config.json's theme), or null for Default Dark. A
 *  preset that is not one of the built-ins is listed with them, read-only. */
export function setDefaultPreset(preset: BuiltinPreset | null): void {
    defaultPreset = preset ?? BUILTIN_PRESETS[0];
}

function findBuiltin(name: string): BuiltinPreset | undefined {
    if (name === defaultPreset.name) return defaultPreset;
    return BUILTIN_PRESETS.find((p) => p.name === name);
}

/**
 * Check if a name is one of the reserved, read-only preset names: the 3
 * built-ins, and the deployment's own theme if it has one.
 */
export function isBuiltinPreset(name: string): boolean {
    return findBuiltin(name) !== undefined;
}

/**
 * The default active preset for new users.
 */
export function defaultActivePresetName(): string {
    return defaultPreset.name;
}

/**
 * Returns all preset names ordered: built-ins first, then custom presets alphabetically.
 */
export function orderedPresetNames(
    customPresets: Record<string, CustomPreset>,
): string[] {
    const builtinNames = BUILTIN_PRESETS.map((p) => p.name);
    if (!builtinNames.includes(defaultPreset.name))
        builtinNames.unshift(defaultPreset.name);
    const customNames = Object.keys(customPresets)
        .filter((n) => !builtinNames.includes(n))
        .sort();
    return [...builtinNames, ...customNames];
}

/**
 * Resolve a preset name to its base + colors.
 * For built-ins: returns { base, colors: {} }.
 * For known custom: returns that preset.
 * For unknown (or none chosen): the default preset.
 */
export function resolveActivePreset(
    name: string,
    customPresets: Record<string, CustomPreset>,
): {
    base: ThemeBase;
    colors: Partial<Record<ThemeTokenKey, string>>;
    font?: ThemeFont;
    css?: string;
} {
    // Check built-ins first
    const builtin = findBuiltin(name);
    if (builtin) return presetLook(builtin);

    // Check custom presets
    const custom = customPresets[name];
    if (custom) {
        return custom;
    }

    return presetLook(defaultPreset);
}

function presetLook({ base, colors, font, css }: BuiltinPreset) {
    return {
        base,
        colors: { ...colors },
        ...(font ? { font } : {}),
        ...(css ? { css } : {}),
    };
}

/**
 * Fork a new custom preset from an edit.
 * Inherits sourceBase, sanitizes editedColors.
 * If newName collides with a built-in, renames to avoid shadowing.
 */
export function forkFromEdit(
    sourceBase: ThemeBase,
    editedColors: Partial<Record<ThemeTokenKey, string>>,
    newName: string,
): { name: string; preset: CustomPreset } {
    // Sanitize colors
    const sanitizedColors = sanitizeThemeColors(editedColors);

    // Dedupe if shadowing a built-in
    let finalName = newName;
    if (isBuiltinPreset(newName)) {
        finalName = t("themePreset.copy", { newName });
    }

    return {
        name: finalName,
        preset: {
            base: sourceBase,
            colors: sanitizedColors,
        },
    };
}

/**
 * Validate and sanitize a custom preset from unknown input.
 * Returns null if base is invalid or input is not an object.
 */
export function sanitizeCustomPreset(value: unknown): CustomPreset | null {
    if (typeof value !== "object" || value === null) {
        return null;
    }

    const obj = value as Record<string, unknown>;

    // Validate base
    const base = obj.base;
    if (
        typeof base !== "string" ||
        !["dark", "light", "amoled"].includes(base)
    ) {
        return null;
    }

    // Sanitize colors, the optional font and the optional CSS. A bad font or
    // CSS block is dropped; the colours still apply.
    const colors = sanitizeThemeColors(obj.colors);
    const font = sanitizeThemeFont(obj.font, { allowSource: true });
    const css = sanitizeThemeCss(obj.css);
    const source = sanitizeThemePresetSource(obj.source);
    const fontPart = {
        ...(font ? { font } : {}),
        ...(css ? { css } : {}),
        ...(source ? { source } : {}),
    };

    const updatedAt = obj.updatedAt;
    if (
        typeof updatedAt === "number" &&
        Number.isFinite(updatedAt) &&
        updatedAt >= 0
    ) {
        return {
            base: base as ThemeBase,
            colors,
            ...fontPart,
            updatedAt: Math.floor(updatedAt),
        };
    }
    return {
        base: base as ThemeBase,
        colors,
        ...fontPart,
    };
}

/** Longest `owner/repo@branch`; a custom host is capped on its own. */
const SOURCE_REPO_MAX = 200;
/** Longest host: a full DNS name (253) and a port (`:65535`). */
const SOURCE_HOST_MAX = 259;
const SOURCE_ID_MAX = 128;
/**
 * A repo key as repoKey() makes it: `owner/repo@branch` for GitHub, with
 * `https://<host>/` in front for a repo on a Forgejo or Gitea server.
 */
const SOURCE_REPO_PATTERN = new RegExp(
    `^(?:https://(${HOST_SOURCE})/)?([A-Za-z0-9][A-Za-z0-9._-]*/[A-Za-z0-9._-]+@\\S+)$`,
);
const SOURCE_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const COMMIT_SHA_PATTERN = /^[0-9a-f]{40}$/;

/**
 * Validate a preset's repo source from unknown input. Returns null when it is
 * absent or any field is bad: a bad source only drops the source, never the
 * preset. Length caps and shapes bound what a synced account can carry.
 */
export function sanitizeThemePresetSource(
    value: unknown,
): ThemePresetSource | null {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return null;
    }
    const s = value as Record<string, unknown>;
    const { repo, id, version, sha } = s;
    if (
        typeof repo !== "string" ||
        typeof id !== "string" ||
        typeof version !== "string" ||
        typeof sha !== "string"
    ) {
        return null;
    }
    const m = SOURCE_REPO_PATTERN.exec(repo);
    if (
        !m ||
        (m[1] !== undefined && m[1].length > SOURCE_HOST_MAX) ||
        m[2].length > SOURCE_REPO_MAX
    ) {
        return null;
    }
    if (id.length > SOURCE_ID_MAX || !SOURCE_ID_PATTERN.test(id)) return null;
    if (version.length > 64 || !isValidSemver(version)) return null;
    if (!COMMIT_SHA_PATTERN.test(sha)) return null;
    return { repo, id, version, sha };
}

/**
 * Migrate a legacy theme setting to a built-in preset name.
 * Maps "dark"/"light"/"amoled" to their corresponding Default preset.
 * Anything else (null, undefined, unknown) gives the default preset.
 */
export function migrateThemeToPresetName(
    theme: string | null | undefined,
): string {
    if (theme === "dark") {
        return BUILTIN_PRESETS[0].name; // "Default Dark"
    }
    if (theme === "light") {
        return BUILTIN_PRESETS[1].name; // "Default Light"
    }
    if (theme === "amoled") {
        return BUILTIN_PRESETS[2].name; // "Default AMOLED"
    }
    return defaultActivePresetName();
}
