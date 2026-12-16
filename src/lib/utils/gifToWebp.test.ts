import { describe, expect, it } from "vitest";
import { shrinkAnimatedImage } from "./gifToWebp";

// No ImageDecoder here: both must hand the original back rather than throw.
describe("without WebCodecs", () => {
    it("leaves a received animation alone", async () => {
        const blob = new Blob(["GIF89a"], { type: "image/gif" });
        expect(
            await shrinkAnimatedImage(blob, "image/gif", () => ({
                w: 1,
                h: 1,
            })),
        ).toBeNull();
    });
    it("leaves JPEG XL alone where nothing can decode it", async () => {
        const blob = new Blob(["x"], { type: "image/jxl" });
        expect(await shrinkAnimatedImage(blob, "image/jxl", () => null)).toBe(
            null,
        );
    });
    it("ignores types that cannot animate", async () => {
        const blob = new Blob(["x"], { type: "image/bmp" });
        expect(await shrinkAnimatedImage(blob, "image/bmp", () => null)).toBe(
            null,
        );
    });
});
