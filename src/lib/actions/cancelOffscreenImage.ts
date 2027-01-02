import { observeShared } from "$lib/utils/sharedIntersection";
import { inFullscreen, scrollParent } from "./unloadOffscreen";
import {
    nextImageCancel,
    type ImageCancelState,
} from "$lib/utils/offscreenImage";

/**
 * `observeShared` with the element that scrolls `node` as its root. Finding that
 * element reads computed styles. While rows are being added, each such read
 * makes the browser compute them again, so it waits for the next frame, when
 * all rows are in place.
 */
function observeInScroller(
    node: Element,
    rootMargin: string,
    listener: (entry: IntersectionObserverEntry) => void,
): () => void {
    let stop: (() => void) | undefined;
    const frame = requestAnimationFrame(() => {
        stop = observeShared(node, scrollParent(node), rootMargin, listener);
    });
    return () => {
        cancelAnimationFrame(frame);
        stop?.();
    };
}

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
 * Cancelling removes the `src` attribute, which aborts the request. An image
 * with width and height attributes keeps its box (holdShape). Removing the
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
    const broken = brokenImageFlag(node);
    // It may not have a src yet, either.
    holdShape(node);

    // Without IntersectionObserver nothing is ever cancelled, and the element
    // behaves as it did before the action existed.
    if (typeof IntersectionObserver !== "function") {
        return {
            update(next: string | null | undefined) {
                wanted = next;
            },
            destroy() {
                broken.destroy();
            },
        };
    }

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
            broken.set();
            node.removeAttribute("src");
        } else if (result.step.type === "restore") {
            if (node.getAttribute("src") !== wanted && wanted) {
                broken.clear();
                node.setAttribute("src", wanted);
            }
        }
        watch(state.cancelled);
    }

    const stopNear = observeInScroller(node, CANCEL_MARGIN, (entry) => {
        // A fullscreen element is drawn outside its scroller, so it reads as
        // gone; it is never cancelled.
        near = entry.isIntersecting || inFullscreen(node);
        apply();
    });
    const stopView = observeInScroller(node, "0px", (entry) => {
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
            broken.destroy();
        },
    };
}

/**
 * Keep the box the `width` and `height` attributes reserve. Browsers take the
 * ratio from them only while the image has something to load: without a `src`
 * WebKit draws one line of alt text instead, so every image above the view
 * shrank to that and grew again on the way back in, moving the timeline.
 * An inline style is always honoured. It also beats the picture's own ratio, so
 * it comes off once the image loads (releaseShape).
 */
function holdShape(node: HTMLImageElement) {
    const width = Number(node.getAttribute("width"));
    const height = Number(node.getAttribute("height"));
    if (width > 0 && height > 0)
        node.style.aspectRatio = `${width} / ${height}`;
}

/**
 * Let a loaded image take its own ratio. The attributes come from the sender
 * and can be wrong (a photo sent with its unrotated size), which left it small
 * between empty bars.
 */
function releaseShape(node: HTMLImageElement) {
    node.style.removeProperty("aspect-ratio");
}

/** Set on a timeline `<img>` that has nothing good to paint; see app.css. */
export const BROKEN_IMAGE_ATTR = "data-img-broken";

/**
 * Keep the browser's broken-image look off a tile. An `<img>` with alt text
 * draws a broken glyph plus the alt (often the file name) when its load fails
 * or it has no `src`, on top of the blurred stand-in the tile paints as its
 * background. Both happen on the way to a good image: the media retry heals a
 * failed load after a backoff, and cancelling above removes `src` until the
 * row is near again.
 *
 * Neither `alt=""` nor removing `src` clears the glyph in Chromium once the
 * load has failed, so the element is flagged instead and app.css replaces
 * what it paints (CSS `content`) with nothing, leaving the background. src
 * and alt are untouched, so the healers and screen readers see them as
 * before. The flag goes on a failure or a cancel and comes off on the next
 * load, or when a cancelled src is restored (a loading image paints nothing
 * anyway, and a progressive one should show as it arrives).
 */
function brokenImageFlag(node: HTMLImageElement) {
    const set = () => {
        holdShape(node);
        node.setAttribute(BROKEN_IMAGE_ATTR, "");
    };
    const clear = () => node.removeAttribute(BROKEN_IMAGE_ATTR);
    const loaded = () => {
        releaseShape(node);
        clear();
    };
    node.addEventListener("error", set);
    node.addEventListener("load", loaded);
    return {
        set,
        clear,
        destroy() {
            node.removeEventListener("error", set);
            node.removeEventListener("load", loaded);
        },
    };
}

/**
 * Run `onNear` once, when `node` first comes within `margin` of its scroller
 * (immediately where there is no IntersectionObserver). Returns a
 * stop function that also prevents the call if it has not happened yet.
 * Used to hold a row's network requests until the row is actually near.
 */
export function onceNear(
    node: Element,
    onNear: () => void,
    margin = CANCEL_MARGIN,
): () => void {
    if (typeof IntersectionObserver !== "function") {
        onNear();
        return () => {};
    }
    let done = false;
    let release: (() => void) | undefined;
    // An observer may report synchronously, before `release` exists.
    release = observeInScroller(node, margin, (entry) => {
        if (done || !entry.isIntersecting) return;
        done = true;
        release?.();
        onNear();
    });
    if (done) release();
    return () => {
        done = true;
        release?.();
    };
}
