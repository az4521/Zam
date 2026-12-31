import { Capacitor } from "@capacitor/core";
import { runtimeConfig } from "$lib/runtimeConfig";

/** Default homeserver shown in the login form. */
export const DEFAULT_HOMESERVER = "https://matrix.org";

/**
 * Default homeserver shown when running as an APK, installed PWA, or Electron
 * app. Someone building the apps for their own server sets
 * `VITE_DEFAULT_HOMESERVER` at build time, since the apps never read
 * config.json.
 */
export const INSTALLED_APP_DEFAULT_HOMESERVER: string =
    import.meta.env.VITE_DEFAULT_HOMESERVER || "https://matrix.org";

type StandaloneNavigator = Navigator & { standalone?: boolean };

/** Whether the login page is running inside one of the installed app shells. */
export function isInstalledApp(): boolean {
    if (Capacitor.isNativePlatform()) return true;
    if (typeof window === "undefined" || typeof navigator === "undefined")
        return false;

    return (
        window.desktop !== undefined ||
        /electron/i.test(navigator.userAgent) ||
        window.matchMedia?.("(display-mode: standalone)").matches === true ||
        (navigator as StandaloneNavigator).standalone === true
    );
}

/** Select the login-page default for the current runtime. */
export function getDefaultHomeserver(): string {
    const configured = runtimeConfig().defaultHomeserver;
    if (configured) return configured;
    return isInstalledApp()
        ? INSTALLED_APP_DEFAULT_HOMESERVER
        : DEFAULT_HOMESERVER;
}

/**
 * Whether the deployment pins sign-in to its own homeserver (config.json
 * `disable_custom_homeserver`), so sign-in has no server field.
 */
export function homeserverLocked(): boolean {
    return runtimeConfig().disableCustomHomeserver === true;
}

/** Whether the login screen offers to create an account (config.json
 *  `disable_registration`). */
export function registrationOffered(): boolean {
    return runtimeConfig().disableRegistration !== true;
}

/** Whether to offer settings about other homeservers. A server that doesn't
 *  federate has no use for them (config.json `disable_federation`). */
export function otherServersOffered(): boolean {
    return runtimeConfig().disableFederation !== true;
}
