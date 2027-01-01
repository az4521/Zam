import { describe, expect, it } from "vitest";
import { onSlideSettled, pageOffset } from "./pageTransition";

describe("pageOffset", () => {
    it("starts fully beyond the end edge when the page is hidden", () => {
        expect(pageOffset(1, false)).toBe(100);
        expect(pageOffset(1, true)).toBe(-100);
    });

    it("rests in place when the page is shown", () => {
        expect(pageOffset(0, false)).toBeCloseTo(0);
        expect(pageOffset(0, true)).toBeCloseTo(0);
    });
});

describe("onSlideSettled", () => {
    it("runs at once when the page does not slide", () => {
        const node = document.createElement("div");
        let ran = 0;
        onSlideSettled(node, false, () => ran++);
        expect(ran).toBe(1);
    });

    it("waits for the intro to end when the page slides", () => {
        const node = document.createElement("div");
        let ran = 0;
        onSlideSettled(node, true, () => ran++);
        expect(ran).toBe(0);
        node.dispatchEvent(new Event("introend"));
        node.dispatchEvent(new Event("introend"));
        expect(ran).toBe(1);
    });
});
