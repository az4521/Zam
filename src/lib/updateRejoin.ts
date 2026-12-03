// Storage glue for utils/updateRejoin: every path that applies an update
// (desktop restart/bundle reload, Android bundle apply and APK install, the web
// reload) calls rememberCallForUpdate() right before it reloads or restarts.
// The call store registers what it is in through setUpdateRejoinSource(), so
// the update modules stay free of the call store's imports.
import {
    UPDATE_REJOIN_KEY,
    buildUpdateRejoinRecord,
    parseUpdateRejoinRecord,
    type UpdateRejoinRecord,
    type UpdateRejoinSnapshot,
} from "$lib/utils/updateRejoin";

let source: (() => UpdateRejoinSnapshot) | null = null;

/** The call store's current call. Returns an unregister. */
export function setUpdateRejoinSource(
    fn: () => UpdateRejoinSnapshot,
): () => void {
    source = fn;
    return () => {
        if (source === fn) source = null;
    };
}

/** An update is about to reload or restart the app: note the call we are in,
 *  if any, so the next start rejoins it. `maxAgeMs` overrides how long the
 *  record stays valid (the APK path needs longer than a reload). */
export function rememberCallForUpdate(maxAgeMs?: number): void {
    const record = source
        ? buildUpdateRejoinRecord(source(), Date.now(), maxAgeMs)
        : null;
    try {
        if (record)
            localStorage.setItem(UPDATE_REJOIN_KEY, JSON.stringify(record));
        else localStorage.removeItem(UPDATE_REJOIN_KEY);
    } catch {
        // No storage: the update still applies, just without the rejoin.
    }
}

/** The stored record, left in place: the caller clears it once it decides.
 *  A malformed record is dropped at once. */
export function readUpdateRejoinRecord(): UpdateRejoinRecord | null {
    try {
        const raw = localStorage.getItem(UPDATE_REJOIN_KEY);
        if (raw === null) return null;
        const record = parseUpdateRejoinRecord(raw);
        if (!record) localStorage.removeItem(UPDATE_REJOIN_KEY);
        return record;
    } catch {
        return null;
    }
}

/** Forget the record: the rejoin was decided, one way or the other. */
export function clearUpdateRejoinRecord(): void {
    try {
        localStorage.removeItem(UPDATE_REJOIN_KEY);
    } catch {
        // Nothing to clear without storage.
    }
}
