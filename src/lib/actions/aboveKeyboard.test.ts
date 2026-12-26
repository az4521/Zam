import { afterEach, describe, expect, it, vi } from "vitest";
import { aboveKeyboard } from "./aboveKeyboard";

const SCREEN_HEIGHT = 800;

function stubViewport(height: number) {
    const viewport = Object.assign(new EventTarget(), { height, offsetTop: 0 });
    vi.stubGlobal("innerHeight", SCREEN_HEIGHT);
    vi.stubGlobal("visualViewport", viewport);
    return viewport;
}

afterEach(() => vi.unstubAllGlobals());

describe("aboveKeyboard", () => {
    it("lifts the element when the keyboard opens and drops it when it closes", () => {
        const viewport = stubViewport(SCREEN_HEIGHT);
        const node = document.createElement("div");
        aboveKeyboard(node);
        expect(node.style.bottom).toBe("0px");

        viewport.height = 500;
        viewport.dispatchEvent(new Event("resize"));
        expect(node.style.bottom).toBe("300px");
        expect(node.style.getPropertyValue("--keyboard-inset")).toBe("300px");

        viewport.height = SCREEN_HEIGHT;
        viewport.dispatchEvent(new Event("resize"));
        expect(node.style.bottom).toBe("0px");
    });

    it("stops following the keyboard after the element is gone", () => {
        const viewport = stubViewport(SCREEN_HEIGHT);
        const node = document.createElement("div");
        const action = aboveKeyboard(node);

        action.destroy();
        viewport.height = 500;
        viewport.dispatchEvent(new Event("resize"));

        expect(node.style.bottom).toBe("0px");
    });
});
