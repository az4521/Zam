// Opens the page of the system's settings that holds Zam's own permissions.
import { openAndroidAppSettings } from "$lib/nativeCall";
import { isIos, isMobileNative } from "$lib/utils/mobileNative";

export type SystemPermission = "microphone" | "camera";

/** Null where Zam can't open them, such as on the web and on Linux. */
export function systemSettingsOpener(
    permission: SystemPermission,
): (() => void) | null {
    // iOS and Android have one page for all of an app's permissions.
    if (isIos()) return () => void window.open("app-settings:");
    if (isMobileNative()) return () => void openAndroidAppSettings();

    const desktop = window.desktop?.permissionSettings;
    if (!desktop?.available) return null;
    return () => desktop.open(permission);
}
