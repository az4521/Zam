import { describe, expect, it } from "vitest";
import {
    DEFAULT_IMAGE_MAX_MEGABYTES,
    DEFAULT_IMAGE_MAX_MEGAPIXELS,
    imageLimits,
    isOversizedImage,
    overByteLimit,
} from "./oversizedImage";

const limits = imageLimits(
    DEFAULT_IMAGE_MAX_MEGABYTES,
    DEFAULT_IMAGE_MAX_MEGAPIXELS,
);
const MB = 1024 * 1024;

describe("imageLimits", () => {
    it("converts megabytes and megapixels", () => {
        expect(imageLimits(100, 64)).toEqual({
            maxBytes: 100 * MB,
            maxPixels: 64_000_000,
        });
    });
    it("treats 0, negative and NaN as no limit", () => {
        expect(imageLimits(0, -5)).toEqual({ maxBytes: 0, maxPixels: 0 });
        expect(imageLimits(NaN, Infinity)).toEqual({
            maxBytes: 0,
            maxPixels: 0,
        });
    });
});

describe("isOversizedImage", () => {
    it("flags a print-resolution image by its pixel count", () => {
        expect(isOversizedImage({ w: 45680, h: 28406 }, limits)).toBe(true);
    });

    it("flags a file over the size limit whatever its dimensions", () => {
        expect(
            isOversizedImage(
                { w: 4000, h: 3000, size: 12 * 1024 * MB },
                limits,
            ),
        ).toBe(true);
        expect(isOversizedImage({ size: 101 * MB }, limits)).toBe(true);
    });

    it("lets ordinary photos through", () => {
        expect(
            isOversizedImage({ w: 4000, h: 3000, size: 5 * MB }, limits),
        ).toBe(false);
        expect(isOversizedImage({ w: 8000, h: 8000 }, limits)).toBe(false);
    });

    it("ignores unusable values and missing info", () => {
        expect(isOversizedImage({ w: "big", size: 1000 }, limits)).toBe(false);
        expect(isOversizedImage({ w: -1, h: 5 }, limits)).toBe(false);
        expect(isOversizedImage(undefined, limits)).toBe(false);
        expect(isOversizedImage(null, limits)).toBe(false);
    });

    it("does nothing when a limit is off", () => {
        const off = imageLimits(0, 0);
        expect(isOversizedImage({ w: 45680, h: 28406, size: 12e9 }, off)).toBe(
            false,
        );
        expect(
            isOversizedImage({ w: 45680, h: 28406 }, imageLimits(100, 0)),
        ).toBe(false);
    });
});

describe("overByteLimit", () => {
    it("compares against the byte limit, off at 0", () => {
        expect(overByteLimit(101 * MB, limits)).toBe(true);
        expect(overByteLimit(99 * MB, limits)).toBe(false);
        expect(overByteLimit(1e12, imageLimits(0, 64))).toBe(false);
    });
});
