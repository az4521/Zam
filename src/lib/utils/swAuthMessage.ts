// Plain-data copies of account fields for service-worker messages.
//
// postMessage uses the structured clone algorithm, which rejects Svelte 5
// $state proxies (DataCloneError). Values read from the accounts store must be
// copied to plain objects/primitives before they go into a message.

import type { OAuthSessionInfo } from "$lib/utils/accounts";

/** A plain (non-proxy) copy of an OAuth session record, or null when absent. */
export function plainOauth(
    oauth: OAuthSessionInfo | null | undefined,
): OAuthSessionInfo | null {
    if (!oauth) return null;
    return JSON.parse(JSON.stringify(oauth)) as OAuthSessionInfo;
}

/** A plain number for the access-token expiry, or null when unknown. */
export function plainExpiresAt(value: unknown): number | null {
    return typeof value === "number" ? value : null;
}
