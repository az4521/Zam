import { describe, expect, it } from "vitest";
import { aheadMargin, mayAutoLoad, nearEnd } from "./loadAhead";

describe("aheadMargin", () => {
    it("reaches one and a half scrollers, and half of one when metered", () => {
        expect(aheadMargin(false)).toBe("150% 0px");
        expect(aheadMargin(true)).toBe("50% 0px");
    });
});

describe("nearEnd", () => {
    /** A scroller with `left` px below the view. */
    const withLeft = (left: number, clientHeight = 600) => ({
        scrollTop: 1000,
        clientHeight,
        scrollHeight: 1000 + clientHeight + left,
    });

    it("is true up to one and a half scrollers from the end", () => {
        expect(nearEnd(withLeft(900), false)).toBe(true);
        expect(nearEnd(withLeft(901), false)).toBe(false);
    });

    it("is true up to half a scroller from the end when metered", () => {
        expect(nearEnd(withLeft(300), true)).toBe(true);
        expect(nearEnd(withLeft(301), true)).toBe(false);
    });

    it("never waits until less than 200 px are left", () => {
        expect(nearEnd(withLeft(200, 100), false)).toBe(true);
        expect(nearEnd(withLeft(201, 100), false)).toBe(false);
    });
});

describe("mayAutoLoad", () => {
    const open = {
        hasMore: true,
        loading: false,
        failed: false,
        lastGain: null,
        autoSinceScroll: 0,
    };

    it.each([null, 24])("allows a load when the last one gained %s", (gain) => {
        expect(mayAutoLoad({ ...open, lastGain: gain })).toBe(true);
    });

    it.each([
        ["nothing is left", { hasMore: false }],
        ["a load runs", { loading: true }],
        ["the last one failed", { failed: true }],
        ["the last one added nothing", { lastGain: 0 }],
        ["one already ran since the last scroll", { autoSinceScroll: 1 }],
    ])("refuses when %s", (_why, blocker) => {
        expect(mayAutoLoad({ ...open, ...blocker })).toBe(false);
    });
});
