/**
 * The picture of the last screen that the Android app shows while it starts
 * (LaunchPicture.java). The page says when one may be saved and when it has
 * drawn its own first screen. Everything is a no-op elsewhere, and in an older
 * app that runs a newer web bundle.
 */
import { Capacitor, registerPlugin } from "@capacitor/core";

interface LaunchPicturePlugin {
    setAllowed(options: { allowed: boolean }): Promise<void>;
    pageReady(): Promise<void>;
    clear(): Promise<void>;
}

const LaunchPicture = registerPlugin<LaunchPicturePlugin>("LaunchPicture");

/** The app is on screen, and its session has not ended. */
let started = false;
/** What the app was told last; null before the first time. */
let sent: boolean | null = null;

/** Whether this is the Android app, in a version that has the picture. */
export function launchPictureAvailable(): boolean {
    return (
        Capacitor.getPlatform() === "android" &&
        Capacitor.isPluginAvailable("LaunchPicture")
    );
}

/** The signed-in app is up: pictures may be allowed from here on. */
export function startLaunchPicture(): void {
    started = true;
}

/** Whether leaving the app now may save a picture of the screen. */
export function setLaunchPictureAllowed(allowed: boolean): void {
    if (allowed && !started) return;
    if (allowed === sent || !launchPictureAvailable()) return;
    sent = allowed;
    LaunchPicture.setAllowed({ allowed }).catch(() => {});
}

/** The page shows its first screen, so the picture can go. */
export function launchPageReady(): void {
    if (launchPictureAvailable()) LaunchPicture.pageReady().catch(() => {});
}

/** Delete the saved picture, because the app no longer looks like it. */
export function clearLaunchPicture(): void {
    if (!launchPictureAvailable()) return;
    const allowed = sent;
    // Clearing also forbids new pictures.
    sent = false;
    LaunchPicture.clear().catch(() => {});
    if (allowed) setLaunchPictureAllowed(true);
}

/** The session ends: delete the picture and save none until the next one. */
export function forgetLaunchPicture(): void {
    sent = false;
    clearLaunchPicture();
    started = false;
}
