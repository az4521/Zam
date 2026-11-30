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
 *  if any, so the next start rejoins it. */
export function rememberCallForUpdate(): void {
    const record = source
        ? buildUpdateRejoinRecord(source(), Date.now())
        : null;
    try {
        if (record)
            localStorage.setItem(UPDATE_REJOIN_KEY, JSON.stringify(record));
        else localStorage.removeItem(UPDATE_REJOIN_KEY);
    } catch {
        // No storage: the update still applies, just without the rejoin.
    }
}

/** Read the record once and remove it, whatever happens next. */
export function takeUpdateRejoinRecord(): UpdateRejoinRecord | null {
    try {
        const raw = localStorage.getItem(UPDATE_REJOIN_KEY);
        if (raw === null) return null;
        localStorage.removeItem(UPDATE_REJOIN_KEY);
        return parseUpdateRejoinRecord(raw);
    } catch {
        return null;
    }
}
