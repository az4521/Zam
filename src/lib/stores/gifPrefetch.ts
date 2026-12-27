// Starts loading the GIF picker's first page on the user's intent. This is the
// only path that asks the GIF provider for anything before the picker is
// opened: no fetch at app start or on opening a room. Callers are the GIF
// button's pointer/focus handlers and the picker panel opening.
import { settingsState } from "$lib/stores/settings.svelte";
import { KLIPY_SOURCE } from "$lib/stores/gifSearch.svelte";
import {
    PREFETCH_IMAGE_COUNT,
    preloadUrlsFor,
    trendingPrefetch,
} from "$lib/utils/gifPrefetch";

/**
 * Start loading the GIF picker's first page. Idempotent within the prefetch
 * window, so repeated intent (pointer enter, then focus, then press) costs one
 * request. Tiles' images are warmed only when GIF media is not set to go
 * through the homeserver, since that setting asks for media to stay off the
 * provider's CDN until a tile is shown.
 */
export function prefetchGifs(): void {
    trendingPrefetch.start(async () => {
        const page = await KLIPY_SOURCE.fetch("", 1, "gifs");
        if (settingsState.gifPickerMedia !== "homeserver") {
            for (const url of preloadUrlsFor(
                page.items,
                PREFETCH_IMAGE_COUNT,
            )) {
                new Image().src = url;
            }
        }
        return page;
    });
}
