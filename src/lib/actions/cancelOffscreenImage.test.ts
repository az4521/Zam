import { afterEach, describe, expect, it, vi } from "vitest";
import {
    BROKEN_IMAGE_ATTR,
    CANCEL_MARGIN,
    cancelOffscreenImage,
    onceNear,
} from "./cancelOffscreenImage";

const SRC = "https://hs.example/_matrix/media/x";

function image(): HTMLImageElement {
    const img = document.createElement("img");
    img.setAttribute("src", SRC);
    img.setAttribute("alt", "photo.gif");
    document.body.append(img);
    return img;
}

describe("cancelOffscreenImage: broken-image flag", () => {
    it("flags a failed image until it loads, leaving src and alt alone", () => {
        const img = image();
        const action = cancelOffscreenImage(img, SRC);
        img.dispatchEvent(new Event("error"));
        expect(img.hasAttribute(BROKEN_IMAGE_ATTR)).toBe(true);
        expect(img.getAttribute("src")).toBe(SRC);
        expect(img.getAttribute("alt")).toBe("photo.gif");

        img.setAttribute("src", "blob:healed");
        img.dispatchEvent(new Event("load"));
        expect(img.hasAttribute(BROKEN_IMAGE_ATTR)).toBe(false);
        action.destroy();
    });

    it("keeps the reserved box of an image with nothing to paint", () => {
        const img = image();
        img.setAttribute("width", "512");
        img.setAttribute("height", "384");
        const action = cancelOffscreenImage(img, SRC);
        expect(img.style.aspectRatio).toBe("512 / 384");
        // The owner rewrote the style attribute meanwhile.
        img.removeAttribute("style");
        img.dispatchEvent(new Event("error"));
        expect(img.style.aspectRatio).toBe("512 / 384");
        action.destroy();
    });

    it("lets a loaded image take its own ratio, and holds the box again if it fails", () => {
        const img = image();
        img.setAttribute("width", "400");
        img.setAttribute("height", "300");
        const action = cancelOffscreenImage(img, SRC);
        expect(img.style.aspectRatio).toBe("400 / 300");
        img.dispatchEvent(new Event("load"));
        expect(img.style.aspectRatio).toBe("");
        img.dispatchEvent(new Event("error"));
        expect(img.style.aspectRatio).toBe("400 / 300");
        action.destroy();
    });

    it("stops listening once destroyed", () => {
        const img = image();
        cancelOffscreenImage(img, SRC).destroy();
        img.dispatchEvent(new Event("error"));
        expect(img.hasAttribute(BROKEN_IMAGE_ATTR)).toBe(false);
    });
});

describe("onceNear", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        document.body.replaceChildren();
    });

    /** Runs onceNear on a node inside a scroller and returns the options of
     *  the observer it made. */
    function observerOptions(margin?: string) {
        const made: IntersectionObserverInit[] = [];
        vi.stubGlobal(
            "IntersectionObserver",
            class {
                constructor(
                    _cb: IntersectionObserverCallback,
                    options: IntersectionObserverInit,
                ) {
                    made.push(options);
                }
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
        vi.stubGlobal("requestAnimationFrame", (run: () => void) => {
            run();
            return 0;
        });
        const scroller = document.createElement("div");
        scroller.style.overflowY = "auto";
        const node = document.createElement("div");
        scroller.append(node);
        document.body.append(scroller);
        const stop = onceNear(node, () => {}, margin);
        stop();
        return { scroller, made };
    }

    it("measures a given margin from the element that scrolls", () => {
        const { scroller, made } = observerOptions("150% 0px");
        expect(made).toHaveLength(1);
        expect(made[0].root).toBe(scroller);
        expect(made[0].rootMargin).toBe("150% 0px");
    });

    it("keeps the cancel margin when none is given", () => {
        const { made } = observerOptions();
        expect(made[0].rootMargin).toBe(CANCEL_MARGIN);
    });
});
