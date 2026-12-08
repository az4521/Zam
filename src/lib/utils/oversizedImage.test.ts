import { describe, expect, it } from "vitest";
import { isTooLargeForTile, TILE_MAX_BYTES } from "./oversizedImage";

describe("isTooLargeForTile", () => {
    it("flags a print-resolution image by its declared size", () => {
        expect(isTooLargeForTile({ w: 45680, h: 28406 })).toBe(true);
    });

    it("lets ordinary photos through", () => {
        expect(isTooLargeForTile({ w: 4000, h: 3000 })).toBe(false);
        expect(isTooLargeForTile({ w: 8000, h: 8000 })).toBe(false);
    });

    it("prefers dimensions over the file size", () => {
        expect(
            isTooLargeForTile({ w: 4000, h: 3000, size: TILE_MAX_BYTES * 2 }),
        ).toBe(false);
    });

    it("falls back to the file size without usable dimensions", () => {
        expect(isTooLargeForTile({ size: TILE_MAX_BYTES + 1 })).toBe(true);
        expect(isTooLargeForTile({ w: "big", size: 1000 })).toBe(false);
        expect(isTooLargeForTile({ w: -1, h: 5, size: 1000 })).toBe(false);
    });

    it("is false with no info", () => {
        expect(isTooLargeForTile(undefined)).toBe(false);
        expect(isTooLargeForTile(null)).toBe(false);
        expect(isTooLargeForTile({})).toBe(false);
    });
});
