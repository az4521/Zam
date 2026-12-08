import { describe, expect, it } from "vitest";
import { isHeifBytes, maybeDecodeHeif } from "./heif";

function ftyp(
    major: string,
    compat: string[] = [],
    sizeOverride?: number,
): Uint8Array {
    const size = sizeOverride ?? 16 + compat.length * 4;
    const out = new Uint8Array(Math.max(16, 16 + compat.length * 4));
    out[0] = (size >>> 24) & 0xff;
    out[1] = (size >>> 16) & 0xff;
    out[2] = (size >>> 8) & 0xff;
    out[3] = size & 0xff;
    const write4 = (at: number, s: string) => {
        for (let i = 0; i < 4; i++) out[at + i] = s.charCodeAt(i);
    };
    write4(4, "ftyp");
    write4(8, major);
    for (let i = 0; i < compat.length; i++) {
        write4(16 + i * 4, compat[i]);
    }
    return out;
}

describe("isHeifBytes", () => {
    it("matches HEIC/HEIF major and compatible brands", () => {
        expect(isHeifBytes(ftyp("heic", ["mif1", "heic"]))).toBe(true);
        expect(isHeifBytes(ftyp("heix", ["mif1", "heix"]))).toBe(true);
        expect(isHeifBytes(ftyp("hevc", ["mif1", "hevc"]))).toBe(true);
        expect(isHeifBytes(ftyp("hevx", ["mif1", "hevx"]))).toBe(true);
        expect(isHeifBytes(ftyp("mif1", ["heic"]))).toBe(true);
        expect(isHeifBytes(ftyp("mif1"))).toBe(true);
        expect(isHeifBytes(ftyp("msf1"))).toBe(true);
    });

    it("rejects AVIF even when mif1/msf1 is present", () => {
        expect(isHeifBytes(ftyp("avif", ["mif1", "avif"]))).toBe(false);
        expect(isHeifBytes(ftyp("avis", ["msf1", "avif"]))).toBe(false);
        expect(isHeifBytes(ftyp("mif1", ["avif"]))).toBe(false);
        expect(isHeifBytes(ftyp("msf1", ["avis"]))).toBe(false);
    });

    it("rejects MP4/MOV and non-ISOBMFF formats", () => {
        expect(isHeifBytes(ftyp("isom", ["iso2", "mp41"]))).toBe(false);
        expect(isHeifBytes(ftyp("mp42", ["mp41", "isom"]))).toBe(false);
        expect(isHeifBytes(ftyp("qt  ", ["qt  "]))).toBe(false);
        expect(isHeifBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(
            false,
        );
        expect(isHeifBytes(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(false);
        expect(isHeifBytes(new Uint8Array([0xff, 0x0a, 0x08]))).toBe(false);
        expect(isHeifBytes(ftyp("heic", [], 8))).toBe(false);
        expect(isHeifBytes(new Uint8Array(10))).toBe(false);
    });
});

describe("maybeDecodeHeif", () => {
    it("returns null for non-HEIF blobs without spawning a worker", async () => {
        const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])], {
            type: "image/png",
        });
        expect(await maybeDecodeHeif(png)).toBeNull();
    });

    it("loads libheif-js WASM bundle cleanly", async () => {
        const factory = (
            await import("libheif-js/libheif-wasm/libheif-bundle.mjs")
        ).default;
        const libheif = await factory();
        expect(typeof libheif.HeifDecoder).toBe("function");
    });
});
