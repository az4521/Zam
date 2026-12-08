import { scrollParent } from "./unloadOffscreen";
import { onceNear } from "./cancelOffscreenImage";

/** How far outside the scroller a GIF tile counts as visible. */
const GIF_MARGIN = "200px 0px";

/** Forces a media element muted at zero volume, and back again on any
 *  `volumechange` (controls, media keys, OS controls). */
export function silenceMedia(node: HTMLMediaElement): () => void {
    const silence = () => {
        if (!node.muted) node.muted = true;
        if (node.volume !== 0) node.volume = 0;
    };
    silence();
    node.addEventListener("volumechange", silence);
    return () => node.removeEventListener("volumechange", silence);
}

/**
 * Svelte action for a GIF-like `<video>`, which never makes sound. It is
 * forced muted at zero volume, and forced back whenever a `volumechange`
 * arrives (media keys or OS controls may unmute it); the element has no
 * controls to do that itself. It plays while in or near the scroller's
 * viewport and pauses once it is well away. Play rejections (a refused
 * autoplay, a detached element) are swallowed.
 */
export function playWhenVisible(
    node: HTMLVideoElement,
    isUserPaused: () => boolean = () => false,
) {
    const unsilence = silenceMedia(node);
    const play = () => {
        if (isUserPaused()) return;
        if (!node.muted) node.muted = true;
        const p = node.play() as Promise<void> | undefined;
        p?.catch(() => {});
    };
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "function") {
        play();
    } else {
        observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) play();
                else node.pause();
            },
            { root: scrollParent(node), rootMargin: GIF_MARGIN, threshold: 0 },
        );
        observer.observe(node);
    }
    return {
        destroy() {
            unsilence();
            observer?.disconnect();
            node.pause();
        },
    };
}

/**
 * Svelte action: calls `onNear` once when the node comes near the scroller's
 * viewport (onceNear's cancel margin). `null` attaches nothing. Changing the
 * value re-arms it.
 */
export function whenNear(node: Element, onNear: (() => void) | null) {
    let stop: (() => void) | null = null;
    const arm = (fn: (() => void) | null) => {
        stop?.();
        stop = fn ? onceNear(node, fn) : null;
    };
    arm(onNear);
    return {
        update(next: (() => void) | null) {
            arm(next);
        },
        destroy() {
            stop?.();
        },
    };
}
