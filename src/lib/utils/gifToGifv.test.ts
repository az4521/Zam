import { describe, expect, it } from "vitest";
import {
    alphaPlaneI420,
    evenSize,
    gifDelayMs,
    gifToGifv,
    hasTransparency,
    videoFrameTimes,
} from "./gifToGifv";

describe("gifDelayMs", () => {
    it("shows delays of 10 ms and under as 100 ms, like browsers", () => {
        expect(gifDelayMs(0)).toBe(100);
        expect(gifDelayMs(null)).toBe(100);
        expect(gifDelayMs(undefined)).toBe(100);
        expect(gifDelayMs(10_000)).toBe(100);
    });

    it("keeps 11 to 19 ms delays, which browsers play at their own rate", () => {
        expect(gifDelayMs(11_000)).toBe(11);
        expect(gifDelayMs(19_000)).toBe(19);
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

describe("videoFrameTimes", () => {
    it("splits a long hold into repeats of the usual frame length", () => {
        const t = videoFrameTimes([130, 40, 40, 40]);
        // 130 ms = 40 + 40 + 50 (the last takes the remainder).
        expect(t.slice(0, 3)).toEqual([
            { src: 0, startMs: 0, durationMs: 40 },
            { src: 0, startMs: 40, durationMs: 40 },
            { src: 0, startMs: 80, durationMs: 50 },
        ]);
        expect(t.slice(3).map((f) => [f.src, f.startMs])).toEqual([
            [1, 130],
            [2, 170],
            [3, 210],
        ]);
    });

    it("keeps the total duration", () => {
        const delays = [2500, ...Array(199).fill(40), 2000, 4000];
        const t = videoFrameTimes(delays);
        const last = t[t.length - 1];
        expect(last.startMs + last.durationMs).toBe(16460);
        expect(t.every((f) => f.durationMs >= 40 && f.durationMs < 80)).toBe(
            true,
        );
    });

    it("leaves holds up to twice the usual length alone", () => {
        expect(videoFrameTimes([70, 40, 80]).map((f) => f.durationMs)).toEqual([
            70, 40, 80,
        ]);
    });

    it("does not split when that would make too many frames", () => {
        const t = videoFrameTimes([20, 20, 600_000]);
        expect(t.map((f) => f.durationMs)).toEqual([20, 20, 600_000]);
    });
});
