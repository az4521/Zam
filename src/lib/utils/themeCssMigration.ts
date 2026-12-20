/**
 * Plans the one-time move of the retired device-wide custom CSS box into the
 * theme CSS of an account's presets. Pure: the store does the reading, the
 * saving and the toasts.
 *
 * The old value stays in localStorage as a backup; only the migration reads it.
 */

import {
    THEME_CSS_MAX,
    sanitizeThemeCss,
    themeCssWasChanged,
} from "./themeCss";
import {
    isBuiltinPreset,
    resolveActivePreset,
    type CustomPreset,
    type ThemeBase,
} from "./themePreset";
import { pickThemePresetName } from "./themePresetName";

export interface ThemeCssMigrationInput {
    /** The old custom CSS (device-wide localStorage "customCss"), null when never set. */
    oldCss: string | null;
    /** The old switch (device-wide "customCssEnabled"); true when never set. */
    enabled: boolean;
    /** The account's active preset name ("" when none). */
    activePreset: string;
    /** The account's custom presets. */
    presets: Readonly<Record<string, CustomPreset>>;
    /** Name to try for a new theme made from a built-in (deduped against presets). */
    newThemeName: string;
}

export type ThemeCssMigrationAction =
    /** Nothing to move (empty or switched off). */
    | { kind: "none" }
    /** Nothing survived sanitising: the old CSS stays on this device only. */
    | { kind: "dropped" }
    /** Over THEME_CSS_MAX once merged: left on this device only. */
    | { kind: "tooLarge" }
    /** Append the CSS to the active custom preset `name`. */
    | {
          kind: "update";
          name: string;
          css: string;
          partly: boolean;
      }
    /** Make a new custom preset `name` on `base` and activate it (`reuse`: it already exists). */
    | {
          kind: "create";
          name: string;
          base: ThemeBase;
          css: string;
          reuse: boolean;
          partly: boolean;
      };

export function planThemeCssMigration(
    input: ThemeCssMigrationInput,
): ThemeCssMigrationAction {
    const old = input.oldCss ?? "";
    if (!input.enabled || old.trim() === "") return { kind: "none" };
    if (old.length > THEME_CSS_MAX) return { kind: "tooLarge" };

    const sanitised = sanitizeThemeCss(old);
    if (sanitised === "") return { kind: "dropped" };
    const partly = themeCssWasChanged(old);

    const active = input.presets[input.activePreset];
    if (!isBuiltinPreset(input.activePreset) && active) {
        // A ";" on its own line between the two parts ends any dangling
        // statement (e.g. "@layer a" with no semicolon) so it cannot swallow
        // the migrated rules. The parser drops it.
        const merged = active.css
            ? `${active.css}\n;\n${sanitised}`
            : sanitised;
        const css = sanitizeThemeCss(merged);
        if (css === "") return { kind: "tooLarge" };
        return { kind: "update", name: input.activePreset, css, partly };
    }

    const base = resolveActivePreset(input.activePreset, input.presets).base;
    const choice = pickThemePresetName(
        input.newThemeName,
        { base, colors: {}, css: sanitised },
        input.presets,
        isBuiltinPreset,
    );
    return {
        kind: "create",
        name: choice.name,
        base,
        css: sanitised,
        reuse: choice.reuse,
        partly,
    };
}
