// Requests for a signed-in account other than the active one: notification
// polls, token refreshes, avatars, sign-out. The page's own requests all go
// over the active account's Tor circuits, so with "Separate Tor circuits per
// account" on, the native app makes these over the other account's instead.
// Without that setting, and in a browser, this is plain fetch.

import { proxyBridge } from "$lib/proxyBridge";
import { createHostFetch } from "$lib/utils/hostFetch";

export function accountFetch(userId: string): typeof fetch {
    const bridge = proxyBridge();
    const request = bridge?.accountRequest;
    if (!bridge || !request) return (input, init) => fetch(input, init);
    return createHostFetch(
        { request, cancel: (id) => bridge.accountCancel?.(id) },
        userId,
    );
}

/** Whether accounts are kept on separate circuits right now. */
export async function accountsAreIsolated(): Promise<boolean> {
    try {
        const info = await proxyBridge()?.info();
        return !!(info?.isolated ?? info?.isolate);
    } catch {
        return false;
    }
}
