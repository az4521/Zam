// What an account leaves in localStorage when it goes from this device.
//
// Everything stored under the account's name goes, except its preferences, so
// a new per-account key is covered without being listed here.

import { scopedKey } from "./scopedStorage";

/** Preferences, which the account finds again when it signs back in. */
const PREFERENCES = [
    "settings:",
    "layout.",
    "moe.crafty.matrix.sliding_sync",
] as const;

/**
 * Also kept when the server ended the session: the encryption store stays on
 * the device then (utils/sessionTeardown), and a widget's saved data and an
 * unsent message exist nowhere else.
 */
const KEPT_ON_EXPIRY = ["crypto:", "zam_widget_", "zam_outbox:"] as const;

/** Where matrix-js-sdk keeps the unsent messages of an unencrypted room. */
const PENDING_EVENTS_PREFIX = "mx_pending_events_";

const startsWithAny = (key: string, prefixes: readonly string[]) =>
    prefixes.some((prefix) => key.startsWith(prefix));

function sentBy(raw: string | null, userId: string): boolean {
    try {
        const events = JSON.parse(raw ?? "") as { sender?: unknown }[];
        return events.some((event) => event.sender === userId);
    } catch {
        return false;
    }
}

/** Remove an account's stored data. Never throws. */
export function clearAccountStorage(
    userId: string,
    options: { expired: boolean },
): void {
    const suffix = scopedKey("", userId);
    try {
        for (const key of Object.keys(localStorage)) {
            if (key.startsWith(PENDING_EVENTS_PREFIX)) {
                if (
                    !options.expired &&
                    sentBy(localStorage.getItem(key), userId)
                )
                    localStorage.removeItem(key);
                continue;
            }
            if (!key.endsWith(suffix) || startsWithAny(key, PREFERENCES))
                continue;
            if (options.expired && startsWithAny(key, KEPT_ON_EXPIRY)) continue;
            localStorage.removeItem(key);
        }
    } catch {
        // Storage unavailable (private mode): there is nothing to remove.
    }
}
