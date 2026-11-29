import { describe, expect, it } from "vitest";
import {
    PREVIEW_EDGE,
    encodeMediaPreview,
    isMediaPreview,
    isMediaPreviewUrl,
    mediaPreviewUrl,
    previewSize,
} from "./mediaPreviewFormat";

function rgba(w: number, h: number, alpha = 255): number[] {
    const out: number[] = [];
    for (let i = 0; i < w * h; i++) out.push(i % 256, 10, 200, alpha);
    return out;
}

function bmpBytes(url: string): Uint8Array {
    const bin = atob(url.slice("data:image/bmp;base64,".length));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

describe("previewSize", () => {
    it("fits the longest edge and keeps the ratio", () => {
        expect(previewSize(1920, 1080)).toEqual({ w: 10, h: 6 });
        expect(previewSize(1080, 1920)).toEqual({ w: 6, h: 10 });
    });

    it("never upscales and never goes below 1px", () => {
        expect(previewSize(4, 3)).toEqual({ w: 4, h: 3 });
        expect(previewSize(10000, 10)).toEqual({ w: 10, h: 1 });
    });
});

describe("encodeMediaPreview", () => {
    it("stores opaque pixels as RGB, at most 300 bytes", () => {
        const stored = encodeMediaPreview(
            rgba(PREVIEW_EDGE, PREVIEW_EDGE),
            PREVIEW_EDGE,
            PREVIEW_EDGE,
        )!;
        expect(stored).toMatch(/^10x10:/);
        expect(atob(stored.split(":")[1]!)).toHaveLength(300);
        expect(isMediaPreview(stored)).toBe(true);
    });

    it("refuses an image with any transparency", () => {
        const px = rgba(3, 2);
        px[7] = 254;
        expect(encodeMediaPreview(px, 3, 2)).toBeNull();
    });

    it("refuses oversized or mismatched input", () => {
        expect(encodeMediaPreview(rgba(11, 1), 11, 1)).toBeNull();
        expect(encodeMediaPreview(rgba(2, 2), 3, 2)).toBeNull();
    });
});

describe("isMediaPreview", () => {
    it("rejects anything that is not a well-formed stored preview", () => {
        for (const bad of [
            null,
            42,
            "",
            "data:image/webp;base64,UklGRg==",
            "2x1:AAAA", // 3 bytes, needs 6
            "11x1:" + btoa("x".repeat(33)),
            "0x1:",
            '1x1:AAAA");color:red',
        ])
            expect(isMediaPreview(bad)).toBe(false);
        expect(isMediaPreview("1x1:AAAA")).toBe(true);
    });
});

describe("mediaPreviewUrl", () => {
    it("builds a top-down 24-bit BMP with padded BGR rows", () => {
        // 2x2: red, green / blue, white.
        const px = [
            255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
        ];
        const url = mediaPreviewUrl(encodeMediaPreview(px, 2, 2))!;
        expect(isMediaPreviewUrl(url)).toBe(true);
        const b = bmpBytes(url);
        const v = new DataView(b.buffer);
        expect(String.fromCharCode(b[0]!, b[1]!)).toBe("BM");
        expect(v.getUint32(2, true)).toBe(b.length);
        expect(v.getInt32(18, true)).toBe(2);
        expect(v.getInt32(22, true)).toBe(-2);
        expect(v.getUint16(28, true)).toBe(24);
        // Rows are 6 bytes padded to 8.
        expect(b.length).toBe(54 + 8 * 2);
        expect([...b.slice(54, 62)]).toEqual([0, 0, 255, 0, 255, 0, 0, 0]);
        expect([...b.slice(62, 70)]).toEqual([255, 0, 0, 255, 255, 255, 0, 0]);
    });

    it("is null for a malformed preview", () => {
        expect(mediaPreviewUrl("nope")).toBeNull();
        expect(mediaPreviewUrl(undefined)).toBeNull();
    });
});

describe("isMediaPreviewUrl", () => {
    it("only accepts a plain base64 BMP data URI", () => {
        expect(isMediaPreviewUrl("data:image/bmp;base64,Qk0=")).toBe(true);
        expect(isMediaPreviewUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(
            false,
        );
        expect(isMediaPreviewUrl('data:image/bmp;base64,Qk0");x:y')).toBe(
            false,
        );
    });
});
