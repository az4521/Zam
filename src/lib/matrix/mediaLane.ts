import { getClient } from "./runtime";
import {
    createRequestLimiter,
    homeserverMediaLimit,
    type PriorityRequestInit,
} from "$lib/utils/requestLanes";

// Media downloads share one lane per page. The cap follows the homeserver's
// HTTP version (see requestLanes.ts), so media can never fill every connection
// that sync needs. Only the network part of a download runs in the lane: the
// lane is never held across decoding or decryption, and never by a streaming
// video request, which would hold its slot for the whole playback.
const lane = createRequestLimiter(() => {
    const hs = getClient()?.getHomeserverUrl();
    let origin = "";
    try {
        origin = hs ? new URL(hs).origin : "";
    } catch {
        origin = "";
    }
    return origin ? homeserverMediaLimit(origin) : 2;
});

/** Run a media network request (fetch and body read) in the media lane. */
export function runMediaRequest<T>(
    fn: () => Promise<T>,
    signal?: AbortSignal,
): Promise<T> {
    return lane.run(fn, signal);
}

/**
 * Fetch a homeserver media URL with the given headers in the media lane. The
 * body is read only for a 2xx response; `raw` is null otherwise, and the
 * caller decides what a failure status means.
 */
export function fetchLaneBlob(
    url: string,
    headers: Record<string, string>,
    signal?: AbortSignal,
): Promise<{ res: Response; raw: Blob | null }> {
    return runMediaRequest(async () => {
        const init: PriorityRequestInit = {
            headers,
            signal,
            priority: "low",
        };
        const res = await fetch(url, init);
        return { res, raw: res.ok ? await res.blob() : null };
    }, signal);
}
