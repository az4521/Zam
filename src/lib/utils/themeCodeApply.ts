// Apply a theme that arrived as a share code in a chat message. Saves it as a
// custom preset under a name that never overwrites an existing one, makes it
// active, then offers an Undo that puts the previous theme back. The save and
// activate step is shared with the theme import box in settings/ThemeColorEditor
// (activateSharedPreset). Kept out of the settings UI so message code does not
// reach into it.

import { t } from "$lib/i18n";
import {
    settingsState,
    saveCustomPreset,
    setActivePreset,
    deleteCustomPreset,
} from "$lib/stores/settings.svelte";
import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
import { copyThemeFontToOwnServer } from "$lib/matrix/themeFont";
import type { SharedPreset } from "./themeShare";
import { sanitizeThemeColors } from "./themePalette";
import { isBuiltinPreset } from "./themePreset";
import { sanitizeThemeCss } from "./themeCss";
import { pickThemePresetName, type PresetNameChoice } from "./themePresetName";
import type { ThemeFont } from "./themeFont";
import type { ThemePresetSource } from "./themePreset";

export interface ActivatedPreset {
    /** The custom preset name now active. */
    name: string;
    /** True when an identical preset already existed, so nothing was created. */
    reuse: boolean;
    /** The active preset before this call, for Undo. */
    prevActive: string;
}

/**
 * Save a shared theme as a custom preset (never overwriting one) and make it
 * active. Reuses an identical existing preset instead of duplicating it, and
 * then copies nothing: a reused preset already has its font on this server.
 * The CSS is sanitised here and again when the preset is applied.
 * When a new preset is saved and the code carries a font, the font is copied
 * to the user's own homeserver first (a failed copy keeps the original mxc).
 * `options.source` marks the preset as installed from a repo theme (see
 * pickThemePresetName for how it affects reuse). Throws if the save is refused.
 */
export async function activateSharedPreset(
    preset: SharedPreset,
    options: { source?: ThemePresetSource } = {},
): Promise<ActivatedPreset> {
    const base = preset.name || t("themeColorEditor.imported");
    const colors = sanitizeThemeColors(preset.colors);
    const prevActive = settingsState.activePreset;
    const css = sanitizeThemeCss(preset.css);
    const source = options.source;
    const pick = (font: ThemeFont | undefined): PresetNameChoice =>
        pickThemePresetName(
            base,
            { base: preset.base, colors, font, css, source },
            settingsState.themePresets,
            isBuiltinPreset,
        );

    let choice = pick(preset.font);
    if (!choice.reuse) {
        const font = preset.font
            ? await copyThemeFontToOwnServer(preset.font)
            : undefined;
        // The copy takes time: the name may have been taken meanwhile.
        choice = pick(font ?? preset.font);
        if (!choice.reuse) {
            saveCustomPreset(
                choice.name,
                preset.base,
                colors,
                font ?? null,
                css || null,
                { source: source ?? null },
            );
        }
    }
    setActivePreset(choice.name);
    return { name: choice.name, reuse: choice.reuse, prevActive };
}

export async function applyThemeFromShareCode(
    preset: SharedPreset,
): Promise<void> {
    let applied: ActivatedPreset;
    try {
        applied = await activateSharedPreset(preset);
    } catch (err) {
        showErrorToast(
            err instanceof Error
                ? err.message
                : t("themeColorEditor.cannotImportPreset"),
        );
        return;
    }
    const { name, reuse, prevActive } = applied;

    showToast(t("themeCode.applied", { name }), {
        tone: "accent",
        action: {
            label: t("themeCode.undo"),
            run: () => {
                if (!reuse) deleteCustomPreset(name);
                setActivePreset(prevActive);
            },
        },
    });
}
