// Custom emoji and sticker thumbnails whose image has loaded (or failed). The
// pickers fade a thumbnail in the first time only. This outlives the pickers:
// they are rebuilt on every open, and the load event of an image that is still
// in the memory cache lands a few frames after the first paint, so a set per
// picker made every image fade in again.
import { SvelteSet } from "svelte/reactivity";

const LOADED_THUMBS_MAX = 5000;
const loadedThumbs = new SvelteSet<string>();

export function thumbLoaded(url: string): boolean {
    return loadedThumbs.has(url);
}

export function settleThumb(url: string) {
    if (loadedThumbs.has(url)) return;
    if (loadedThumbs.size >= LOADED_THUMBS_MAX) loadedThumbs.clear();
    loadedThumbs.add(url);
}
