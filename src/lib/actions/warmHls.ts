import { onceNear } from "$lib/actions/cancelOffscreenImage";
import {
    dropWarmPlayer,
    prefersNativeHls,
    primePlaylist,
    warmPlayer,
} from "$lib/utils/hlsPlayer";
import { jumpIntent } from "$lib/utils/jumpIntent";
import { isMeteredConnection } from "$lib/utils/networkMetered";

/** A card that is removed again within this time fetches nothing. */
const NEAR_DELAY_MS = 300;

/**
 * Svelte action for the button that stands in for an unplayed HLS video: gets
 * the playlist when the card is near, and the start of the video when the user
 * points at it, presses it or focuses it. On a metered connection, and where
 * the browser plays HLS itself, it does nothing. Null: there is no HLS video.
 */
export function warmHls(node: HTMLElement, url: string | null) {
    let current: string | null = null;
    let stopNear: (() => void) | undefined;
    let nearTimer: ReturnType<typeof setTimeout> | undefined;

    function start(next: string | null) {
        stopNear?.();
        stopNear = undefined;
        clearTimeout(nearTimer);
        current =
            next && !prefersNativeHls(document.createElement("video"))
                ? next
                : null;
        if (!current) return;
        const near = current;
        stopNear = onceNear(node, () => {
            nearTimer = setTimeout(() => {
                if (!isMeteredConnection()) primePlaylist(near);
            }, NEAR_DELAY_MS);
        });
    }

    const warm = () => {
        if (current && !isMeteredConnection()) warmPlayer(current);
    };
    // jumpIntent leaves touch out: for a finger, the press is the first sign.
    const onPointerDown = (e: PointerEvent) => {
        if (e.pointerType === "touch") warm();
    };
    // The touch became a scroll.
    const onPointerCancel = () => {
        if (current) dropWarmPlayer(current);
    };

    const pointing = jumpIntent(node, warm);
    node.addEventListener("focus", warm);
    node.addEventListener("pointerdown", onPointerDown);
    node.addEventListener("pointercancel", onPointerCancel);
    start(url);

    return {
        update(next: string | null) {
            if (next !== url) start((url = next));
        },
        // Leaves the warm player alone: a press replaces this button with the
        // <video> that is about to take it. Unused, it ends by its own timer.
        destroy() {
            start(null);
            pointing.destroy();
            node.removeEventListener("focus", warm);
            node.removeEventListener("pointerdown", onPointerDown);
            node.removeEventListener("pointercancel", onPointerCancel);
        },
    };
}
