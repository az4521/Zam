import type Hls from "hls.js";
import { networkEstimate, noteTransfer } from "$lib/stores/networkEstimate";
import { hlsStartBandwidth } from "$lib/utils/networkEstimator";

export interface HlsSource {
    url: string;
    /** A plain file to play instead when HLS cannot be played. */
    fallback: string | null;
}

// Chromium also claims native HLS (old Android WebViews, and desktop since
// 142), but hls.js adapts better there; only Safari's own player is preferred.
function prefersNativeHls(node: HTMLVideoElement): boolean {
    return (
        !/Chrom(e|ium)\//.test(navigator.userAgent) &&
        !!node.canPlayType("application/vnd.apple.mpegurl")
    );
}

// Plays an HLS (m3u8) playlist in a <video>, switching rendition with the
// connection. Safari and iOS play it natively. Everywhere else hls.js is
// loaded on first use. The worker is off: segments are small and mostly
// need no remuxing. A null source detaches whatever is playing.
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
        let HlsCtor: typeof Hls;
        try {
            HlsCtor = (await import("hls.js")).default;
        } catch (e) {
            console.warn("hls.js failed to load", e);
            if (mine === generation) useFallback(fallback);
            return;
        }
        // The element may have been detached or given a new url meanwhile.
        if (mine !== generation) return;
        if (!HlsCtor.isSupported()) {
            useFallback(fallback);
            return;
        }
        const player = new HlsCtor({
            enableWorker: false,
            // What earlier segments from this server measured, so that a later
            // video opens at the right quality.
            abrEwmaDefaultEstimate: hlsStartBandwidth(
                networkEstimate(url, "down"),
            ),
        });
        hls = player;
        player.on(HlsCtor.Events.FRAG_LOADED, (_event, { frag }) => {
            if (frag.type !== "main" || frag.sn === "initSegment") return;
            const { loaded, loading } = frag.stats;
            // One file can hold every segment, each a byte range of it.
            const range = frag.byteRange.length ? `#${frag.byteRange[0]}` : "";
            noteTransfer(frag.url + range, "down", {
                bytes: loaded,
                firstByteMs: loading.first - loading.start,
                bodyMs: loading.end - loading.first,
            });
        });
        player.on(HlsCtor.Events.ERROR, (_event, data) => {
            if (!data.fatal || hls !== player) return;
            console.warn("HLS playback failed", data.type, data.details);
            useFallback(fallback);
        });
        player.loadSource(url);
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
