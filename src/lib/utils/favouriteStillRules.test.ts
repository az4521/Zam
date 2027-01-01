import { describe, it, expect } from "vitest";
import {
    isBlankPicture,
    mayStoreBlank,
    FAVOURITE_STILL_MAX_BYTES,
    FAVOURITE_STILL_MAX_COUNT,
    isStillMime,
    stillDimensions,
    stillEvictions,
    staleStillUrls,
    stillCaptureAllowed,
} from "./favouriteStillRules";

describe("stillDimensions", () => {
    it("scales the longest edge to 240 and keeps the aspect", () => {
        expect(stillDimensions(480, 240)).toEqual({ width: 240, height: 120 });
        expect(stillDimensions(240, 480)).toEqual({ width: 120, height: 240 });
    });

    it("never enlarges a small source", () => {
        expect(stillDimensions(100, 50)).toEqual({ width: 100, height: 50 });
    });

    it("refuses a source with no usable size", () => {
        expect(stillDimensions(0, 100)).toBeNull();
        expect(stillDimensions(100, -1)).toBeNull();
        expect(stillDimensions(Number.NaN, 100)).toBeNull();
        expect(stillDimensions(Infinity, 100)).toBeNull();
    });
});

describe("isStillMime", () => {
    it("accepts webp and jpeg only", () => {
        expect(isStillMime("image/webp")).toBe(true);
        expect(isStillMime("image/jpeg")).toBe(true);
        expect(isStillMime("image/png")).toBe(false);
        expect(isStillMime("text/html")).toBe(false);
    });
});

describe("stillEvictions", () => {
    it("drops nothing while both caps hold", () => {
        const entries = [
            { key: "a", used: 1, bytes: 10 },
            { key: "b", used: 2, bytes: 10 },
        ];
        expect(stillEvictions(entries, 2, 100)).toEqual([]);
    });

    it("drops the least recently used past the count cap", () => {
        const entries = [
            { key: "new", used: 9, bytes: 1 },
            { key: "old", used: 1, bytes: 1 },
            { key: "mid", used: 5, bytes: 1 },
        ];
        expect(stillEvictions(entries, 2, 1000)).toEqual(["old"]);
    });

    it("drops by bytes until the total fits", () => {
        const entries = [
            { key: "a", used: 1, bytes: 400 },
            { key: "b", used: 2, bytes: 400 },
            { key: "c", used: 3, bytes: 400 },
        ];
        expect(stillEvictions(entries, 10, 900)).toEqual(["a"]);
    });

    it("keeps the per-account caps from the spec", () => {
        expect(FAVOURITE_STILL_MAX_COUNT).toBe(200);
        expect(FAVOURITE_STILL_MAX_BYTES).toBe(4 * 1024 * 1024);
    });
});

describe("staleStillUrls", () => {
    const favs = new Set(["a", "b"]);
    it("finds stored stills whose favourite is gone, once the list has loaded", () => {
        expect(staleStillUrls(["a", "x"], favs, true, false)).toEqual(["x"]);
    });

    it("treats nothing as removed before the list loads", () => {
        expect(staleStillUrls(["x"], new Set(), false, false)).toEqual([]);
    });

    it("treats nothing as removed while the list is locked", () => {
        expect(staleStillUrls(["x"], new Set(), true, true)).toEqual([]);
    });
});

describe("stillCaptureAllowed", () => {
    it("captures freely below the cap", () => {
        expect(stillCaptureAllowed(199, 200, 500)).toBe(true);
    });

    it("at the cap, captures only the newest favourites", () => {
        expect(stillCaptureAllowed(200, 200, 199)).toBe(true);
        expect(stillCaptureAllowed(200, 200, 200)).toBe(false);
        expect(stillCaptureAllowed(200, 200, 350)).toBe(false);
    });

    it("never captures a GIF that is not a favourite", () => {
        expect(stillCaptureAllowed(0, 200, -1)).toBe(false);
    });
});

describe("isBlankPicture", () => {
    const px = (...p: number[][]) => p.flatMap(([r, g, b]) => [r, g, b, 255]);
    it("is blank when every pixel is nearly the same colour", () => {
        expect(isBlankPicture(px([0, 0, 0], [6, 4, 9], [0, 2, 0]))).toBe(true);
        expect(isBlankPicture(px([255, 255, 255], [250, 252, 255]))).toBe(true);
    });
    it("is not blank once any part differs", () => {
        expect(isBlankPicture(px([0, 0, 0], [0, 0, 0], [80, 0, 0]))).toBe(
            false,
        );
    });
});

describe("mayStoreBlank", () => {
    it("waits two seconds, or half of a shorter clip", () => {
        expect(mayStoreBlank(0, 10)).toBe(false);
        expect(mayStoreBlank(2, 10)).toBe(true);
        expect(mayStoreBlank(0.4, 1)).toBe(false);
        expect(mayStoreBlank(0.5, 1)).toBe(true);
        expect(mayStoreBlank(1, NaN)).toBe(false);
        expect(mayStoreBlank(2, Infinity)).toBe(true);
    });
});
