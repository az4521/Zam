import {
    Capacitor,
    registerPlugin,
    SystemBars,
    SystemBarsStyle,
} from "@capacitor/core";
import { clearLaunchPicture } from "$lib/launchPicture";
import { contrastRatio, parseHexColor } from "./contrast";
import {
    DEFAULT_THEME_COLORS,
    themeColorsToCssVars,
    ALL_MANAGED_CSS_VARS,
    type ThemeColors,
} from "./themePalette";

export type Theme = "dark" | "light" | "amoled";

export function normalizeTheme(value: string | null): Theme {
    if (value === "light") return "light";
    if (value === "amoled") return "amoled";
    return "dark";
}

/**
 * Force reduced motion via a root attribute, mirroring how applyTheme sets
 * data-theme. `app.css` targets `:root[data-reduce-motion="true"]` with the
 * same suppression the OS `@media (prefers-reduced-motion)` block uses, so the
 * in-app toggle can reduce motion even when the OS makes no such request.
 *
 * Off deletes the attribute rather than writing "false": the CSS selector keys
 * on the literal "true", and a lingering `data-reduce-motion="false"` would be
 * dead attribute noise. Lives here (not in motionPreference.ts) because
 * settings.svelte already imports theme.ts — importing motionPreference from
 * settings would close a cycle (motionPreference reads the settings store).
 */
export function applyReduceMotion(on: boolean): void {
    if (typeof document === "undefined") return;
    if (on) document.documentElement.dataset.reduceMotion = "true";
    else delete document.documentElement.dataset.reduceMotion;
}

/**
 * Streamer mode: a root attribute that `app.css` keys on to blur anything
 * marked `.streamer-hide` (own account id, emails, recovery key, tokens).
 * Off deletes the attribute, like applyReduceMotion.
 */
export function applyStreamerMode(on: boolean): void {
    if (typeof document === "undefined") return;
    if (on) document.documentElement.dataset.streamerMode = "true";
    else delete document.documentElement.dataset.streamerMode;
}

/** Colours the browser's bars like the page, and gives the app's status and
 *  navigation bar icons that stay readable on it. */
function applyBarColor(background: string): void {
    document
        .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.setAttribute("content", background);
    if (!Capacitor.isNativePlatform()) return;
    void colourSystemBars(background);
}

interface WindowColorPlugin {
    set(options: { color: string }): Promise<void>;
}
const WindowColor = registerPlugin<WindowColorPlugin>("WindowColor");

async function colourSystemBars(background: string): Promise<void> {
    // An older Android app that got this page as an update can't colour the window
    // behind the bars, so it keeps the icons that match the system's colour.
    const isAndroid = Capacitor.getPlatform() === "android";
    if (isAndroid && !Capacitor.isPluginAvailable("WindowColor")) return;

    await SystemBars.setStyle({ style: systemBarsStyle(background) });
    // last, because setStyle also resets the window's colour
    if (isAndroid) await WindowColor.set({ color: background });
}

/** `Dark` means light icons, for a dark background. */
export function systemBarsStyle(background: string): SystemBarsStyle {
    const whiteIsReadable =
        contrastRatio(background, "#ffffff") >
        contrastRatio(background, "#000000");
    return whiteIsReadable ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
}

export function applyTheme(theme: Theme): void {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = theme;
    applyBarColor(DEFAULT_THEME_COLORS[theme].background);
}

/**
 * Serialize a ThemeColors map to inline CSS custom property declarations.
 * Returns a string like "--zam-bg:#000000;--zam-bg-rgb:0 0 0;..."
 * with the SAME set of vars that applyThemeColors would set on the root element.
 * Empty/null colors → returns "".
 */
export function themeColorsToCssText(colors: ThemeColors | null): string {
    if (!colors || Object.keys(colors).length === 0) return "";
    const pairs = themeColorsToCssVars(colors);
    return pairs.map(([prop, value]) => `${prop}:${value};`).join("");
}

/**
 * Apply a custom color preset as inline custom properties on the root element,
 * or clear all managed overrides when passed null. Inline styles beat the
 * stylesheet :root blocks, so a preset overrides whichever base theme is active.
 * Always clears every managed var first so switching presets never leaves a
 * stale override behind.
 */
export function applyThemeColors(colors: ThemeColors | null): void {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    for (const v of ALL_MANAGED_CSS_VARS) root.style.removeProperty(v);
    if (!colors) return;
    for (const [prop, value] of themeColorsToCssVars(colors)) {
        root.style.setProperty(prop, value);
    }
}

/** The preset on screen, to notice a real change; null before the first one. */
let appliedPreset: string | null = null;

/**
 * Apply a theme preset = base theme + optional color overrides.
 * Sets the data-theme attribute and theme-color meta tag, then applies
 * any custom color overrides as inline styles. Pass null for colors to
 * apply the base theme with no overrides.
 */
export function applyPreset(
    base: Theme,
    colors: Partial<ThemeColors> | null,
): void {
    const preset = base + themeColorsToCssText(colors);
    // The app's next start must not open with a picture in the old colours.
    if (appliedPreset !== null && preset !== appliedPreset)
        clearLaunchPicture();
    appliedPreset = preset;
    applyTheme(base);
    applyThemeColors(colors);
    const background = colors?.background;
    if (
        typeof document !== "undefined" &&
        background &&
        parseHexColor(background)
    )
        applyBarColor(background);
}
