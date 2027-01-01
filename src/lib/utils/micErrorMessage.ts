/**
 * Actionable text for a microphone failure at call join (audit IMP-5). The
 * call goes ahead without the mic; this says why and how to get it back.
 * getUserMedia rejects with a DOMException whose raw message ("Permission
 * denied", "Requested device not found") tells the user nothing about what to
 * do. Returns null for anything that is not a recognised microphone failure,
 * so the caller falls back to its generic error text.
 */
import { tForPlatform } from "$lib/i18n/appText";
import { t } from "$lib/i18n";
import type { ToastAction } from "$lib/stores/toasts.svelte";
import { systemSettingsOpener } from "$lib/systemSettings";

export function micErrorMessage(err: unknown): string | null {
    if (!(err instanceof DOMException)) return null;
    switch (err.name) {
        case "NotAllowedError":
        case "SecurityError":
            return tForPlatform(
                "micErrorMessage.microphoneAccessIsBlockedAllowIt",
            );
        case "NotFoundError":
        case "OverconstrainedError":
            return t("micErrorMessage.noMicrophoneFoundConnectOneOr");
        case "NotReadableError":
            return t("micErrorMessage.couldNotOpenYourMicrophoneAnother");
        default:
            return null;
    }
}

/** The button that goes with {@link micErrorMessage}: opens the system settings
 *  when they are what blocks the microphone. */
export function micErrorAction(err: unknown): ToastAction | undefined {
    const blocked =
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "SecurityError");
    const openSettings = blocked && systemSettingsOpener("microphone");
    if (!openSettings) return undefined;
    return { label: t("micErrorMessage.allowInSettings"), run: openSettings };
}
