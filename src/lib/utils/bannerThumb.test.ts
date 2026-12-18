import { describe, expect, it } from "vitest";
import { avatarThumbBoxPx, bannerThumbSize } from "./bannerThumb";

describe("bannerThumbSize", () => {
    it("requests the CSS size at 1x", () => {
        expect(bannerThumbSize(288, 64, 1)).toEqual({ width: 288, height: 64 });
    });

    it("scales by the device pixel ratio so 2x screens stay sharp", () => {
        expect(bannerThumbSize(288, 64, 2)).toEqual({
            width: 576,
            height: 128,
        });
    });

    it("rounds fractional ratios up", () => {
        expect(bannerThumbSize(288, 64, 1.25)).toEqual({
            width: 360,
            height: 80,
        });
    });

    it("clamps the ratio to 1..3", () => {
        expect(bannerThumbSize(100, 50, 0.5)).toEqual({
            width: 100,
            height: 50,
        });
        expect(bannerThumbSize(100, 50, 8)).toEqual({
            width: 300,
            height: 150,
        });
    });

    it("treats a missing or invalid ratio as 1x", () => {
        expect(bannerThumbSize(100, 50, undefined)).toEqual({
            width: 100,
            height: 50,
        });
        expect(bannerThumbSize(100, 50, NaN)).toEqual({
            width: 100,
            height: 50,
        });
        expect(bannerThumbSize(100, 50, 0)).toEqual({ width: 100, height: 50 });
    });
});

describe("avatarThumbBoxPx", () => {
    it("rounds up to a power of two with a 32px floor", () => {
        expect(avatarThumbBoxPx(16, 1)).toBe(32);
        expect(avatarThumbBoxPx(32, 1)).toBe(32);
        expect(avatarThumbBoxPx(80, 1)).toBe(128);
    });

    it("scales by clamped device pixel ratio", () => {
        expect(avatarThumbBoxPx(80, 2)).toBe(256);
        expect(avatarThumbBoxPx(80, 0.5)).toBe(128);
        expect(avatarThumbBoxPx(80, 8)).toBe(256);
        expect(avatarThumbBoxPx(80, undefined)).toBe(128);
    });
});
