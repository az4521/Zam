import { noteTransfer } from "$lib/stores/networkEstimate";
import { getClient } from "./runtime";
import {
    createRequestLimiter,
    homeserverMediaLimit,
    type PriorityRequestInit,
} from "$lib/utils/requestLanes";
import { mediaKey, mediaKeysOf } from "$lib/utils/urgentMedia";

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

// The media of the message last jumped to. It goes ahead of everything queued:
// the media panel alone can have a whole grid waiting.
let urgentKeys: ReadonlySet<string> = new Set();

function isUrgent(url: string): boolean {
    if (urgentKeys.size === 0) return false;
    const key = mediaKey(url);
    return key !== null && urgentKeys.has(key);
}

/** Load the media of a message with this content next, whether it is already
 *  queued or asked for later. Replaces the message named before. */
export function prioritizeMediaOf(content: unknown): void {
    urgentKeys = new Set(mediaKeysOf(content));
    if (urgentKeys.size === 0) return;
    lane.recheck();
    standInLane.recheck();
}

// Uploads have lanes of their own, apart from the downloads: attaching many
// files must not fill the connections that sync needs. A thumbnail does not
// wait behind the files. Urgent here means that the user pressed Send.
const fileUploads = createRequestLimiter(() => 3);
const thumbnailUploads = createRequestLimiter(() => 1);

/** Upload an attached file in the file lane. A file that was sent (`urgent`)
 *  goes ahead of files that are only attached, and may be a fourth upload. */
export function runFileUpload<T>(
    fn: () => Promise<T>,
    signal: AbortSignal | undefined,
    urgent: () => boolean,
): Promise<T> {
    return fileUploads.run(fn, signal, urgent);
}

/** Call when the answer of a waiting upload's `urgent` may have changed. */
export const recheckFileUploads = fileUploads.recheck;

/** Upload an attachment's thumbnail, one at a time. */
export function runThumbnailUpload<T>(
    fn: () => Promise<T>,
    signal?: AbortSignal,
): Promise<T> {
    return thumbnailUploads.run(fn, signal);
}

/** Fetch priority for a media URL: low, so that it never competes with sync,
 *  except for the message the user jumped to. */
export function mediaPriority(url: string): "low" | "auto" {
    return isUrgent(url) ? "auto" : "low";
}

/** Run a small stand-in image request in its own lane, not behind full images. */
export function runStandInRequest<T>(
    url: string,
    fn: () => Promise<T>,
    signal?: AbortSignal,
): Promise<T> {
    return standInLane.run(fn, signal, () => isUrgent(url));
}

// How many requests have started in the media lane. Tells a download whether
// another one joined it.
let laneStarts = 0;

/** Run a media network request (fetch and body read) for `url` in the media
 *  lane. */
export function runMediaRequest<T>(
    url: string,
    fn: () => Promise<T>,
    signal?: AbortSignal,
): Promise<T> {
    return lane.run(
        () => {
            laneStarts++;
            return fn();
        },
        signal,
        () => isUrgent(url),
    );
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
    return runMediaRequest(
        url,
        async () => {
            const init: PriorityRequestInit = {
                headers,
                signal,
                priority: mediaPriority(url),
            };
            // Downloads side by side share the line, so each one alone reads
            // too slow. Only a download that had the lane to itself is noted.
            const alone = lane.active === 1;
            const mine = laneStarts;
            const start = performance.now();
            const res = await fetchFn(url, init);
            const first = performance.now();
            const raw = res.ok ? await res.blob() : null;
            if (raw && alone && laneStarts === mine) {
                noteTransfer(url, "down", {
                    bytes: raw.size,
                    firstByteMs: first - start,
                    bodyMs: performance.now() - first,
                });
            }
            return { res, raw };
        },
        signal,
    );
}
