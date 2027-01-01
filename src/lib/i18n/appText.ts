import { Capacitor } from "@capacitor/core";
import { t, type MessageKey } from "$lib/i18n";

/** Keys that also have a `<key>.app` text, for the Android, iOS and desktop apps. */
type KeyWithAppText = {
    [Key in MessageKey]: `${Key}.app` extends MessageKey ? Key : never;
}[MessageKey];

/** Whether Zam runs as its own app. An installed web app still is the browser. */
export function isStandaloneApp(): boolean {
    return (
        Capacitor.isNativePlatform() ||
        (typeof window !== "undefined" && window.desktop !== undefined)
    );
}

/** Text that names the browser on the web, and not in the apps. */
export function tForPlatform(
    key: KeyWithAppText,
    params?: Parameters<typeof t>[1],
): string {
    return t(isStandaloneApp() ? `${key}.app` : key, params);
}
