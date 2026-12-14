import { describe, it, expect, afterEach } from "vitest";
import { pickPortalTarget } from "./widgetPortalTarget";

// jsdom has no Fullscreen API, so the fullscreen element is stubbed on the
// document instance and removed again after each case.
function setFullscreen(el: Element | null) {
    Object.defineProperty(document, "fullscreenElement", {
        value: el,
        configurable: true,
    });
}

afterEach(() => {
    delete (document as unknown as Record<string, unknown>).fullscreenElement;
});

describe("pickPortalTarget", () => {
    it("uses the document body for a frame in the side panel", () => {
        const frame = document.createElement("div");
        document.body.appendChild(frame);
        expect(pickPortalTarget(frame)).toBe(document.body);
        frame.remove();
    });

    it("uses the fullscreen element when it contains the frame", () => {
        const wrap = document.createElement("div");
        const frame = document.createElement("div");
        wrap.appendChild(frame);
        document.body.appendChild(wrap);
        setFullscreen(wrap);
        expect(pickPortalTarget(frame)).toBe(wrap);
        wrap.remove();
    });

    it("falls back to the body when the fullscreen element is unrelated", () => {
        const other = document.createElement("div");
        const frame = document.createElement("div");
        document.body.append(other, frame);
        setFullscreen(other);
        expect(pickPortalTarget(frame)).toBe(document.body);
        other.remove();
        frame.remove();
    });

    it("uses the body child holding the frame in another window", () => {
        const win = document.implementation.createHTMLDocument("popup");
        const root = win.createElement("div");
        const wrapper = win.createElement("div");
        const frame = win.createElement("div");
        wrapper.appendChild(frame);
        root.appendChild(wrapper);
        win.body.appendChild(root);
        expect(pickPortalTarget(frame)).toBe(root);
    });

    it("uses the frame itself when it is a direct child of another window's body", () => {
        const win = document.implementation.createHTMLDocument("popup");
        const frame = win.createElement("div");
        win.body.appendChild(frame);
        expect(pickPortalTarget(frame)).toBe(frame);
    });
});
