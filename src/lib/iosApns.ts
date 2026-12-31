// Whether this iPhone build receives Apple push (APNs). A build signed with
// your own team and the aps-environment entitlement does (ios/README.md,
// "Signing with your own team"); the sideloaded one can't, and uses Bark,
// ntfy or the push PWA instead (iosSideloadPush.ts). Nothing at build time
// says which one is running, so registering is what tells them apart: without
// the entitlement iOS fails it at once. A build that got through once is
// remembered, so Settings knows before push has started.

import { PushNotifications } from "@capacitor/push-notifications";
import type { PluginListenerHandle } from "@capacitor/core";
import { isIos } from "$lib/utils/mobileNative";

const KEY = "zam_ios_apns";
/** Fired on window when a probe has just found APNs. */
export const IOS_APNS_EVENT = "zam-ios-apns";
/** How long to wait for iOS to answer (it needs the network to say yes). */
const PROBE_MS = 15_000;

/** Whether this iOS build has registered for APNs before. */
export function iosApnsAvailable(): boolean {
    if (!isIos()) return false;
    try {
        return localStorage.getItem(KEY) === "1";
    } catch {
        return false;
    }
}

/** Forget it: iOS refused a registration after all. */
export function forgetIosApns(): void {
    try {
        localStorage.removeItem(KEY);
    } catch {
        // Nothing stored then.
    }
}

/** Registers for APNs and reports whether iOS gave out a token. */
export async function probeIosApns(): Promise<boolean> {
    if (!isIos()) return false;
    if (iosApnsAvailable()) return true;
    let answer: (value: boolean) => void = () => {};
    const answered = new Promise<boolean>((resolve) => (answer = resolve));
    // Both attached before registering, so a quick answer isn't missed.
    const handles: PluginListenerHandle[] = await Promise.all([
        PushNotifications.addListener("registration", () => answer(true)),
        PushNotifications.addListener("registrationError", () => answer(false)),
    ]);
    const timer = setTimeout(() => answer(false), PROBE_MS);
    PushNotifications.register().catch(() => answer(false));
    const ok = await answered;
    clearTimeout(timer);
    for (const h of handles) void h.remove();
    if (ok) {
        try {
            localStorage.setItem(KEY, "1");
        } catch {
            // Probed again next launch.
        }
        // For whatever started before the answer came (pushKeys.ts).
        window.dispatchEvent(new Event(IOS_APNS_EVENT));
    }
    return ok;
}
