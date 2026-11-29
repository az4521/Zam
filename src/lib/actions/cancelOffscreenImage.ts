import { observeShared } from "$lib/utils/sharedIntersection";
import { inFullscreen, scrollParent } from "./unloadOffscreen";
import {
    nextImageCancel,
    type ImageCancelState,
} from "$lib/utils/offscreenImage";

/** A full scroller-height on each side: a row that is about to scroll in keeps
 *  its image in flight, one that has gone well past stops fetching it. */
export const CANCEL_MARGIN = "100% 0px";

/**
 * Svelte action: cancel a timeline `<img>`'s in-flight network fetch while it
 * is well out of view, and start it again on the way back in. Over Tor a
 * fetch that is queued behind others (head-of-line blocking) can hold a
 * fast scroll for seconds; cancelling the rows that left is what lets the
 * rows in view load.
 *
 * Cancelling removes the `src` attribute, which aborts the request. Layout is
 * left alone: width, height and aspect-ratio are never touched. Removing the
 * attribute does not fire `error` (only an empty `src` does), so the
 * createMediaRetry / media healer error paths do not run. Blob and data URLs
 * are never cancelled.
 *
 * `param` is the src the owner wants, passed as `use:cancelOffscreenImage={src}`.
 * It is the stash: when the owner changes src while the image is cancelled,
 * `update` takes the new value, so a stale src is never restored.
 *
 * `fetchpriority` follows the viewport (auto in view, low outside it) where
 * the browser supports the property; it is ignored elsewhere. Never "high":
 * that would tie with the sync long-poll.
 */
export function cancelOffscreenImage(
    node: HTMLImageElement,
    src: string | null | undefined,
) {
    let wanted = src;
    let state: ImageCancelState = { cancelled: false };
    let near = true;
    let mutations: MutationObserver | null = null;

    // Without IntersectionObserver nothing is ever cancelled, and the element
    // behaves as it did before the action existed.
    if (typeof IntersectionObserver !== "function") {
        return {
            update(next: string | null | undefined) {
                wanted = next;
            },
            destroy() {},
        };
    }

    const root = scrollParent(node);

    /** While cancelled, watch the `src` attribute: if the owner writes one
     *  (its update may land after ours), cancel it again at once. */
    function watch(on: boolean) {
        if (on && !mutations && typeof MutationObserver === "function") {
            mutations = new MutationObserver(() => apply());
            mutations.observe(node, {
                attributes: true,
                attributeFilter: ["src"],
            });
        } else if (!on && mutations) {
            mutations.disconnect();
            mutations = null;
        }
    }

    function apply() {
        const result = nextImageCancel(state, {
            near,
            wanted,
            loading: !node.complete,
            hasSrc: node.hasAttribute("src"),
        });
        state = result.state;
        if (result.step.type === "cancel") {
            node.removeAttribute("src");
        } else if (result.step.type === "restore") {
            if (node.getAttribute("src") !== wanted && wanted) {
                node.setAttribute("src", wanted);
            }
        }
        watch(state.cancelled);
    }

    const stopNear = observeShared(node, root, CANCEL_MARGIN, (entry) => {
        // A fullscreen element is drawn outside its scroller, so it reads as
        // gone; it is never cancelled.
        near = entry.isIntersecting || inFullscreen(node);
        apply();
    });
    const stopView = observeShared(node, root, "0px", (entry) => {
        // "auto" in view, not "high": an image must never tie with sync.
        node.fetchPriority = entry.isIntersecting ? "auto" : "low";
    });

    apply();

    return {
        update(next: string | null | undefined) {
            wanted = next;
            apply();
        },
        destroy() {
            stopNear();
            stopView();
            watch(false);
        },
    };
}

/**
 * Run `onNear` once, when `node` first comes within the cancel margin of its
 * scroller (immediately where there is no IntersectionObserver). Returns a
 * stop function that also prevents the call if it has not happened yet.
 * Used to hold a row's network requests until the row is actually near.
 */
export function onceNear(node: Element, onNear: () => void): () => void {
    if (typeof IntersectionObserver !== "function") {
        onNear();
        return () => {};
    }
    let done = false;
    let release: (() => void) | undefined;
    // An observer may report synchronously, before `release` exists.
    release = observeShared(
        node,
        scrollParent(node),
        CANCEL_MARGIN,
        (entry) => {
            if (done || !entry.isIntersecting) return;
            done = true;
            release?.();
            onNear();
        },
    );
    if (done) release();
    return () => {
        done = true;
        release?.();
    };
}
