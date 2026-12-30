import { describe, expect, it } from "vitest";
import { canEditImage, editedFileName, editedType } from "./imageEditRender";

const file = (bytes: number[], type: string, name = "pic") =>
    new File([new Uint8Array(bytes)], name, { type });

const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 16];
const PNG_STILL = [
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    // IHDR, length 13
    0,
    0,
    0,
    13,
    0x49,
    0x48,
    0x44,
    0x52,
    ...new Array(13 + 4).fill(0),
    // IDAT, length 0
    0,
    0,
    0,
    0,
    0x49,
    0x44,
    0x41,
    0x54,
];
const PNG_APNG = [
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    0,
    0,
    0,
    13,
    0x49,
    0x48,
    0x44,
    0x52,
    ...new Array(13 + 4).fill(0),
    // acTL, length 8
    0,
    0,
    0,
    8,
    0x61,
    0x63,
    0x54,
    0x4c,
    ...new Array(8 + 4).fill(0),
];
const GIF = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0];
const WEBP_STILL = [
    0x52,
    0x49,
    0x46,
    0x46,
    30,
    0,
    0,
    0,
    0x57,
    0x45,
    0x42,
    0x50,
    0x56,
    0x50,
    0x38,
    0x20,
    ...new Array(10).fill(0),
];
const WEBP_ANIM = [
    0x52,
    0x49,
    0x46,
    0x46,
    30,
    0,
    0,
    0,
    0x57,
    0x45,
    0x42,
    0x50,
    0x56,
    0x50,
    0x38,
    0x58,
    10,
    0,
    0,
    0,
    0x02,
    0,
    0,
    0,
    ...new Array(10).fill(0),
];
const MP4 = [
    0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0,
    0x69, 0x73, 0x6f, 0x6d, 0x6d, 0x70, 0x34, 0x31,
];
const JXL_CODESTREAM = [0xff, 0x0a, 0, 0, 0, 0, 0, 0];

describe("editedType", () => {
    it("keeps PNG as PNG", () => {
        expect(editedType(file([], "image/png"))).toBe("image/png");
    });

    it("writes JPEG and HEIC/HEIF as JPEG", () => {
        expect(editedType(file([], "image/jpeg"))).toBe("image/jpeg");
        expect(editedType(file([], "image/jpg"))).toBe("image/jpeg");
        expect(editedType(file([], "image/heic"))).toBe("image/jpeg");
        expect(editedType(file([], "image/heif"))).toBe("image/jpeg");
    });

    it("writes everything else as WebP", () => {
        expect(editedType(file([], "image/webp"))).toBe("image/webp");
        expect(editedType(file([], "image/gif"))).toBe("image/webp");
        expect(editedType(file([], "image/avif"))).toBe("image/webp");
        expect(editedType(file([], "image/bmp"))).toBe("image/webp");
    });

    it("falls back to the name when the type is empty", () => {
        expect(editedType(file([], "", "a.PNG"))).toBe("image/png");
        expect(editedType(file([], "", "a.jpeg"))).toBe("image/jpeg");
        expect(editedType(file([], "", "a.HEIC"))).toBe("image/jpeg");
        expect(editedType(file([], "", "a.bmp"))).toBe("image/webp");
        expect(editedType(file([], "", "noext"))).toBe("image/webp");
    });
});

describe("editedFileName", () => {
    it("swaps the extension for the encoded type", () => {
        expect(editedFileName("photo.heic", "image/jpeg")).toBe("photo.jpg");
        expect(editedFileName("photo.gif", "image/webp")).toBe("photo.webp");
        expect(editedFileName("photo.jpg", "image/png")).toBe("photo.png");
    });

    it("keeps an extension that already matches, jpg or jpeg", () => {
        expect(editedFileName("photo.jpeg", "image/jpeg")).toBe("photo.jpeg");
        expect(editedFileName("photo.jpg", "image/jpeg")).toBe("photo.jpg");
        expect(editedFileName("photo.PNG", "image/png")).toBe("photo.PNG");
    });

    it("keeps the SPOILER_ prefix", () => {
        expect(editedFileName("SPOILER_photo.heic", "image/webp")).toBe(
            "SPOILER_photo.webp",
        );
        expect(editedFileName("SPOILER_a.webp", "image/webp")).toBe(
            "SPOILER_a.webp",
        );
    });

    it("gives a name with no extension one", () => {
        expect(editedFileName("noext", "image/webp")).toBe("noext.webp");
        expect(editedFileName("photo.", "image/png")).toBe("photo.png");
        expect(editedFileName(".hidden", "image/png")).toBe(".hidden.png");
    });

    it("only replaces the last extension", () => {
        expect(editedFileName("a.b.c", "image/png")).toBe("a.b.png");
    });

    it("names an empty name as an image", () => {
        expect(editedFileName("", "image/webp")).toBe("image.webp");
    });
});

describe("canEditImage", () => {
    it("accepts a still JPEG, by type or by name alone", async () => {
        expect(await canEditImage(file(JPEG, "image/jpeg"))).toBe(true);
        expect(await canEditImage(file(JPEG, "", "photo.jpg"))).toBe(true);
        expect(await canEditImage(file(JPEG, ""))).toBe(true);
    });

    it("accepts a still PNG and a still WebP", async () => {
        expect(await canEditImage(file(PNG_STILL, "image/png"))).toBe(true);
        expect(await canEditImage(file(WEBP_STILL, "image/webp"))).toBe(true);
    });

    it("rejects animated PNG, GIF and animated WebP", async () => {
        expect(await canEditImage(file(PNG_APNG, "image/png"))).toBe(false);
        expect(await canEditImage(file(GIF, "image/gif"))).toBe(false);
        expect(await canEditImage(file(WEBP_ANIM, "image/webp"))).toBe(false);
    });

    it("rejects SVG, video and non-images", async () => {
        expect(await canEditImage(file(JPEG, "image/svg+xml"))).toBe(false);
        expect(await canEditImage(file(JPEG, "", "logo.svg"))).toBe(false);
        expect(await canEditImage(file(MP4, "video/mp4"))).toBe(false);
        expect(await canEditImage(file(MP4, "", "clip.mp4"))).toBe(false);
        expect(await canEditImage(file(JPEG, "application/pdf", "a.jpg"))).toBe(
            false,
        );
        expect(await canEditImage(file([], "text/plain", "a.txt"))).toBe(false);
    });

    it("rejects an empty file and unknown bytes", async () => {
        expect(await canEditImage(file([], "", "empty"))).toBe(false);
        expect(await canEditImage(file([1, 2, 3, 4], "", "junk"))).toBe(false);
    });

    it("leaves JPEG XL to its decoder, which this engine may lack", async () => {
        // No ImageDecoder in jsdom: JPEG XL is not seen as animated.
        expect(await canEditImage(file(JXL_CODESTREAM, "image/jxl"))).toBe(
            true,
        );
        expect(await canEditImage(file(JXL_CODESTREAM, "", "a.jxl"))).toBe(
            true,
        );
    });

    it("never throws", async () => {
        expect(await canEditImage(undefined as unknown as File)).toBe(false);
    });
});
