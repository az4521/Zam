import {
    createWebmCanvasPlayer,
    type WebmCanvasPlayer,
} from "$lib/utils/webmCanvasPlayer";
import { scrollParent } from "./unloadOffscreen";

/** How far outside the scroller a GIF counts as visible (as playWhenVisible). */
const GIF_MARGIN = "200px 0px";

export interface WebmCanvasGifParams {
    /** The whole file's bytes, decrypted when the file is encrypted. */
    fetchBytes: () => Promise<Uint8Array>;
    /** True to keep it paused (a lightbox holds this copy, or the user paused it). */
    paused: boolean;
    /** The first frame is on the canvas. */
    onReady: () => void;
    /** The canvas cannot play it: the caller shows a <video> instead. */
    onFail: (err: unknown) => void;
}

/**
 * Svelte action: plays a GIF-like WebM on a `<canvas>` (webmCanvasPlayer.ts).
 * It plays while in or near the scroller's viewport and pauses while it is
 * paused or well away, the same rules as playWhenVisible for a <video>. The
 * player is destroyed when the node goes.
 */
export function webmCanvasGif(
    node: HTMLCanvasElement,
    params: WebmCanvasGifParams,
) {
    let current = params;
    let destroyed = false;
    let player: WebmCanvasPlayer | null = null;
    let visible = false;
    let observer: IntersectionObserver | null = null;

    function sync() {
        if (!player) return;
        if (current.paused || !visible) player.pause();
        else player.play();
    }

    function observe() {
        if (typeof IntersectionObserver !== "function") {
            visible = true;
            sync();
            return;
        }
        observer = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting;
                sync();
            },
            { root: scrollParent(node), rootMargin: GIF_MARGIN, threshold: 0 },
        );
        observer.observe(node);
    }

    current
        .fetchBytes()
        .then((bytes) => {
            if (destroyed) return undefined;
            return createWebmCanvasPlayer(node, bytes, {
                onError: (err) => {
                    if (!destroyed) current.onFail(err);
                },
            });
        })
        .then((p) => {
            if (!p) return;
            if (destroyed) {
                p.destroy();
                return;
            }
            player = p;
            current.onReady();
            observe();
        })
        .catch((err) => {
            if (!destroyed) current.onFail(err);
        });

    return {
        update(next: WebmCanvasGifParams) {
            current = next;
            sync();
        },
        destroy() {
            destroyed = true;
            observer?.disconnect();
            player?.destroy();
            player = null;
        },
    };
}
