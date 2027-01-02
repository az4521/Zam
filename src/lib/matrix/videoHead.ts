import { runMediaRequest } from "./mediaLane";
import { openAuthedReader } from "./mediaStream";
import { captureClient, ownedClientOrThrow } from "./runtime";
import {
    VIDEO_HEAD_MAX,
    videoHeadBytes,
    videoHeadMime,
} from "$lib/utils/videoHead";

/**
 * The start of the homeserver video at `url`, just long enough to draw its
 * first picture, or null when none can come from it. The rest of the file is
 * not downloaded. Rejects when the download fails or `signal` aborts.
 */
export async function fetchVideoHead(
    url: string,
    signal: AbortSignal,
): Promise<Blob | null> {
    const owner = captureClient();
    return runMediaRequest(
        url,
        async () => {
            // The account may have changed while this waited for the lane.
            ownedClientOrThrow(owner);
            const request = new AbortController();
            const stop = () => request.abort(signal.reason);
            signal.addEventListener("abort", stop, { once: true });
            try {
                const reader = await openAuthedReader(url, {
                    signal: request.signal,
                });
                const buffer = new Uint8Array(VIDEO_HEAD_MAX);
                let held = 0;
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    const chunk = value.subarray(0, buffer.length - held);
                    buffer.set(chunk, held);
                    held += chunk.length;
                    const wanted = videoHeadBytes(buffer.subarray(0, held));
                    if (wanted === null) return null;
                    if (held >= wanted) break;
                }
                const head = buffer.subarray(0, held);
                return new Blob([head], { type: videoHeadMime(head) });
            } finally {
                signal.removeEventListener("abort", stop);
                // Also after enough bytes: this is what ends the download.
                request.abort();
            }
        },
        signal,
    );
}
