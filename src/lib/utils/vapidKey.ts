/** Decodes a base64url VAPID public key to its raw bytes. */
export function vapidKeyBytes(base64Url: string): Uint8Array {
    const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
    const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
}

/**
 * Whether a push subscription was made with this VAPID key. A deployment that
 * changes its key (config.json) leaves browsers subscribed under the old one,
 * which the push gateway can no longer sign for, so those must resubscribe.
 * An unknown key (older browsers do not expose it) counts as a match.
 */
export function subscriptionUsesKey(
    subscriptionKey: ArrayBuffer | null | undefined,
    base64Url: string,
): boolean {
    if (!subscriptionKey) return true;
    let wanted: Uint8Array;
    try {
        wanted = vapidKeyBytes(base64Url);
    } catch {
        return true;
    }
    const have = new Uint8Array(subscriptionKey);
    if (have.length !== wanted.length) return false;
    for (let i = 0; i < have.length; i++)
        if (have[i] !== wanted[i]) return false;
    return true;
}
