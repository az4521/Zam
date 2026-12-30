import { describe, expect, it } from "vitest";
import { maybeDecodeVideoImage, videoMimeOf } from "./videoImage";

const ftyp = (brand: string) =>
    new Uint8Array([
        0,
        0,
        0,
        16,
        ...[...("ftyp" + brand)].map((c) => c.charCodeAt(0)),
        0,
        0,
        0,
        0,
    ]);

describe("videoMimeOf", () => {
    it("recognises MP4 and WebM", () => {
        expect(videoMimeOf(ftyp("isom"))).toBe("video/mp4");
        expect(videoMimeOf(ftyp("mp42"))).toBe("video/mp4");
        expect(videoMimeOf(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]))).toBe(
            "video/webm",
        );
    });

    it("leaves images in the same container alone", () => {
        for (const brand of ["avif", "avis", "heic", "mif1"])
            expect(videoMimeOf(ftyp(brand))).toBeNull();
        expect(videoMimeOf(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(
            null,
        );
    });
});

describe("maybeDecodeVideoImage", () => {
    it("ignores bytes that are not a video, whatever their type says", async () => {
        const blob = new Blob(["not a video"], { type: "video/mp4" });
        expect(await maybeDecodeVideoImage(blob)).toBeNull();
    });
});
