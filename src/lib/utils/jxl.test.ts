import { afterEach, describe, expect, it, vi } from "vitest";
import { isAnimatedJxl, isJxlBytes, isJxlMedia } from "./jxl";

describe("isJxlBytes", () => {
    it("recognises a bare codestream", () => {
        expect(isJxlBytes(new Uint8Array([0xff, 0x0a, 0x08]))).toBe(true);
    });
    it("recognises the ISO BMFF container", () => {
        const sig = [
            0x00, 0x00, 0x00, 0x0c, 0x4a, 0x58, 0x4c, 0x20, 0x0d, 0x0a, 0x87,
            0x0a,
        ];
        expect(isJxlBytes(new Uint8Array(sig))).toBe(true);
    });
    it("rejects other images and short input", () => {
        expect(isJxlBytes(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(false); // JPEG
        expect(isJxlBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(
            false,
        ); // PNG
        expect(isJxlBytes(new Uint8Array([0xff]))).toBe(false);
    });
});

describe("isAnimatedJxl", () => {
    afterEach(() => vi.unstubAllGlobals());

    function stubDecoder(supported: boolean, animated: boolean) {
        const close = vi.fn();
        class FakeDecoder {
            static isTypeSupported = async () => supported;
            tracks = {
                ready: Promise.resolve(),
                selectedTrack: { animated },
            };
            close = close;
        }
        vi.stubGlobal("ImageDecoder", FakeDecoder);
        return close;
    }
    // jsdom's Blob has no stream(); the decoder is fake anyway.
    const blob = () =>
        ({ stream: () => new ReadableStream() }) as unknown as Blob;

    it("is false without a JXL-capable ImageDecoder", async () => {
        expect(await isAnimatedJxl(blob())).toBe(false);
        stubDecoder(false, true);
        expect(await isAnimatedJxl(blob())).toBe(false);
    });
    it("reads the decoder's animation flag and closes it", async () => {
        const close = stubDecoder(true, true);
        expect(await isAnimatedJxl(blob())).toBe(true);
        expect(close).toHaveBeenCalled();
        stubDecoder(true, false);
        expect(await isAnimatedJxl(blob())).toBe(false);
    });
});

describe("isJxlMedia", () => {
    it("trusts a JXL mimetype in any casing", () => {
        expect(isJxlMedia(" Image/JXL ")).toBe(true);
    });
    it("falls back to any of the file names", () => {
        expect(isJxlMedia("application/octet-stream", null, "cat.JXL")).toBe(
            true,
        );
        expect(isJxlMedia(undefined, "a.png", "b.jxl")).toBe(true);
    });
    it("rejects other images", () => {
        expect(isJxlMedia("image/png", "photo.png")).toBe(false);
        expect(isJxlMedia(undefined, "notes.jxl.txt")).toBe(false);
        expect(isJxlMedia(42)).toBe(false);
    });
});
