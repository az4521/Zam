// Why the active theme font could not be applied, for the theme editor to show.
// Kept in a rune module so the editor re-renders when the reason changes;
// utils/themeFont.ts writes it, and null means the font is applied (or none
// is wanted).

export const themeFontStatus = $state<{ error: string | null }>({
    error: null,
});
