import { Capacitor } from "@capacitor/core";
import { isIosDevice } from "./installPrompt";

/**
 * True in the Capacitor Android or iOS shell. Native features with a port on
 * both platforms (calls, link previews, file sink, history prefetch, proxy,
 * media saving, debug toggle, plugin sockets) gate on this; Android-only ones
 * (APK/web-bundle updates, UnifiedPush, screen share, native plugin code)
 * keep checking for "android".
 */
export function isMobileNative(): boolean {
    try {
        const platform = Capacitor.getPlatform();
        return platform === "android" || platform === "ios";
    } catch {
        return false;
    }
}

/** True in the Capacitor iOS shell only, not in the iOS PWA or Safari. */
export function isIos(): boolean {
    try {
        return Capacitor.getPlatform() === "ios";
    } catch {
        return false;
    }
}

/**
 * True on any iPhone or iPad: the native app, the Home Screen web app and
 * every browser. For limits of the device itself, such as memory: iOS kills a
 * page that uses too much, and shows "A problem repeatedly occurred" when the
 * reloaded page does it again.
 */
export function onIosDevice(): boolean {
    if (isIos()) return true;
    if (typeof navigator === "undefined") return false;
    return isIosDevice(navigator.userAgent, navigator.maxTouchPoints);
}

/**
 * True on any phone or tablet: the native apps, an installed web app and every
 * browser. For guesses about the device: how fast its network lets a call start
 * sending, which noise model its CPU keeps up with.
 */
export function onPhone(): boolean {
    if (isMobileNative() || onIosDevice()) return true;
    return (
        typeof navigator !== "undefined" && /Android/.test(navigator.userAgent)
    );
}
