// Makes the hls.js players, and can start one before its <video> exists, so that
// a video the user points at plays at once. A player without an element holds no
// hardware decoder, and it stops by itself after the first segment.

import type Hls from "hls.js";
import type { ErrorData } from "hls.js";
import { networkEstimate, noteTransfer } from "$lib/stores/networkEstimate";
import { hlsStartBandwidth } from "$lib/utils/networkEstimator";

/** How long a warmed player waits for its press. */
const WARM_MS = 30_000;

// Chromium also claims native HLS (old Android WebViews, and desktop since
// 142), but hls.js adapts better there; only Safari's own player is preferred.
export function prefersNativeHls(node: HTMLVideoElement): boolean {
    return (
        !/Chrom(e|ium)\//.test(navigator.userAgent) &&
        !!node.canPlayType("application/vnd.apple.mpegurl")
    );
}

/** hls.js, or null where it cannot play. Imported on first use: it is large,
 *  and most sessions play no such video. */
async function loadHls(): Promise<typeof Hls | null> {
    const HlsCtor = (await import("hls.js")).default;
    return HlsCtor.isSupported() ? HlsCtor : null;
}

/** A player that is loading `url`. Null: hls.js is unusable here. The worker is
 *  off: segments are small and mostly need no remuxing. */
async function createPlayer(url: string): Promise<Hls | null> {
    let HlsCtor: typeof Hls | null;
    try {
        HlsCtor = await loadHls();
    } catch (e) {
        console.warn("hls.js failed to load", e);
        return null;
    }
    if (!HlsCtor) return null;
    const player = new HlsCtor({
        enableWorker: false,
        // Load the first segment without waiting for an element.
        startFragPrefetch: true,
        // What earlier segments from this server measured, so that a later
        // video opens at the right quality.
        abrEwmaDefaultEstimate: hlsStartBandwidth(networkEstimate(url, "down")),
    });
    player.on(HlsCtor.Events.FRAG_LOADED, (_event, data) => {
        const { frag } = data;
        if (frag.type !== "main" || frag.sn === "initSegment") return;
        // A redirect (Bluesky) makes the first byte slow even when the segment
        // itself then comes from the browser's cache, and after a reload
        // nothing else tells the two apart. So none of them count.
        const xhr = data.networkDetails as XMLHttpRequest | null | undefined;
        if (xhr?.responseURL && xhr.responseURL !== new URL(frag.url).href)
            return;
        const { loaded, loading } = frag.stats;
        // One file can hold every segment, each a byte range of it.
        const range = frag.byteRange.length ? `#${frag.byteRange[0]}` : "";
        noteTransfer(frag.url + range, "down", {
            bytes: loaded,
            firstByteMs: loading.first - loading.start,
            bodyMs: loading.end - loading.first,
        });
    });
    player.loadSource(url);
    return player;
}

/** Calls `fn` for an error that ends playback. */
export function onFatalError(player: Hls, fn: (data: ErrorData) => void): void {
    // The class comes from the player, so that nothing here imports hls.js
    // before a video needs it.
    const { Events } = player.constructor as typeof Hls;
    player.on(Events.ERROR, (_event, data) => {
        if (data.fatal) fn(data);
    });
}

const primed = new Set<string>();

/** Put a master playlist in the HTTP cache and load hls.js. Once per URL and
 *  session; a failure is silent and may be tried again. */
export function primePlaylist(url: string): void {
    if (primed.has(url)) return;
    primed.add(url);
    void (async () => {
        try {
            if (!(await loadHls())) return;
            const res = await fetch(url, {
                credentials: "omit",
                referrerPolicy: "no-referrer",
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            // Only a body that was read to its end stays in the cache.
            await res.text();
        } catch {
            primed.delete(url);
        }
    })();
}

interface WarmSlot {
    url: string;
    player: Promise<Hls | null>;
    timer: ReturnType<typeof setTimeout>;
}

let warm: WarmSlot | null = null;

/** Empties the slot. A player still on its way is destroyed once it exists. */
function dropWarm(): void {
    if (!warm) return;
    const { player, timer } = warm;
    warm = null;
    clearTimeout(timer);
    void player.then((p) => p?.destroy());
}

/** Load the start of a video before its element exists. Holds one video at a
 *  time. */
export function warmPlayer(url: string): void {
    if (warm?.url === url) return;
    dropWarm();
    const slot: WarmSlot = {
        url,
        player: createPlayer(url),
        timer: setTimeout(dropWarm, WARM_MS),
    };
    warm = slot;
    // Once the player was handed over, its failures are the new owner's.
    const failed = () => {
        if (warm === slot) dropWarm();
    };
    void slot.player.then((p) => (p ? onFatalError(p, failed) : failed()));
}

export function dropWarmPlayer(url: string): void {
    if (warm?.url === url) dropWarm();
}

/** The warmed player for this URL, else a new one. The caller owns it and must
 *  destroy it. Null: hls.js is unusable here. */
export function openPlayer(url: string): Promise<Hls | null> {
    if (warm?.url !== url) return createPlayer(url);
    // Taken before anything is awaited, so that no second caller gets it too.
    const { player, timer } = warm;
    warm = null;
    clearTimeout(timer);
    return player;
}
