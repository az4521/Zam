import { describe, expect, it } from "vitest";
import { pageOffset } from "./pageTransition";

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
