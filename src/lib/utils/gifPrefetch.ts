/**
 * Pure pieces of GIF prefetching. Nothing here fetches on its own: the caller
 * starts a load only once the user has shown intent (see prefetchGifs in
 * stores/gifSearch.svelte.ts), so no request reaches the GIF provider before it.
 */

import type { GifPage } from "$lib/utils/klipy";

/** How long a prefetched listing is kept and a repeat intent is ignored. */
export const PREFETCH_TTL_MS = 120_000;

/** The trending page-1 listing KLIPY is asked for ahead of the picker opening.
 *  Started only by prefetchGifs (stores/gifPrefetch.ts) on a user's intent. */
export const trendingPrefetch = createPrefetcher<GifPage>();

/** Tiles whose images are warmed after a prefetch. */
export const PREFETCH_IMAGE_COUNT = 12;

export interface Prefetcher<T> {
    /** Start `load` unless one ran or is running within the TTL. */
    start(load: () => Promise<T>): void;
    /** The prefetched value, once, if it is still within the TTL. */
    take(): T | null;
}

export function createPrefetcher<T>(
    ttlMs: number = PREFETCH_TTL_MS,
    now: () => number = Date.now,
): Prefetcher<T> {
    // When the last start() began: repeat intent within the window is a no-op,
    // whether or not the result is still waiting to be taken.
    let startedAt: number | null = null;
    let ready: { value: T; at: number } | null = null;

    return {
        start(load) {
            const t = now();
            if (startedAt !== null && t - startedAt <= ttlMs) return;
            startedAt = t;
            new Promise<T>((resolve) => resolve(load())).then(
                (value) => {
                    ready = { value, at: now() };
                },
                () => {
                    // A failed attempt may be retried by the next intent.
                    startedAt = null;
                },
            );
        },
        take() {
            if (!ready) return null;
            const { value, at } = ready;
            ready = null;
            return now() - at <= ttlMs ? value : null;
        },
    };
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
