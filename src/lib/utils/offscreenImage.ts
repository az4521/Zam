/**
 * The decision behind cancelOffscreenImage (actions/cancelOffscreenImage.ts),
 * kept free of the DOM so it can be tested. An `<img>` whose network fetch is
 * still in flight when it leaves the scroller's margin has its `src` removed,
 * which cancels the request; it gets its `src` back on the way in. Only
 * network URLs are cancelled: a blob: or data: URL costs no request.
 */

/** Whether `src` is fetched over the network, so cancelling it saves a request. */
export function isNetworkImageUrl(
    src: string | null | undefined,
): src is string {
    return typeof src === "string" && /^https?:\/\//i.test(src);
}

export interface ImageCancelState {
    /** The `src` attribute was removed by us and not put back yet. */
    readonly cancelled: boolean;
}

export interface ImageCancelInput {
    /** Inside the generous margin around the scroller. */
    readonly near: boolean;
    /** The src the owning component wants (its current param, never a stale one). */
    readonly wanted: string | null | undefined;
    /** The image is still fetching (`!img.complete`). */
    readonly loading: boolean;
    /** The `src` attribute is present on the element right now. */
    readonly hasSrc: boolean;
}

export type ImageCancelStep =
    /** Leave the element alone. */
    | { readonly type: "none" }
    /** Remove the `src` attribute, which cancels the in-flight fetch. */
    | { readonly type: "cancel" }
    /** Set the `src` attribute back to `wanted`. */
    | { readonly type: "restore" };

export interface ImageCancelResult {
    readonly state: ImageCancelState;
    readonly step: ImageCancelStep;
}

const NONE: ImageCancelStep = { type: "none" };
const CANCEL: ImageCancelStep = { type: "cancel" };
const RESTORE: ImageCancelStep = { type: "restore" };

const LIVE: ImageCancelState = { cancelled: false };
const CANCELLED: ImageCancelState = { cancelled: true };

/**
 * One step of the cancel state machine. Call it on every visibility change,
 * every change of the wanted src, and whenever the element's `src` attribute
 * may have been written by its owner while cancelled.
 *
 * - Live and far, network src still loading: cancel.
 * - Cancelled and back near (or the wanted src is now local): restore.
 * - Cancelled and still far: keep cancelled; if the owner wrote a src
 *   meanwhile (`hasSrc`), cancel that one again.
 */
export function nextImageCancel(
    state: ImageCancelState,
    input: ImageCancelInput,
): ImageCancelResult {
    const network = isNetworkImageUrl(input.wanted);
    if (state.cancelled) {
        if (input.near || !network) {
            // A local src (blob: after a heal) loads from memory, so it is
            // always put back, even while far away.
            return {
                state: LIVE,
                step: input.wanted ? RESTORE : NONE,
            };
        }
        return { state, step: input.hasSrc ? CANCEL : NONE };
    }
    if (!input.near && network && input.loading) {
        return {
            state: CANCELLED,
            step: input.hasSrc ? CANCEL : NONE,
        };
    }
    return { state, step: NONE };
}
