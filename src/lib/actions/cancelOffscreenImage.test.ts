import { describe, expect, it } from "vitest";
import {
    BROKEN_IMAGE_ATTR,
    cancelOffscreenImage,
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
