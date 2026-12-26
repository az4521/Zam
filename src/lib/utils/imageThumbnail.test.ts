import { describe, expect, it, vi } from "vitest";
import { isAnimatedAttachment, isAnimatedImageInfo } from "./imageThumbnail";
import { fitThumbnail, THUMBNAIL_TARGET_BYTES } from "./stillThumbnail";

// Fake encoder: bytes scale with pixel count and quality.
const encoderFor = (bytesPerPixelAtFull: number) =>
    vi.fn(
        async (w: number, h: number, q: number) =>
            new Blob(
                [new Uint8Array(Math.round(w * h * q * bytesPerPixelAtFull))],
                {
                    type: "image/webp",
                },
            ),
    );

describe("fitThumbnail", () => {
    it("keeps the first encode that fits the budget", async () => {
        const encode = encoderFor(0.01);
        const fit = await fitThumbnail(4000, 3000, encode);
        expect(fit).toMatchObject({ thumbW: 640, thumbH: 480 });
        expect(encode).toHaveBeenCalledTimes(1);
    });

    it("steps quality, then size, down until it fits", async () => {
        const encode = encoderFor(0.1);
        const fit = await fitThumbnail(4000, 3000, encode);
        expect(fit!.blob.size).toBeLessThanOrEqual(THUMBNAIL_TARGET_BYTES);
        expect(fit!.thumbW).toBeLessThan(640);
    });

    it("falls back to the smallest encode when nothing fits", async () => {
        const encode = encoderFor(10);
        const fit = await fitThumbnail(4000, 3000, encode);
        expect(fit).toMatchObject({ thumbW: 256, thumbH: 192 });
    });

    it("never upscales a small image", async () => {
        const encode = encoderFor(10);
        await fitThumbnail(300, 100, encode);
        for (const [w] of encode.mock.calls) expect(w).toBeLessThanOrEqual(300);
    });

    it("keeps the aspect ratio for portrait images", async () => {
        const fit = await fitThumbnail(1000, 2000, encoderFor(0.01));
        expect(fit).toMatchObject({ thumbW: 320, thumbH: 640 });
    });

    it("returns null when the encoder never produces anything", async () => {
        expect(await fitThumbnail(800, 600, async () => null)).toBeNull();
    });
});

describe("isAnimatedAttachment", () => {
    it("knows a GIF by its type or its name", () => {
        expect(isAnimatedAttachment({ mimetype: "image/GIF" })).toBe(true);
        expect(isAnimatedAttachment({}, "cat.GIF")).toBe(true);
        expect(isAnimatedAttachment(undefined, "cat.gif")).toBe(true);
    });

    it("follows the animated flag and leaves stills alone", () => {
        expect(isAnimatedAttachment({ is_animated: true }, "a.webp")).toBe(
            true,
        );
        expect(isAnimatedAttachment({ mimetype: "image/png" }, "a.png")).toBe(
            false,
        );
        expect(isAnimatedAttachment(null, null)).toBe(false);
    });
});

describe("isAnimatedImageInfo", () => {
    it("reads MSC4230 is_animated, stable and unstable", () => {
        expect(isAnimatedImageInfo({ is_animated: true })).toBe(true);
        expect(
            isAnimatedImageInfo({ "org.matrix.msc4230.is_animated": true }),
        ).toBe(true);
        expect(isAnimatedImageInfo({ is_animated: false })).toBe(false);
    });

    it("treats an APNG mimetype as animated", () => {
        expect(isAnimatedImageInfo({ mimetype: " image/APNG " })).toBe(true);
        expect(isAnimatedImageInfo({ mimetype: "image/png" })).toBe(false);
    });

    it("ignores missing or malformed info", () => {
        expect(isAnimatedImageInfo(undefined)).toBe(false);
        expect(isAnimatedImageInfo(null)).toBe(false);
        expect(isAnimatedImageInfo({ is_animated: "true" })).toBe(false);
    });
});
