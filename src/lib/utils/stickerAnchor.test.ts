import { afterEach, describe, expect, it, vi } from "vitest";
import {
    collectObservedAnchorTargets,
    getMessageAnchorRect,
} from "./stickerAnchor";

function rect(
    left: number,
    top: number,
    width: number,
    height: number,
): DOMRect {
    return {
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON: () => ({}),
    } as DOMRect;
}

function setRect(el: Element, box: DOMRect) {
    Object.defineProperty(el, "getBoundingClientRect", {
        configurable: true,
        value: () => box,
    });
}

describe("getMessageAnchorRect", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("returns the tight Range box for plain text inside .contents, excluding receipt spacer", () => {
        const surface = document.createElement("div");
        setRect(surface, rect(40, 100, 800, 24));

        const contents = document.createElement("div");
        contents.className = "contents";
        setRect(contents, rect(0, 0, 0, 0));

        const bubbleWrap = document.createElement("div");
        bubbleWrap.className = "contents";
        setRect(bubbleWrap, rect(0, 0, 0, 0));

        const body = document.createElement("div");
        body.className = "message-body";
        body.appendChild(document.createTextNode("lol"));
        const spacer = document.createElement("span");
        spacer.setAttribute("data-receipt-spacer", "");
        body.appendChild(spacer);
        setRect(body, rect(40, 100, 800, 24));

        const rangeSpy = vi
            .spyOn(document, "createRange")
            .mockImplementation(() => {
                let endNode: Node | null = null;
                return {
                    setStartBefore: () => {},
                    setEndAfter: (n: Node) => {
                        endNode = n;
                    },
                    getBoundingClientRect: () =>
                        endNode === spacer
                            ? rect(40, 100, 120, 24)
                            : rect(40, 100, 28, 24),
                } as unknown as Range;
            });

        bubbleWrap.appendChild(body);
        contents.appendChild(bubbleWrap);
        surface.appendChild(contents);

        expect(getMessageAnchorRect(surface)).toEqual({
            left: 40,
            top: 100,
            width: 28,
            height: 24,
        });
        expect(rangeSpy).toHaveBeenCalled();
    });

    it("returns the bubble box for .own-bubble messages", () => {
        const surface = document.createElement("div");
        setRect(surface, rect(40, 100, 800, 40));

        const contents = document.createElement("div");
        contents.className = "contents";
        setRect(contents, rect(0, 0, 0, 0));

        const bubble = document.createElement("div");
        bubble.className = "own-bubble";
        setRect(bubble, rect(700, 100, 140, 40));

        contents.appendChild(bubble);
        surface.appendChild(contents);

        expect(getMessageAnchorRect(surface)).toEqual({
            left: 700,
            top: 100,
            width: 140,
            height: 40,
        });
    });

    it("computes the union of caption and image on captioned m.image messages", () => {
        const surface = document.createElement("div");
        setRect(surface, rect(40, 100, 800, 340));

        const contents = document.createElement("div");
        contents.className = "contents";
        setRect(contents, rect(0, 0, 0, 0));

        const caption = document.createElement("div");
        caption.className = "message-body";
        setRect(caption, rect(40, 100, 180, 22));

        const imageWrap = document.createElement("div");
        setRect(imageWrap, rect(40, 126, 360, 314));

        contents.appendChild(caption);
        contents.appendChild(imageWrap);
        surface.appendChild(contents);

        expect(getMessageAnchorRect(surface)).toEqual({
            left: 40,
            top: 100,
            width: 360,
            height: 340,
        });
    });

    it("computes the union of message text and LinkPreview image/GIF", () => {
        const surface = document.createElement("div");
        setRect(surface, rect(40, 100, 800, 320));

        const contents = document.createElement("div");
        contents.className = "contents";
        setRect(contents, rect(0, 0, 0, 0));

        const bubbleWrap = document.createElement("div");
        bubbleWrap.className = "contents";
        setRect(bubbleWrap, rect(0, 0, 0, 0));

        const body = document.createElement("div");
        body.className = "message-body";
        setRect(body, rect(40, 100, 220, 22));
        bubbleWrap.appendChild(body);

        const preview = document.createElement("div");
        setRect(preview, rect(40, 126, 480, 294));

        contents.appendChild(bubbleWrap);
        contents.appendChild(preview);
        surface.appendChild(contents);

        expect(getMessageAnchorRect(surface)).toEqual({
            left: 40,
            top: 100,
            width: 480,
            height: 320,
        });
    });

    it("covers the full GalleryBody container across multiple images", () => {
        const surface = document.createElement("div");
        setRect(surface, rect(40, 100, 800, 420));

        const contents = document.createElement("div");
        contents.className = "contents";
        setRect(contents, rect(0, 0, 0, 0));

        const gallery = document.createElement("div");
        setRect(gallery, rect(40, 104, 512, 416));
        const img1 = document.createElement("img");
        setRect(img1, rect(40, 104, 250, 200));
        const img2 = document.createElement("img");
        setRect(img2, rect(296, 310, 256, 210));
        gallery.appendChild(img1);
        gallery.appendChild(img2);

        contents.appendChild(gallery);
        surface.appendChild(contents);

        expect(getMessageAnchorRect(surface)).toEqual({
            left: 40,
            top: 104,
            width: 512,
            height: 416,
        });
    });

    it("excludes sticker layers and forward metadata labels", () => {
        const surface = document.createElement("div");
        setRect(surface, rect(40, 100, 800, 200));

        const fwdLabel = document.createElement("div");
        fwdLabel.className = "forward-label";
        setRect(fwdLabel, rect(40, 80, 200, 18));

        const fwdBlock = document.createElement("div");
        fwdBlock.className = "forward-block";
        setRect(fwdBlock, rect(40, 100, 800, 180));
        const img = document.createElement("div");
        setRect(img, rect(52, 100, 300, 160));
        fwdBlock.appendChild(img);

        const fwdSource = document.createElement("div");
        fwdSource.className = "forward-source";
        setRect(fwdSource, rect(40, 265, 240, 16));

        const stickerLayer = document.createElement("div");
        stickerLayer.setAttribute("data-sticker-layer", "$e1");
        setRect(stickerLayer, rect(0, 0, 900, 300));

        surface.appendChild(fwdLabel);
        surface.appendChild(fwdBlock);
        surface.appendChild(fwdSource);
        surface.appendChild(stickerLayer);

        expect(getMessageAnchorRect(surface)).toEqual({
            left: 52,
            top: 100,
            width: 300,
            height: 160,
        });
    });

    it("ignores LinkPreview 1x1 aria-hidden rowAnchor spans including right-aligned messages", () => {
        const surface = document.createElement("div");
        setRect(surface, rect(40, 100, 800, 320));

        const contents = document.createElement("div");
        contents.className = "contents";
        setRect(contents, rect(0, 0, 0, 0));

        const rowAnchor = document.createElement("span");
        rowAnchor.className = "absolute w-px h-px pointer-events-none";
        rowAnchor.setAttribute("aria-hidden", "true");
        rowAnchor.setAttribute("data-sticker-anchor-ignore", "");
        setRect(rowAnchor, rect(40, 100, 1, 1));

        // Simulate another aria-hidden 1x1 span without data-sticker-anchor-ignore
        const legacyAnchor = document.createElement("span");
        legacyAnchor.className = "absolute w-px h-px";
        legacyAnchor.setAttribute("aria-hidden", "true");
        setRect(legacyAnchor, rect(40, 100, 1, 1));

        const videoWrap = document.createElement("div");
        videoWrap.className = "relative inline-block group/media mt-1";
        setRect(videoWrap, rect(520, 126, 320, 294));

        contents.appendChild(rowAnchor);
        contents.appendChild(legacyAnchor);
        contents.appendChild(videoWrap);
        surface.appendChild(contents);

        expect(getMessageAnchorRect(surface)).toEqual({
            left: 520,
            top: 126,
            width: 320,
            height: 294,
        });
    });

    it("collectObservedAnchorTargets unwraps .contents and skips sticker layers and ignored spans", () => {
        const surface = document.createElement("div");
        const contents = document.createElement("div");
        contents.className = "contents";

        const ignored = document.createElement("span");
        ignored.setAttribute("data-sticker-anchor-ignore", "");
        const body = document.createElement("div");
        body.className = "message-body";
        const videoWrap = document.createElement("div");
        videoWrap.className = "relative inline-block";
        const layer = document.createElement("div");
        layer.setAttribute("data-sticker-layer", "$e1");

        contents.appendChild(ignored);
        contents.appendChild(body);
        contents.appendChild(videoWrap);
        surface.appendChild(contents);
        surface.appendChild(layer);

        expect(collectObservedAnchorTargets(surface)).toEqual([
            body,
            videoWrap,
        ]);
    });
});
