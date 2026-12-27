/**
 * Pure rules for the on-device still cache of favourite GIFs (the IndexedDB
 * side is matrix/favouriteStillStore.ts). Sizes, caps and which stored
 * stills to drop are decided here so they can be tested without a browser.
 */

/** Stills kept per account, and the most bytes they may take. */
export const FAVOURITE_STILL_MAX_COUNT = 200;
export const FAVOURITE_STILL_MAX_BYTES = 4 * 1024 * 1024;
/** Longest edge of a stored still, in CSS pixels. */
export const FAVOURITE_STILL_MAX_EDGE = 240;
/** Encoder quality for the stored still. */
export const FAVOURITE_STILL_QUALITY = 0.7;

/** Stored stills are one of these: the encoder's output types we accept. */
export function isStillMime(mime: string): boolean {
    return mime === "image/webp" || mime === "image/jpeg";
}

/**
 * The stored size of a still: its longest edge at most `maxEdge`, aspect kept,
 * never larger than the source. Null for a source with no usable size.
 */
export function stillDimensions(
    width: number,
    height: number,
    maxEdge: number = FAVOURITE_STILL_MAX_EDGE,
): { width: number; height: number } | null {
    if (
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width <= 0 ||
        height <= 0
    ) {
        return null;
    }
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}

export interface StillEntry {
    key: string;
    /** When the still was last written or read (drives eviction: least recently used). */
    used: number;
    bytes: number;
}

/**
 * The keys to drop, least recently used first, until the rest fit both caps.
 * Entries are not changed; the caller deletes the keys returned.
 */
export function stillEvictions(
    entries: readonly StillEntry[],
    maxCount: number = FAVOURITE_STILL_MAX_COUNT,
    maxBytes: number = FAVOURITE_STILL_MAX_BYTES,
): string[] {
    let count = entries.length;
    let total = 0;
    for (const e of entries) total += e.bytes;
    const victims: string[] = [];
    const oldestFirst = [...entries].sort((a, b) => a.used - b.used);
    for (const e of oldestFirst) {
        if (count <= maxCount && total <= maxBytes) break;
        victims.push(e.key);
        count--;
        total -= e.bytes;
    }
    return victims;
}

/**
 * Stored stills whose favourite is gone. Nothing is stale until the favourites
 * list has loaded, and not while it is locked: an empty or old list then does
 * not mean the favourites were removed.
 */
export function staleStillUrls(
    storedUrls: readonly string[],
    favouriteUrls: ReadonlySet<string>,
    loaded: boolean,
    locked: boolean,
): string[] {
    if (!loaded || locked) return [];
    return storedUrls.filter((u) => !favouriteUrls.has(u));
}

/**
 * Whether a favourite's still may be captured now. Below the cap, always. At
 * the cap, only for one of the `cap` most recently starred favourites (rank 0
 * is the newest), so a long list does not capture and evict on every open.
 * `rank` is -1 for a GIF that is not a favourite.
 */
export function stillCaptureAllowed(
    stored: number,
    cap: number,
    rank: number,
): boolean {
    if (rank < 0) return false;
    return stored < cap || rank < cap;
}
