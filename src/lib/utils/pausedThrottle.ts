/**
 * Slow a media download down while its player is paused with plenty buffered.
 *
 * Homeservers do not honour `Range` on media downloads (checked for tuwunel
 * and Synapse), so a download can't be dropped and picked up again later: that
 * would fetch the file from byte 0. It can't simply be left unread either. An
 * unread HTTP/2 stream fills its flow-control window, the proxy in front of
 * the homeserver gives up on it (nginx: `send_timeout`, 60 s), and the unread
 * bytes count against the window every other request on that connection
 * shares, sync included. So a paused download trickles: fast enough that the
 * server gets to send again well before it gives up, slow enough to leave the
 * connection to everything else.
 *
 * Chromium limits what this saves. It reads about 65 MB of a cacheable
 * response ahead of the page whatever the page does (measured, HTTP/1.1 and
 * HTTP/2; only a `Cache-Control: no-store` RESPONSE turns it off, and
 * re-labelling one in the service worker does not help). So a file smaller
 * than that still downloads whole while paused. Past it the server follows the
 * page's reads, sending again after at most ~5 MB of them.
 */

/** The part of a ReadableStream's reader this needs. */
interface ByteReader {
    read(): Promise<ReadableStreamReadResult<Uint8Array>>;
}

/** Seconds that must be buffered past the playhead before slowing down. */
export const PAUSED_BUFFER_SECONDS = 30;
/** Download rate while slowed down: 5 MB in 27 s, well inside 60 s. */
export const PAUSED_BYTES_PER_SECOND = 192 * 1024;
/** Longest single wait, whatever the size of the last chunk. */
const MAX_WAIT_MS = 30_000;
/** Slowed downloads at a time. Each can tie up several MB of the connection's
 *  shared window; past this many the rest download at full speed. */
export const MAX_THROTTLED = 2;

let throttled = 0;

/** Seconds buffered past the playhead, without a gap. */
export function bufferedAhead(
    media: Pick<HTMLMediaElement, "buffered" | "currentTime">,
): number {
    const { buffered, currentTime: t } = media;
    for (let i = 0; i < buffered.length; i++) {
        if (buffered.start(i) <= t && t < buffered.end(i))
            return buffered.end(i) - t;
    }
    return 0;
}

/**
 * `reader`, slowed to PAUSED_BYTES_PER_SECOND while `media` is paused with
 * PAUSED_BUFFER_SECONDS in hand. Playing or seeking ends a wait at once, and
 * so does `signal`, which must abort when the caller stops reading.
 */
export function throttleWhilePaused(
    reader: ByteReader,
    media: HTMLMediaElement,
    signal: AbortSignal,
): ByteReader {
    let holding = false;
    /** When the last chunk has been paid for at the slow rate. */
    let due = 0;

    const release = () => {
        if (!holding) return;
        holding = false;
        throttled--;
    };
    signal.addEventListener("abort", release, { once: true });

    const wanted = () =>
        !signal.aborted &&
        media.paused &&
        bufferedAhead(media) >= PAUSED_BUFFER_SECONDS;

    const wait = (ms: number) =>
        new Promise<void>((resolve) => {
            const done = () => {
                clearTimeout(timer);
                media.removeEventListener("play", done);
                media.removeEventListener("seeking", done);
                signal.removeEventListener("abort", done);
                resolve();
            };
            const timer = setTimeout(done, ms);
            media.addEventListener("play", done);
            media.addEventListener("seeking", done);
            signal.addEventListener("abort", done);
        });

    return {
        async read() {
            for (;;) {
                if (!wanted()) {
                    release();
                    break;
                }
                if (!holding) {
                    if (throttled >= MAX_THROTTLED) break;
                    holding = true;
                    throttled++;
                }
                const ms = due - Date.now();
                if (ms <= 0) break;
                await wait(ms);
            }
            try {
                const r = await reader.read();
                if (r.done) release();
                else
                    due =
                        Date.now() +
                        Math.min(
                            MAX_WAIT_MS,
                            (r.value.length / PAUSED_BYTES_PER_SECOND) * 1000,
                        );
                return r;
            } catch (err) {
                release();
                throw err;
            }
        },
    };
}
