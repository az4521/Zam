/**
 * Pure helpers for a room widget shown in its own window (pop-out or
 * picture-in-picture). The store that owns the windows is
 * src/lib/stores/widgetWindows.svelte.ts; electron/main.cjs matches the frame
 * name prefixes below, so they must stay in step with it.
 */

export type WidgetWindowKind = "popout" | "pip";

/** Frame-name prefix per kind. The page appends a counter so two windows never share a name. */
export const WIDGET_WINDOW_FRAME: Record<WidgetWindowKind, string> = {
    popout: "zam-widget-popout",
    pip: "zam-widget-pip",
};

/** Size asked for when the window opens. The desktop app uses the same numbers (electron/main.cjs). */
export const WIDGET_WINDOW_SIZE: Record<
    WidgetWindowKind,
    { width: number; height: number }
> = {
    popout: { width: 960, height: 640 },
    pip: { width: 480, height: 360 },
};

/** Key of a widget's window in the store: one window per widget per room. */
export function widgetWindowKey(roomId: string, widgetId: string): string {
    return `${roomId}|${widgetId}`;
}

/** A unique window.open name for a kind, given a running counter. */
export function widgetWindowFrameName(
    kind: WidgetWindowKind,
    seq: number,
): string {
    return `${WIDGET_WINDOW_FRAME[kind]}-${seq}`;
}
