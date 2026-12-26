import { motionOK } from "$lib/utils/motionPreference";

export const PAGE_SLIDE_MS = 200;

/** The horizontal travel, in percent, of a page that is `hidden` (0..1) of the way
 *  off screen. Pages leave towards the end edge, which is the left one in RTL. */
export function pageOffset(hidden: number, rtl: boolean): number {
    return rtl ? -100 * hidden : 100 * hidden;
}

/** cubic-bezier(0.2, 0, 0, 1) is close to this ease-out, which needs no solver. */
const easeOut = (progress: number) => 1 - (1 - progress) ** 4;

/** Svelte transition: a phone page slides in from the end edge and back out.
 *  Pass `enabled: false` where the same element is a dialog on desktop. */
export function pageSlide(node: Element, { enabled = true } = {}) {
    const rtl = getComputedStyle(node).direction === "rtl";
    return {
        duration: enabled && motionOK() ? PAGE_SLIDE_MS : 0,
        easing: easeOut,
        css: (_shown: number, hidden: number) =>
            `transform: translateX(${pageOffset(hidden, rtl)}%); box-shadow: 0 0 20px rgb(0 0 0 / 0.5);`,
    };
}
