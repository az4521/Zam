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
// video request, which would hold its slot for the whole playback. (A download
// streamed to disk decrypts as it reads, so it does hold its slot throughout.)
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

// Small stand-in images (a sender's thumbnail, a few KB) get a lane of their
// own. In the shared lane they queued behind full-size downloads, so the
// thumbnail only arrived once the image it stood in for was nearly in. One
// extra request at a time stays within the connections left for sync.
const standInLane = createRequestLimiter(() => 1);

/** Run a small stand-in image request in its own lane, not behind full images. */
export function runStandInRequest<T>(
    fn: () => Promise<T>,
    signal?: AbortSignal,
): Promise<T> {
    return standInLane.run(fn, signal);
}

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
    fetchFn: typeof fetch = (input, init) => fetch(input, init),
): Promise<{ res: Response; raw: Blob | null }> {
    return runMediaRequest(async () => {
        const init: PriorityRequestInit = {
            headers,
            signal,
            priority: "low",
        };
        const res = await fetchFn(url, init);
        return { res, raw: res.ok ? await res.blob() : null };
    }, signal);
}
