// Waits for the real content of a hidden-history placeholder (see
// hiddenHistory.ts), so a notification can show it instead of the "_" body.
// Polls the event rather than importing SDK event enums, so the app shell
// keeps its SDK boundary.

import { isHiddenHistoryPlaceholder } from "./hiddenHistory";

/** The part of a MatrixEvent this needs (structural, so tests can fake it). */
export interface HiddenEditSource {
    getContent(): Record<string, unknown>;
}

/**
 * Call `then` once the event's content is no longer the placeholder (its edit
 * has been applied), or after `timeoutMs`, whichever comes first. The caller
 * must still handle a placeholder when `then` runs on timeout.
 */
export function whenHiddenEditArrives(
    event: HiddenEditSource,
    then: () => void,
    timeoutMs = 3000,
    intervalMs = 250,
): void {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
        if (
            !isHiddenHistoryPlaceholder(event.getContent()) ||
            Date.now() >= deadline
        ) {
            then();
            return;
        }
        setTimeout(tick, intervalMs);
    };
    setTimeout(tick, intervalMs);
}
