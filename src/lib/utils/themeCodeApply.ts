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
import type { SharedPreset } from "./themeShare";
import { sanitizeThemeColors } from "./themePalette";
import { isBuiltinPreset } from "./themePreset";
import { pickThemePresetName } from "./themePresetName";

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
 * active. Reuses an identical existing preset instead of duplicating it.
 * Throws if the save is refused.
 */
export function activateSharedPreset(preset: SharedPreset): ActivatedPreset {
    const base = preset.name || t("themeColorEditor.imported");
    const colors = sanitizeThemeColors(preset.colors);
    const prevActive = settingsState.activePreset;
    const choice = pickThemePresetName(
        base,
        { base: preset.base, colors },
        settingsState.themePresets,
        isBuiltinPreset,
    );
    if (!choice.reuse) saveCustomPreset(choice.name, preset.base, colors);
    setActivePreset(choice.name);
    return { name: choice.name, reuse: choice.reuse, prevActive };
}

export function applyThemeFromShareCode(preset: SharedPreset): void {
    let applied: ActivatedPreset;
    try {
        applied = activateSharedPreset(preset);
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
