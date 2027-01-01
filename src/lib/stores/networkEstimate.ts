// What the app's own transfers say about the speed of each server. Kept in
// memory only, never stored: a rate measured on another network says nothing
// about this one. The rules are in utils/networkEstimator.

import {
    NetworkEstimator,
    type NetworkEstimate,
    type TransferDirection,
    type TransferSample,
} from "$lib/utils/networkEstimator";

const estimator = new NetworkEstimator();

/** Note a finished transfer. One that shared the line reads too low, so leave
 *  it out where the caller can tell. */
export function noteTransfer(
    url: string,
    dir: TransferDirection,
    sample: TransferSample,
): void {
    estimator.record(url, dir, sample, performance.now());
}

/** What is known about the server of `url`. Every reader needs a default of its
 *  own for null: nothing was loaded from there yet, the estimate is too old, or
 *  the platform reports no transfers. WebKit plays HLS itself and never tells
 *  how its segments loaded. */
export function networkEstimate(
    url: string,
    dir: TransferDirection,
): NetworkEstimate | null {
    return estimator.get(url, dir, performance.now());
}

/** Forget everything, because the network is another one. */
export function resetNetworkEstimates(): void {
    estimator.reset();
}

if (typeof window !== "undefined") {
    window.addEventListener("online", resetNetworkEstimates);
    const connection = (
        navigator as { connection?: EventTarget & { type?: string } }
    ).connection;
    // The event also fires for every small change of the browser's own speed
    // estimate, so only another kind of connection counts.
    let type = connection?.type;
    connection?.addEventListener?.("change", () => {
        if (connection.type === type) return;
        type = connection.type;
        resetNetworkEstimates();
    });
}
