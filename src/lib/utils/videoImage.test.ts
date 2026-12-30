import { describe, expect, it, vi } from "vitest";
import {
    packImageFile,
    maybeDecodeVideoImage,
    videoMimeOf,
} from "./videoImage";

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

const convertVideo = vi.hoisted(() => vi.fn());
vi.mock("./animationEncode", () => ({ convertVideo }));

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

describe("packImageFile", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    const mp4 = new Uint8Array([
        0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
    ]);
    it("takes any image as it is", async () => {
        const file = new File([png], "a.png", { type: "image/png" });
        expect(await packImageFile(file)).toBe(file);
        const jxl = new File([new Uint8Array([0xff, 0x0a])], "a.jxl");
        expect(await packImageFile(jxl)).toBe(jxl);
    });
    it("makes a short video into an animated image, whatever its name says", async () => {
        convertVideo.mockResolvedValueOnce({
            bytes: new Uint8Array([1]),
            mimetype: "image/webp",
        });
        const video = new File([mp4], "a.png", { type: "image/png" });
        const out = await packImageFile(video);
        expect(out?.name).toBe("a.webp");
        expect(out?.type).toBe("image/webp");
    });
    it("refuses other files, and a video it can't convert", async () => {
        const text = new File(["hi"], "a.txt", { type: "text/plain" });
        expect(await packImageFile(text)).toBeNull();
        convertVideo.mockRejectedValueOnce(new Error("bad video"));
        const video = new File([mp4], "a.mp4", { type: "video/mp4" });
        expect(await packImageFile(video)).toBeNull();
    });
});
