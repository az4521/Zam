import type Hls from "hls.js";
import {
    onFatalError,
    openPlayer,
    prefersNativeHls,
} from "$lib/utils/hlsPlayer";

export interface HlsSource {
    url: string;
    /** A plain file to play instead when HLS cannot be played. */
    fallback: string | null;
}

// Plays an HLS (m3u8) playlist in a <video>, switching rendition with the
// connection. Safari and iOS play it natively. Everywhere else hls.js does,
// with the player actions/warmHls has started for this video if there is one.
// A null source detaches whatever is playing.
export function hlsSource(node: HTMLVideoElement, source: HlsSource | null) {
    let hls: Hls | null = null;
    let generation = 0;
    let current = source;
    let dropListeners: (() => void) | null = null;

    function teardown() {
        dropListeners?.();
        dropListeners = null;
        if (!hls) return;
        hls.destroy();
        hls = null;
    }

    function listenOnce(type: "error" | "loadedmetadata", fn: () => void) {
        node.addEventListener(type, fn, { once: true });
        dropListeners = () => node.removeEventListener(type, fn);
    }

    /** Carries on with the plain file from where HLS stopped. */
    function useFallback(fallback: string | null) {
        const at = node.currentTime;
        const pausedByUser = node.paused && at > 0;
        teardown();
        if (!fallback) return;
        if (at > 0) {
            listenOnce("loadedmetadata", () => {
                node.currentTime = at;
                // The element autoplays each new src.
                if (pausedByUser) node.pause();
            });
        }
        node.src = fallback;
    }

    async function attach(next: HlsSource | null) {
        const mine = ++generation;
        teardown();
        if (!next) return;
        const { url, fallback } = next;
        if (prefersNativeHls(node)) {
            listenOnce("error", () => useFallback(fallback));
            node.src = url;
            return;
        }
        const player = await openPlayer(url);
        // The element may have been detached or given a new url meanwhile.
        if (mine !== generation) {
            player?.destroy();
            return;
        }
        if (!player) {
            useFallback(fallback);
            return;
        }
        hls = player;
        onFatalError(player, (data) => {
            if (hls !== player) return;
            console.warn("HLS playback failed", data.type, data.details);
            useFallback(fallback);
        });
        player.attachMedia(node);
    }

    void attach(source);

    return {
        update(next: HlsSource | null) {
            // The caller builds a new object per render; only a new stream
            // may restart playback.
            if (
                next?.url === current?.url &&
                next?.fallback === current?.fallback
            )
                return;
            current = next;
            void attach(next);
        },
        destroy() {
            generation++;
            teardown();
        },
    };
}
