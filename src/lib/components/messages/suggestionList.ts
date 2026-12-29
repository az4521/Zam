/**
 * Shared look of the composer's `/`, `@` and `:` suggestion lists. Capped in
 * height and scrollable so a long list (all slash commands) stays on screen;
 * picks commit on click, so a touch drag scrolls instead of selecting.
 * `relative` makes the list the rows' offsetParent for keepSelectedVisible.
 */
export const SUGGESTION_LIST_CLASS =
    "relative max-h-[min(18rem,40vh,max(6rem,calc(var(--fitted-height,100vh)_-_12rem)))] overflow-y-auto overscroll-contain bg-zam-backgroundSecondary border border-zam-divider rounded-lg shadow-lg";
