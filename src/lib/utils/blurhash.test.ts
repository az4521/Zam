import { describe, expect, it } from "vitest";
import { blurhashOf, blurhashPreviewUrl } from "./blurhash";
import { isMediaPreviewUrl } from "./mediaPreviewFormat";

const PHOTO = "LEHV6nWB2yk8pyo0adR*.7kCMdnj"; // 4x3 components

/** The pixels of a preview's BMP, as [r, g, b] per pixel from the top left. */
function pixelsOf(url: string | null): {
    w: number;
    h: number;
    px: [number, number, number][];
} {
    const bin = atob(url!.slice("data:image/bmp;base64,".length));
    const bmp = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const v = new DataView(bmp.buffer);
    const w = v.getInt32(18, true);
    const h = -v.getInt32(22, true);
    const stride = (w * 3 + 3) & ~3;
    const px: [number, number, number][] = [];
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const o = 54 + y * stride + x * 3;
            px.push([bmp[o + 2]!, bmp[o + 1]!, bmp[o]!]);
        }
    return { w, h, px };
}

describe("blurhashPreviewUrl", () => {
    it.each([
        ["00TSUA", [255, 255, 255]],
        ["00TI:j", [255, 0, 0]],
        ["0004*=", [0, 128, 255]],
    ])("one component is one flat colour: %s", (hash, colour) => {
        const { px } = pixelsOf(blurhashPreviewUrl(hash, 800, 600));
        expect(px).toHaveLength(10 * 8);
        for (const p of px)
            for (let c = 0; c < 3; c++)
                expect(Math.abs(p[c]! - colour[c]!)).toBeLessThanOrEqual(1);
    });

    it("keeps the picture's shape", () => {
        expect(pixelsOf(blurhashPreviewUrl(PHOTO, 1600, 900))).toMatchObject({
            w: 10,
            h: 6,
        });
        expect(pixelsOf(blurhashPreviewUrl(PHOTO))).toMatchObject({
            w: 10,
            h: 10,
        });
        // Not the 10x6 picture of the same hash again.
        expect(pixelsOf(blurhashPreviewUrl(PHOTO, 900, 1600))).toMatchObject({
            w: 6,
            h: 10,
        });
    });

    it("different corners differ", () => {
        const { w, h, px } = pixelsOf(blurhashPreviewUrl(PHOTO, 1600, 900));
        const corners = [px[0], px[w - 1], px[w * (h - 1)], px[w * h - 1]];
        expect(new Set(corners.map(String)).size).toBe(4);
    });

    it.each([
        ["an empty string", ""],
        ["5 characters", "00TSU"],
        ["200 characters", "0".repeat(200)],
        ["a length that does not match its components", PHOTO + "00"],
        ["a character outside the alphabet", '00TS"A'],
        ["a character beyond ASCII", "00TSUé"],
        ["a number", 123456],
        ["null", null],
    ])("rejects %s", (_name, hash) => {
        expect(blurhashPreviewUrl(hash, 800, 600)).toBeNull();
    });

    it("usable as a placeholder", () => {
        expect(isMediaPreviewUrl(blurhashPreviewUrl(PHOTO, 800, 600)!)).toBe(
            true,
        );
        // The highest digits everywhere: every colour is out of range.
        const wild = "~".repeat(44); // 2x10 components
        expect(isMediaPreviewUrl(blurhashPreviewUrl(wild, 800, 600)!)).toBe(
            true,
        );
    });

    it.each([0, NaN, "12", -5, undefined, null, {}])(
        "a bad size falls back to 10x10: %s",
        (bad) => {
            for (const url of [
                blurhashPreviewUrl(PHOTO, bad, 900),
                blurhashPreviewUrl(PHOTO, 1600, bad),
            ])
                expect(pixelsOf(url)).toMatchObject({ w: 10, h: 10 });
        },
    );
});

describe("blurhashOf", () => {
    it("reads the unstable key first, then the stable one", () => {
        expect(
            blurhashOf({ "xyz.amorgan.blurhash": "00TSUA", blurhash: "other" }),
        ).toBe("00TSUA");
        expect(blurhashOf({ blurhash: "00TSUA" })).toBe("00TSUA");
    });

    it("gives null for anything that is not a string", () => {
        expect(blurhashOf({ "xyz.amorgan.blurhash": {} })).toBeNull();
        expect(blurhashOf({})).toBeNull();
        expect(blurhashOf(undefined)).toBeNull();
        expect(blurhashOf("00TSUA")).toBeNull();
    });
});
