import { cubicIn, cubicOut } from "svelte/easing";
import type { TransitionConfig } from "svelte/transition";
import { motionOK } from "$lib/utils/motionPreference";

export const PAGE_SLIDE_MS = 280;

/** The horizontal travel, in percent, of a page that is `hidden` (0..1) of the way
 *  off screen. Pages leave towards the end edge, which is the left one in RTL. */
export function pageOffset(hidden: number, rtl: boolean): number {
    return rtl ? -100 * hidden : 100 * hidden;
}

type Direction = { direction: "in" | "out" | "both" };

const introduced = new WeakSet<Element>();

/** Keeps an element that is about to slide in at `transform` until it has
 *  arrived. While the page is busy the browser can start the animation a frame
 *  late, and the element would show up at its final place for that frame. */
function holdOffScreen(node: HTMLElement, transform: string) {
    if (introduced.has(node)) return;
    introduced.add(node);

    node.style.transform = transform;
    const held = node.style.transform;
    const release = () => {
        // a drag may have moved the element in the meantime
        if (node.style.transform === held) node.style.transform = "";
    };
    node.addEventListener("introend", release, { once: true });
}

/** Svelte transition: a sheet slides up from the bottom edge and back down. */
export function sheetSlide(
    node: HTMLElement,
    { duration }: { duration: number },
    { direction }: Direction,
): TransitionConfig {
    const leaving = direction === "out";
    if (duration > 0 && !leaving) holdOffScreen(node, "translateY(100%)");

    return {
        duration,
        easing: leaving ? cubicIn : cubicOut,
        css: (_shown, hidden) => `transform: translateY(${100 * hidden}%);`,
    };
}

/** Svelte transition: a phone page slides in from the end edge and back out.
 *  Pass `enabled: false` where the same element is a dialog on desktop.
 *
 *  It animates only `transform`. With any property the compositor can't animate
 *  (such as box-shadow), the slide runs on the main thread and stutters while
 *  the new page renders. */
export function pageSlide(
    node: HTMLElement,
    { enabled = true } = {},
): TransitionConfig {
    const rtl = getComputedStyle(node).direction === "rtl";
    const animated = enabled && motionOK();
    if (animated) holdOffScreen(node, `translateX(${pageOffset(1, rtl)}%)`);

    return {
        duration: animated ? PAGE_SLIDE_MS : 0,
        easing: cubicOut,
        css: (_shown, hidden) =>
            `transform: translateX(${pageOffset(hidden, rtl)}%);`,
    };
}

/** Runs `run` once a phone page has finished sliding in, or at once when it
 *  does not slide (desktop, or reduced motion). For work that is not needed to
 *  paint the first frames, such as native permission checks, whose replies
 *  would otherwise land while the page is moving. */
export function onSlideSettled(
    node: Element,
    slides: boolean,
    run: () => void,
): void {
    if (!slides || !motionOK()) {
        run();
        return;
    }
    node.addEventListener("introend", run, { once: true });
}
