import { describe, expect, it } from "vitest";
import {
    alphaPlaneI420,
    evenSize,
    gifDelayMs,
    gifToGifv,
    hasTransparency,
} from "./gifToGifv";

describe("gifDelayMs", () => {
    it("shows delays under 20 ms as 100 ms, like browsers", () => {
        expect(gifDelayMs(0)).toBe(100);
        expect(gifDelayMs(null)).toBe(100);
        expect(gifDelayMs(undefined)).toBe(100);
        expect(gifDelayMs(10_000)).toBe(100);
        expect(gifDelayMs(19_000)).toBe(100);
    });

    it("keeps longer delays in whole milliseconds", () => {
        expect(gifDelayMs(20_000)).toBe(20);
        expect(gifDelayMs(40_000)).toBe(40);
        expect(gifDelayMs(1_234_567)).toBe(1235);
    });
});

describe("evenSize", () => {
    it("rounds down to even, never below 2", () => {
        expect(evenSize(1)).toBe(2);
        expect(evenSize(2)).toBe(2);
        expect(evenSize(3)).toBe(2);
        expect(evenSize(480)).toBe(480);
        expect(evenSize(481)).toBe(480);
        expect(evenSize(0)).toBe(2);
    });
});

describe("hasTransparency", () => {
    it("is false when every alpha byte is 255", () => {
        expect(hasTransparency([1, 2, 3, 255, 4, 5, 6, 255])).toBe(false);
    });

    it("is true when any pixel is not fully opaque", () => {
        expect(hasTransparency([1, 2, 3, 255, 4, 5, 6, 254])).toBe(true);
        expect(hasTransparency([0, 0, 0, 0])).toBe(true);
    });

    it("ignores colour bytes", () => {
        // Alpha bytes are at indices 3 and 7 only.
        expect(hasTransparency([0, 0, 0, 255, 0, 0, 0, 255])).toBe(false);
        expect(hasTransparency([0, 255, 255, 255, 255, 0, 0, 255])).toBe(false);
    });
});

describe("alphaPlaneI420", () => {
    it("puts each pixel's alpha in the luma plane and neutral chroma after", () => {
        // 2x2 image: alphas 0, 64, 128, 255.
        const rgba = [
            10, 20, 30, 0, 10, 20, 30, 64, 10, 20, 30, 128, 10, 20, 30, 255,
        ];
        const out = alphaPlaneI420(rgba, 2, 2);
        expect(out.length).toBe(2 * 2 + 2 * (1 * 1)); // w*h*1.5 for 4:2:0
        expect(Array.from(out.subarray(0, 4))).toEqual([0, 64, 128, 255]);
        expect(Array.from(out.subarray(4))).toEqual([128, 128]);
    });

    it("sizes a 4x2 picture as 8 luma and two 2x1 chroma planes", () => {
        const rgba = new Uint8Array(4 * 2 * 4).fill(255);
        const out = alphaPlaneI420(rgba, 4, 2);
        expect(out.length).toBe(8 + 2 * 2);
        expect(Array.from(out.subarray(0, 8)).every((v) => v === 255)).toBe(
            true,
        );
        expect(Array.from(out.subarray(8)).every((v) => v === 128)).toBe(true);
    });

    it("refuses pixel data shorter than the picture", () => {
        expect(() => alphaPlaneI420(new Uint8Array(4), 2, 2)).toThrow();
    });
});

describe("gifToGifv fallbacks", () => {
    it("returns non-GIF files unchanged", async () => {
        const png = new File([new Uint8Array([1, 2, 3])], "a.png", {
            type: "image/png",
        });
        expect(await gifToGifv(png)).toBe(png);
    });

    it("returns the GIF when no WebCodecs encoder is available", async () => {
        // jsdom has no ImageDecoder / VideoEncoder.
        const gif = new File([new Uint8Array([0x47, 0x49, 0x46])], "a.gif", {
            type: "image/gif",
        });
        expect(await gifToGifv(gif)).toBe(gif);
    });
});
