// Lookup for OUR OWN hidden-history placeholder that is still waiting for its
// initial edit. The send side (client.ts) owns the pending content and must
// register its lookup with setPendingLookup at startup. Kept in its own module
// so display code can use it without importing the SDK-facing client.
// See hiddenHistory.ts for the marker contract.

type PendingLookup = (eventOrTxnId: string) => unknown;

let lookup: PendingLookup | null = null;

/** Register the send side's lookup. Pass null to clear it. */
export function setPendingLookup(fn: PendingLookup | null): void {
    lookup = fn;
}

/**
 * The real content of our own placeholder still waiting for its edit, or
 * undefined when there is none (or no lookup is registered).
 */
export function pendingLookup(eventOrTxnId: string): unknown {
    if (!lookup) return undefined;
    try {
        return lookup(eventOrTxnId);
    } catch {
        return undefined;
    }
}
