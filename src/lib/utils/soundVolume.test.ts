import { describe, expect, it } from "vitest";
import {
    VOLUME_MAX_PERCENT,
    VOLUME_MIN_PERCENT,
    clampPercent,
    clipsAt,
    gainDb,
    gainToPercent,
    isUnityGain,
    isWorthNormalizing,
    needsReencode,
    percentToGain,
    replaceSoundEntries,
    type SoundFileReplacement,
} from "./soundVolume";
import type { SoundPackContent } from "./soundboard";

describe("percent and gain", () => {
    it("maps 100% to unity and clamps to the slider range", () => {
        expect(percentToGain(100)).toBe(1);
        expect(percentToGain(50)).toBe(0.5);
        expect(percentToGain(0)).toBe(VOLUME_MIN_PERCENT / 100);
        expect(percentToGain(1000)).toBe(VOLUME_MAX_PERCENT / 100);
    });

    it("rounds percents to whole numbers", () => {
        expect(clampPercent(149.6)).toBe(150);
        expect(clampPercent(Number.NaN)).toBe(100);
    });

    it("maps a gain back to the nearest in-range percent", () => {
        expect(gainToPercent(1)).toBe(100);
        expect(gainToPercent(0.005)).toBe(VOLUME_MIN_PERCENT);
        expect(gainToPercent(8)).toBe(VOLUME_MAX_PERCENT);
        expect(gainToPercent(0)).toBe(VOLUME_MIN_PERCENT);
        expect(gainToPercent(Number.NaN)).toBe(VOLUME_MIN_PERCENT);
    });

    it("converts gain to dB", () => {
        expect(gainDb(1)).toBe(0);
        expect(gainDb(0.5)).toBeCloseTo(-6.02, 1);
        expect(gainDb(0)).toBe(-Infinity);
    });
});

describe("clipsAt", () => {
    it("flags a gain that pushes the peak above full scale", () => {
        expect(clipsAt(-3, 1)).toBe(false);
        expect(clipsAt(-4, 1.5)).toBe(false); // -4 + 3.52 dB
        expect(clipsAt(-3, 1.5)).toBe(true); // -3 + 3.52 dB
        expect(clipsAt(-3, 2)).toBe(true); // -3 + 6.02 dB
    });

    it("never flags silence", () => {
        expect(clipsAt(-Infinity, 8)).toBe(false);
    });
});

describe("needsReencode", () => {
    const max = 1024 * 1024;

    it("keeps an original that is unity and fits", () => {
        expect(needsReencode(1, 1000, max)).toBe(false);
        expect(needsReencode(1.005, 1000, max)).toBe(false);
    });

    it("re-encodes a gain change", () => {
        expect(needsReencode(1.5, 1000, max)).toBe(true);
        expect(needsReencode(0.8, 1000, max)).toBe(true);
    });

    it("re-encodes an oversize file even at unity gain", () => {
        expect(needsReencode(1, max + 1, max)).toBe(true);
    });

    it("recognises unity within 0.01", () => {
        expect(isUnityGain(0.995)).toBe(true);
        expect(isUnityGain(1.02)).toBe(false);
    });
});

describe("isWorthNormalizing", () => {
    it("skips gains within 1 dB of the target", () => {
        expect(isWorthNormalizing(1)).toBe(false);
        expect(isWorthNormalizing(1.1)).toBe(false); // about 0.8 dB
        expect(isWorthNormalizing(1.2)).toBe(true); // about 1.6 dB
        expect(isWorthNormalizing(0.8)).toBe(true);
    });
});

describe("replaceSoundEntries", () => {
    const info = { mimetype: "audio/ogg", size: 500, duration: 2000 };
    const content: SoundPackContent = {
        pack: { display_name: "Pack", avatar: "keep" },
        sounds: {
            a: {
                url: "mxc://s/a-old",
                body: "Alpha",
                info: { mimetype: "audio/wav", size: 9000, duration: 2000 },
                emoji: "🔥",
                extra: 1,
            },
            b: { url: "mxc://s/b-old" },
            c: { url: "mxc://s/c-now" },
        },
        other: "kept",
    };

    it("changes only url and info, keeping the other fields and order", () => {
        const replacements = new Map<string, SoundFileReplacement>([
            ["a", { fromMxc: "mxc://s/a-old", mxcUrl: "mxc://s/a-new", info }],
        ]);
        const { content: next, applied } = replaceSoundEntries(
            content,
            replacements,
        );
        expect(applied).toEqual(["a"]);
        expect(next.sounds?.a).toEqual({
            url: "mxc://s/a-new",
            body: "Alpha",
            info,
            emoji: "🔥",
            extra: 1,
        });
        expect(next.sounds?.b).toEqual({ url: "mxc://s/b-old" });
        expect(next.pack).toEqual(content.pack);
        expect(next.other).toBe("kept");
        expect(Object.keys(next.sounds ?? {})).toEqual(["a", "b", "c"]);
        // The input is not mutated.
        expect(content.sounds?.a?.url).toBe("mxc://s/a-old");
    });

    it("skips a sound removed meanwhile or replaced by someone else", () => {
        const replacements = new Map<string, SoundFileReplacement>([
            ["gone", { fromMxc: "mxc://s/x", mxcUrl: "mxc://s/y", info }],
            ["c", { fromMxc: "mxc://s/c-old", mxcUrl: "mxc://s/c-new", info }],
        ]);
        const result = replaceSoundEntries(content, replacements);
        expect(result.applied).toEqual([]);
        expect(result.content).toBe(content);
    });

    it("handles a pack with no sounds", () => {
        const replacements = new Map<string, SoundFileReplacement>([
            ["a", { fromMxc: "mxc://s/a", mxcUrl: "mxc://s/b", info }],
        ]);
        const result = replaceSoundEntries({}, replacements);
        expect(result.applied).toEqual([]);
    });
});
