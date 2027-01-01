import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decodeJpegScaled, jpegDecodeSize, jpegSize } from "./jpegScale";

/** Minimal JPEG header: SOI, optional extra segments, then a frame header. */
function jpegHeader(
    marker: number,
    w: number,
    h: number,
    extra: number[] = [],
): Uint8Array {
    return new Uint8Array([
        0xff,
        0xd8,
        ...extra,
        0xff,
        marker,
        0x00,
        0x08,
        0x08,
        h >> 8,
        h & 0xff,
        w >> 8,
        w & 0xff,
        0x01,
    ]);
}

describe("jpegSize", () => {
    it("reads a baseline frame header", () => {
        expect(jpegSize(jpegHeader(0xc0, 640, 480))).toEqual({
            w: 640,
            h: 480,
        });
    });

    it("reads a progressive frame header", () => {
        expect(jpegSize(jpegHeader(0xc2, 4032, 3024))).toEqual({
            w: 4032,
            h: 3024,
        });
    });

    it("skips an APP1 segment before the frame header", () => {
        const app1 = [0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66];
        expect(jpegSize(jpegHeader(0xc0, 300, 200, app1))).toEqual({
            w: 300,
            h: 200,
        });
    });

    it("returns null for a non-JPEG", () => {
        const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0]);
        expect(jpegSize(png)).toBeNull();
    });

    it("returns null for a truncated header", () => {
        expect(jpegSize(jpegHeader(0xc0, 640, 480).slice(0, 6))).toBeNull();
    });

    it("returns null when scan data comes before any frame header", () => {
        expect(
            jpegSize(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02])),
        ).toBeNull();
    });

    it("returns null for a zero dimension", () => {
        expect(jpegSize(jpegHeader(0xc0, 0, 480))).toBeNull();
    });
});

describe("jpegDecodeSize", () => {
    it("decodes a 6000x4500 photo at 1/8 for a 400x400 cover box", () => {
        expect(jpegDecodeSize(6000, 4500, 400, 400, "cover")).toEqual({
            w: 750,
            h: 563,
        });
    });

    it("covers both orientations of a rotated coded size", () => {
        const r = jpegDecodeSize(4001, 2999, 1024, 768, "contain");
        expect(r).toEqual({ w: 1501, h: 1125 });
        // Fits the box in either orientation.
        expect(r!.w >= 1024 || r!.h >= 1024).toBe(true);
        expect(r!.w >= 768 && r!.h >= 768).toBe(true);
    });

    it("returns null for a small image", () => {
        expect(jpegDecodeSize(200, 150, 1024, 768, "contain")).toBeNull();
    });

    it("never decodes below the fitted target", () => {
        const sizes: [number, number][] = [
            [6000, 4500],
            [4032, 3024],
            [2999, 4001],
            [1999, 1333],
            [9000, 700],
        ];
        for (const [w, h] of sizes) {
            for (const fit of ["contain", "cover"] as const) {
                const r = jpegDecodeSize(w, h, 400, 300, fit);
                if (!r) continue;
                const fw =
                    fit === "cover"
                        ? Math.max(400 / w, 300 / h)
                        : Math.min(400 / w, 300 / h);
                expect(r.w).toBeGreaterThanOrEqual(Math.ceil(w * fw) - 1);
                expect(r.h).toBeGreaterThanOrEqual(Math.ceil(h * fw) - 1);
            }
        }
    });
});

describe("decodeJpegScaled", () => {
    let decoders: FakeDecoder[];
    let decodeImpl: () => Promise<{ image: FakeFrame }>;

    interface FakeFrame {
        displayWidth: number;
        displayHeight: number;
        closed: boolean;
        close(): void;
    }

    class FakeDecoder {
        closed = false;
        init: { desiredWidth?: number; desiredHeight?: number };
        constructor(init: { desiredWidth?: number; desiredHeight?: number }) {
            this.init = init;
            decoders.push(this);
        }
        decode() {
            return decodeImpl();
        }
        close() {
            this.closed = true;
        }
    }

    const frame = (dw: number, dh: number): FakeFrame => ({
        displayWidth: dw,
        displayHeight: dh,
        closed: false,
        close() {
            this.closed = true;
        },
    });

    const photo = () =>
        ({
            arrayBuffer: async () => new ArrayBuffer(8),
        }) as unknown as Blob;

    beforeEach(() => {
        decoders = [];
        vi.stubGlobal("ImageDecoder", FakeDecoder);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("closes the decoder on success and returns the frame", async () => {
        const f = frame(750, 563);
        decodeImpl = async () => ({ image: f });
        const head = jpegHeader(0xc0, 6000, 4500);
        const r = await decodeJpegScaled(photo(), head, 400, 400, "cover");
        expect(r?.frame).toBe(f);
        expect(f.closed).toBe(false);
        expect(decoders[0].closed).toBe(true);
        expect(decoders[0].init.desiredWidth).toBe(750);
        expect(decoders[0].init.desiredHeight).toBe(563);
    });

    it("closes the decoder when decoding fails", async () => {
        decodeImpl = async () => {
            throw new Error("decode failed");
        };
        const r = await decodeJpegScaled(
            photo(),
            jpegHeader(0xc0, 6000, 4500),
            400,
            400,
            "cover",
        );
        expect(r).toBeNull();
        expect(decoders[0].closed).toBe(true);
    });

    it("reports the full size swapped for a rotated frame", async () => {
        // Coded 4000x3000 with a portrait display frame.
        decodeImpl = async () => ({ image: frame(375, 500) });
        const r = await decodeJpegScaled(
            photo(),
            jpegHeader(0xc0, 4000, 3000),
            400,
            400,
            "contain",
        );
        expect(r).toMatchObject({ width: 3000, height: 4000 });
    });

    it("returns null without ImageDecoder", async () => {
        vi.stubGlobal("ImageDecoder", undefined);
        const r = await decodeJpegScaled(
            photo(),
            jpegHeader(0xc0, 6000, 4500),
            400,
            400,
            "cover",
        );
        expect(r).toBeNull();
    });
});
