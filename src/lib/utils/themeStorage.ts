// Per-account localStorage keys for theme selection and its pre-paint cache.
// Kept free of store/SDK imports so logout and account removal can clear them
// without closing a dependency cycle (mirrors privateAccountDataStorage.ts).
//
// NOTE: `src/app.html` mirrors `THEME_BASE_KEY` and `THEME_VARS_KEY` inline in
// its pre-paint boot script (`settings:themeBase:<userId>` and
// `settings:themeVars:<userId>`); keep those names in sync.

import { removeScoped } from "$lib/utils/scopedStorage";

export const THEME_PRESETS_KEY = "settings:themePresets";
export const THEME_TOMBSTONES_KEY = "settings:themePresetTombstones";
export const ACTIVE_PRESET_KEY = "settings:activePreset";
export const LEGACY_THEME_KEY = "settings:theme";
export const THEME_BASE_KEY = "settings:themeBase";
export const THEME_VARS_KEY = "settings:themeVars";

/** Forget all cached theme state this device kept for `userId`. */
export function clearThemeCacheLocal(userId: string): void {
    removeScoped(THEME_PRESETS_KEY, userId);
    removeScoped(THEME_TOMBSTONES_KEY, userId);
    removeScoped(ACTIVE_PRESET_KEY, userId);
    removeScoped(LEGACY_THEME_KEY, userId);
    removeScoped(THEME_BASE_KEY, userId);
    removeScoped(THEME_VARS_KEY, userId);
}
