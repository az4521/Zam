/**
 * The iframe `allow` list for a widget frame. Camera, microphone and screen
 * capture are granted only to a widget the user let use them, so a widget
 * never inherits the app's media permissions by default.
 */
export function widgetAllowAttribute(media: boolean): string {
    const base = "encrypted-media; autoplay; clipboard-write; fullscreen";
    return media ? `camera; microphone; display-capture; ${base}` : base;
}
