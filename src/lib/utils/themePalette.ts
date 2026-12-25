/**
 * Theme palette registry and utilities.
 *
 * Pure data + functions for the theme editor: token registry, defaults,
 * sanitization, CSS-var expansion, and contrast validation. No DOM, no stores.
 */

import { t } from "$lib/i18n";
import { parseHexColor, contrastRatio } from "./contrast";

export type ThemeTokenKey =
    | "accent"
    | "background"
    | "backgroundSecondary"
    | "backgroundTertiary"
    | "backgroundHover"
    | "backgroundSelected"
    | "backgroundRaised"
    | "backgroundRaisedInSheet"
    | "buttonSecondary"
    | "switchOff"
    | "textPrimary"
    | "textSecondary"
    | "textMuted"
    | "danger"
    | "positive"
    | "mention"
    | "link"
    | "warning"
    | "online"
    | "idle"
    | "dnd"
    | "offline"
    | "divider"
    | "spoilerBackground"
    | "ownBubbleBackground";

export type ThemeColors = Partial<Record<ThemeTokenKey, string>>;

export interface ThemeToken {
    key: ThemeTokenKey;
    label: string;
    hexVars: string[];
    rgbVars: string[];
}

export interface ContrastWarning {
    token: ThemeTokenKey;
    label: string;
    ratio: number;
}

export const THEME_TOKENS: readonly ThemeToken[] = [
    {
        key: "accent",
        label: t("themePalette.accent"),
        hexVars: [
            "--zam-accent",
            "--zam-accent-hover",
            "--zam-accent-fill",
            "--zam-accent-fill-hover",
        ],
        rgbVars: ["--zam-accent-rgb", "--zam-accent-fill-rgb"],
    },
    {
        key: "background",
        label: t("themePalette.background"),
        hexVars: ["--zam-bg"],
        rgbVars: ["--zam-bg-rgb"],
    },
    {
        key: "backgroundSecondary",
        label: t("themePalette.secondaryBackground"),
        hexVars: ["--zam-bg-secondary"],
        rgbVars: ["--zam-bg-secondary-rgb"],
    },
    {
        key: "backgroundTertiary",
        label: t("themePalette.tertiaryBackground"),
        hexVars: ["--zam-bg-tertiary"],
        rgbVars: [],
    },
    {
        key: "backgroundHover",
        label: t("themePalette.hoverBackground"),
        hexVars: ["--zam-bg-hover"],
        rgbVars: [],
    },
    {
        key: "backgroundSelected",
        label: t("themePalette.selectedBackground"),
        hexVars: ["--zam-bg-selected"],
        rgbVars: [],
    },
    {
        key: "backgroundRaised",
        label: t("themePalette.raisedBackground"),
        hexVars: ["--zam-bg-raised"],
        rgbVars: [],
    },
    {
        key: "backgroundRaisedInSheet",
        label: t("themePalette.raisedBackgroundInSheet"),
        hexVars: ["--zam-bg-raised-in-sheet"],
        rgbVars: [],
    },
    {
        key: "buttonSecondary",
        label: t("themePalette.secondaryButton"),
        hexVars: ["--zam-button-secondary"],
        rgbVars: [],
    },
    {
        key: "switchOff",
        label: t("themePalette.switchOff"),
        hexVars: ["--zam-switch-off"],
        rgbVars: [],
    },
    {
        key: "textPrimary",
        label: t("themePalette.primaryText"),
        hexVars: ["--zam-text-primary"],
        rgbVars: [],
    },
    {
        key: "textSecondary",
        label: t("themePalette.secondaryText"),
        hexVars: ["--zam-text-secondary"],
        rgbVars: [],
    },
    {
        key: "textMuted",
        label: t("themePalette.mutedText"),
        hexVars: ["--zam-text-muted"],
        rgbVars: [],
    },
    {
        key: "danger",
        label: t("themePalette.danger"),
        hexVars: ["--zam-danger", "--zam-danger-fill"],
        rgbVars: ["--zam-danger-rgb", "--zam-danger-fill-rgb"],
    },
    {
        key: "positive",
        label: t("themePalette.positive"),
        hexVars: ["--zam-positive"],
        rgbVars: [],
    },
    {
        key: "mention",
        label: t("themePalette.mentionHighlight"),
        hexVars: [],
        rgbVars: ["--zam-mention-highlight-rgb"],
    },
    {
        key: "link",
        label: t("themePalette.link"),
        hexVars: ["--zam-link"],
        rgbVars: ["--zam-link-rgb"],
    },
    {
        key: "warning",
        label: t("themePalette.warning"),
        hexVars: ["--zam-warning"],
        rgbVars: ["--zam-warning-rgb"],
    },
    {
        key: "online",
        label: t("themePalette.onlineStatus"),
        hexVars: ["--zam-online"],
        rgbVars: [],
    },
    {
        key: "idle",
        label: t("themePalette.idleStatus"),
        hexVars: ["--zam-idle"],
        rgbVars: [],
    },
    {
        key: "dnd",
        label: t("themePalette.doNotDisturbStatus"),
        hexVars: ["--zam-dnd"],
        rgbVars: [],
    },
    {
        key: "offline",
        label: t("themePalette.offlineStatus"),
        hexVars: ["--zam-offline"],
        rgbVars: [],
    },
    {
        key: "divider",
        label: t("themePalette.divider"),
        hexVars: ["--zam-divider"],
        rgbVars: [],
    },
    {
        key: "spoilerBackground",
        label: t("themePalette.spoilerBackground"),
        hexVars: ["--zam-spoiler-bg"],
        rgbVars: [],
    },
    {
        key: "ownBubbleBackground",
        label: t("themePalette.ownMessageBubble"),
        hexVars: ["--zam-own-bubble"],
        rgbVars: [],
    },
];

/**
 * Seed values shown in the editor for each token, per base theme. Accent and
 * danger use the app's AA-safe *fill* tokens (--zam-accent-fill /
 * --zam-danger-fill), NOT the brand accent/danger (#7289da / #ed4245):
 * the accent/danger editable token drives the filled-button vars, and white
 * text on the brand hues is only ~3.3:1. Do NOT change these to the brand
 * values — paletteContrastWarnings would then flag the default palette.
 * Verified white-on-fill: accent 4.81 (classic blurple's 560 step, both
 * themes), dark danger 4.53, light danger 4.53.
 */
export const DEFAULT_THEME_COLORS = {
    dark: {
        accent: "#5c6fb1",
        background: "#36393f",
        backgroundSecondary: "#2f3136",
        backgroundTertiary: "#202225",
        backgroundHover: "#32353b",
        backgroundSelected: "#282b30",
        backgroundRaised: "#202225",
        backgroundRaisedInSheet: "#2f3136",
        buttonSecondary: "#4f545c",
        switchOff: "#72767d",
        textPrimary: "#dcddde",
        textSecondary: "#babec4",
        textMuted: "#a4a7ae",
        danger: "#d83c3f",
        positive: "#23a559",
        mention: "#7289da",
        link: "#8fa1e2",
        warning: "#faa61a",
        online: "#3ba55c",
        idle: "#faa61a",
        dnd: "#ed4245",
        offline: "#747f8d",
        divider: "#41444e",
        spoilerBackground: "#1e1f22",
        ownBubbleBackground: "#5c6fb1",
    },
    light: {
        accent: "#5c6fb1",
        background: "#f2f3f5",
        backgroundSecondary: "#ffffff",
        backgroundTertiary: "#e3e5e8",
        backgroundHover: "#e7e9ed",
        backgroundSelected: "#d8dbe0",
        backgroundRaised: "#e3e5e8",
        backgroundRaisedInSheet: "#ffffff",
        buttonSecondary: "#4f545c",
        switchOff: "#72767d",
        textPrimary: "#2e3338",
        textSecondary: "#4e5058",
        textMuted: "#5f6169",
        danger: "#d83c3e",
        positive: "#1f7a43",
        mention: "#5c6fb1",
        link: "#4e5d94",
        warning: "#a86600",
        online: "#248046",
        idle: "#b87900",
        dnd: "#d83c3e",
        offline: "#80848e",
        divider: "#d4d7dc",
        spoilerBackground: "#c9ccd1",
        ownBubbleBackground: "#5c6fb1",
    },
    amoled: {
        accent: "#5c6fb1",
        background: "#000000",
        backgroundSecondary: "#000000",
        backgroundTertiary: "#000000",
        backgroundHover: "#17191d",
        backgroundSelected: "#202329",
        backgroundRaised: "#16181c",
        backgroundRaisedInSheet: "#16181c",
        buttonSecondary: "#33363d",
        switchOff: "#4e525a",
        textPrimary: "#dcddde",
        textSecondary: "#babec4",
        textMuted: "#a4a7ae",
        danger: "#d83c3f",
        positive: "#23a559",
        mention: "#7289da",
        link: "#8fa1e2",
        warning: "#faa61a",
        online: "#3ba55c",
        idle: "#faa61a",
        dnd: "#ed4245",
        offline: "#747f8d",
        divider: "#23262c",
        spoilerBackground: "#000000",
        ownBubbleBackground: "#5c6fb1",
    },
} as const;

/**
 * All CSS variables managed by the theme system (hex + rgb), deduped.
 */
export const ALL_MANAGED_CSS_VARS: string[] = Array.from(
    new Set(THEME_TOKENS.flatMap((t) => [...t.hexVars, ...t.rgbVars])),
);

/**
 * Normalize a hex color to `#rrggbb` lowercase.
 * Expands `#rgb` → `#rrggbb`. Returns null for invalid input.
 */
export function normalizeHex(v: string): string | null {
    const rgb = parseHexColor(v);
    if (!rgb) return null;
    return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Sanitize an unknown value to a valid ThemeColors object.
 * Keeps only known token keys with valid normalized hex values.
 */
export function sanitizeThemeColors(raw: unknown): ThemeColors {
    if (typeof raw !== "object" || raw === null) return {};

    const result: ThemeColors = {};
    const validKeys = new Set<string>(THEME_TOKENS.map((t) => t.key));

    for (const [key, value] of Object.entries(raw)) {
        if (validKeys.has(key) && typeof value === "string") {
            const normalized = normalizeHex(value);
            if (normalized) {
                result[key as ThemeTokenKey] = normalized;
            }
        }
    }

    return result;
}

function isNearBlack(rgb: readonly number[]): boolean {
    return Math.max(...rgb) < 24;
}

/** Pure: mix `hex` toward black (or toward white for a near-black colour) by
 *  `amount` (0..1). The app's own hover/selected shades sit this way: a few
 *  percent darker than their surface, lighter only on AMOLED black. */
function shiftSurface(hex: string, amount: number): string | null {
    const rgb = parseHexColor(hex);
    if (!rgb) return null;
    const nearBlack = isNearBlack(rgb);
    const out = rgb.map((c) =>
        Math.round(nearBlack ? c + (255 - c) * amount : c * (1 - amount)),
    );
    return `#${out.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/** Pure: `hex` itself, or a lighter shade of it when it is near black. */
function raisedSurface(hex: string): string | null {
    const rgb = parseHexColor(hex);
    if (!rgb) return null;
    return isNearBlack(rgb) ? shiftSurface(hex, 0.09) : normalizeHex(hex);
}

/**
 * Pure: hover and selected shades for a theme that sets its backgrounds but
 * not these two, so a recoloured theme does not keep the base theme's greys.
 * Hover follows the main background (a message row hovers on it), selected
 * follows the secondary one (the room list). Raised rows and fields take the
 * surface the base themes use for them, lifted when that surface is near black
 * so they stay visible. An explicit value always wins.
 */
export function derivedSurfaceColors(colors: ThemeColors): ThemeColors {
    const out: ThemeColors = {};
    if (!colors.backgroundHover && colors.background) {
        const v = shiftSurface(colors.background, 0.07);
        if (v) out.backgroundHover = v;
    }
    if (!colors.backgroundSelected && colors.backgroundSecondary) {
        const v = shiftSurface(colors.backgroundSecondary, 0.14);
        if (v) out.backgroundSelected = v;
    }
    if (!colors.backgroundRaised && colors.backgroundTertiary) {
        const v = raisedSurface(colors.backgroundTertiary);
        if (v) out.backgroundRaised = v;
    }
    if (!colors.backgroundRaisedInSheet && colors.backgroundSecondary) {
        const v = raisedSurface(colors.backgroundSecondary);
        if (v) out.backgroundRaisedInSheet = v;
    }
    return out;
}

/**
 * Expand a partial ThemeColors map to CSS variable assignments.
 * Emits both hex vars (as-is) and rgb vars (as "r g b" triples).
 * Skips tokens whose values fail hex parsing.
 */
export function themeColorsToCssVars(
    colors: ThemeColors,
): Array<[string, string]> {
    const result: Array<[string, string]> = [];
    colors = { ...colors, ...derivedSurfaceColors(colors) };

    for (const token of THEME_TOKENS) {
        const hex = colors[token.key];
        if (!hex) continue;

        const rgb = parseHexColor(hex);
        if (!rgb) continue; // Skip invalid hex

        // Emit hex vars
        for (const hexVar of token.hexVars) {
            result.push([hexVar, hex]);
        }

        // Emit rgb vars as "r g b" triples
        for (const rgbVar of token.rgbVars) {
            result.push([rgbVar, rgb.join(" ")]);
        }
    }

    return result;
}

/**
 * Resolve effective theme colors by overlaying partial overrides on a base theme.
 * Returns a complete map with every token.
 */
export function resolveEffectiveColors(
    base: "dark" | "light" | "amoled",
    overrides: ThemeColors,
): Record<ThemeTokenKey, string> {
    const clean = sanitizeThemeColors(overrides);
    return {
        ...DEFAULT_THEME_COLORS[base],
        ...derivedSurfaceColors(clean),
        ...clean,
    };
}

/**
 * Check a resolved palette for contrast warnings.
 * Returns warnings for any of the 5 check pairs that fall below 4.5:1.
 * Ratio is rounded to 2 decimals.
 */
export function paletteContrastWarnings(
    resolved: Record<ThemeTokenKey, string>,
): ContrastWarning[] {
    const warnings: ContrastWarning[] = [];
    const threshold = 4.5;

    // Helper to round to 2 decimals
    const round2 = (n: number) => Math.round(n * 100) / 100;

    // Check pairs as specified in the brief
    const checks: Array<{
        token: ThemeTokenKey;
        label: string;
        fg: string;
        bg: string;
    }> = [
        {
            token: "textPrimary",
            label: t("themePalette.primaryTextOnBackground"),
            fg: resolved.textPrimary,
            bg: resolved.background,
        },
        {
            token: "textSecondary",
            label: t("themePalette.secondaryTextOnBackground"),
            fg: resolved.textSecondary,
            bg: resolved.background,
        },
        {
            token: "textMuted",
            label: t("themePalette.mutedTextOnTertiaryBackground"),
            fg: resolved.textMuted,
            bg: resolved.backgroundTertiary,
        },
        {
            token: "accent",
            label: t("themePalette.whiteTextOnAccentButtons"),
            fg: "#ffffff",
            bg: resolved.accent,
        },
        {
            token: "danger",
            label: t("themePalette.whiteTextOnDangerButtons"),
            fg: "#ffffff",
            bg: resolved.danger,
        },
        {
            token: "ownBubbleBackground",
            label: t("themePalette.whiteTextOnOwnBubble"),
            fg: "#ffffff",
            bg: resolved.ownBubbleBackground,
        },
    ];

    for (const check of checks) {
        const ratio = contrastRatio(check.fg, check.bg);
        if (ratio < threshold) {
            warnings.push({
                token: check.token,
                label: check.label,
                ratio: round2(ratio),
            });
        }
    }

    return warnings;
}
