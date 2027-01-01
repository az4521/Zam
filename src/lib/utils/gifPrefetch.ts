/**
 * Pure pieces of GIF prefetching. Nothing here fetches on its own: the caller
 * starts a load only once the user has shown intent (see prefetchGifs in
 * stores/gifPrefetch.ts), so no request reaches the GIF provider before it.
 */

import type { GifPage } from "$lib/utils/klipy";
import { corsModeFor } from "$lib/utils/gifCorsHosts";

/** How long a prefetched listing is kept and a repeat intent is ignored. */
export const PREFETCH_TTL_MS = 120_000;

/** The trending page-1 listing KLIPY is asked for ahead of the picker opening.
 *  Started only by prefetchGifs (stores/gifPrefetch.ts) on a user's intent. */
export const trendingPrefetch = createPrefetcher<GifPage>();
/** The same for Tenor, while that is the site picked in the GIFs tab. */
export const tenorPrefetch = createPrefetcher<GifPage>();

/** Tiles whose images are warmed after a prefetch. */
export const PREFETCH_IMAGE_COUNT = 12;

export interface Prefetcher<T> {
    /** Start `load` unless one ran or is running within the TTL. */
    start(load: () => Promise<T>): void;
    /**
     * Hand the prefetch over, once. Resolves at once when the value is in
     * hand; when the load is still in flight, the returned promise settles
     * with its outcome, so the caller can join it instead of asking again.
     * Rejects when that load failed. Null when nothing is prefetched or the
     * value is older than the TTL.
     */
    claim(): Promise<T> | null;
}

export function createPrefetcher<T>(
    ttlMs: number = PREFETCH_TTL_MS,
    now: () => number = () => Date.now(),
): Prefetcher<T> {
    // When the last start() began: repeat intent within the window is a no-op,
    // whether or not the result is still waiting to be claimed.
    let startedAt: number | null = null;
    // The latest start's load, until it is claimed or fails.
    let flight: Promise<T> | null = null;
    // The latest start's value, once it has arrived and is not yet claimed.
    let ready: { value: T; at: number } | null = null;

    return {
        start(load) {
            const t = now();
            if (startedAt !== null && t - startedAt <= ttlMs) return;
            startedAt = t;
            ready = null;
            const job = new Promise<T>((resolve) => resolve(load()));
            flight = job;
            job.then(
                (value) => {
                    // Only a load nobody has claimed yet keeps its value.
                    if (flight === job) ready = { value, at: now() };
                },
                () => {
                    // A failed attempt may be retried by the next intent.
                    if (flight === job) flight = null;
                    startedAt = null;
                },
            );
        },
        claim() {
            const job = flight;
            if (!job) return null;
            flight = null;
            if (ready) {
                const { value, at } = ready;
                ready = null;
                return now() - at <= ttlMs ? Promise.resolve(value) : null;
            }
            return job;
        },
    };
}

/** Ask the browser to fetch these images into its cache, so a tile that uses
 *  one later paints at once. Callers decide which URLs and when. */
export function warmImages(urls: readonly string[]): void {
    for (const url of urls) {
        const img = new Image();
        // Same CORS mode as the tile, so the warmed response is the one reused.
        const cors = corsModeFor(url);
        if (cors) img.crossOrigin = cors;
        img.src = url;
    }
}

/** The first `limit` image URLs worth warming for a page of tiles: a video
 *  tile's poster, else its still. Unique, in list order. */
export function preloadUrlsFor(
    items: readonly {
        previewUrl: string;
        previewVideoUrl?: string;
        previewPosterUrl?: string;
    }[],
    limit: number,
): string[] {
    const out = new Set<string>();
    for (const item of items) {
        if (out.size >= limit) break;
        const url = item.previewVideoUrl
            ? item.previewPosterUrl
            : item.previewUrl;
        if (url) out.add(url);
    }
    return [...out];
}
