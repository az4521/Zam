import { describe, it, expect } from "vitest";
import {
    VOCAL_CUT_ATTACK_S,
    VOCAL_CUT_BANDS,
    VOCAL_CUT_HOLD_MS,
    VOCAL_CUT_RELEASE_S,
    VOCAL_CUT_SPEECH_DB,
    bandGainDb,
    createSpeechHold,
    peakingResponseDb,
    speechHoldStep,
    vocalCutDepth,
    vocalCutMode,
    vocalCutResponseDb,
    vocalCutTimeConstant,
} from "./shareVocalCut";

describe("vocalCutMode", () => {
    it("is off when disabled, whatever the other switch says", () => {
        expect(vocalCutMode(false, true)).toBe("off");
        expect(vocalCutMode(false, false)).toBe("off");
    });
    it("follows the only-while-talking switch when enabled", () => {
        expect(vocalCutMode(true, true)).toBe("speaking");
        expect(vocalCutMode(true, false)).toBe("always");
    });
});

describe("vocalCutDepth", () => {
    it("never cuts when off", () => {
        expect(vocalCutDepth("off", true)).toBe(0);
        expect(vocalCutDepth("off", false)).toBe(0);
    });
    it("always cuts in always mode", () => {
        expect(vocalCutDepth("always", false)).toBe(1);
    });
    it("cuts only while someone talks in speaking mode", () => {
        expect(vocalCutDepth("speaking", true)).toBe(1);
        expect(vocalCutDepth("speaking", false)).toBe(0);
    });
});

describe("bandGainDb", () => {
    const band = { frequency: 1000, q: 1, gainDb: -10 };
    it("is exactly 0 dB at depth 0 (pass-through)", () => {
        expect(bandGainDb(band, 0)).toBe(0);
        expect(bandGainDb(band, -1)).toBe(0);
    });
    it("scales to the full cut and clamps", () => {
        expect(bandGainDb(band, 0.5)).toBe(-5);
        expect(bandGainDb(band, 1)).toBe(-10);
        expect(bandGainDb(band, 3)).toBe(-10);
    });
});

describe("vocalCutTimeConstant", () => {
    it("attacks fast and releases slowly", () => {
        expect(vocalCutTimeConstant(0, 1)).toBe(VOCAL_CUT_ATTACK_S);
        expect(vocalCutTimeConstant(1, 0)).toBe(VOCAL_CUT_RELEASE_S);
        expect(VOCAL_CUT_ATTACK_S).toBeLessThan(VOCAL_CUT_RELEASE_S);
    });
});

describe("speechHoldStep", () => {
    it("is quiet before anyone speaks", () => {
        const s = createSpeechHold();
        expect(speechHoldStep(s, -90, 0)).toBe(false);
    });
    it("turns on at once and holds through a short gap", () => {
        const s = createSpeechHold();
        expect(speechHoldStep(s, VOCAL_CUT_SPEECH_DB + 10, 1000)).toBe(true);
        expect(speechHoldStep(s, -90, 1000 + VOCAL_CUT_HOLD_MS - 1)).toBe(true);
        expect(speechHoldStep(s, -90, 1000 + VOCAL_CUT_HOLD_MS)).toBe(false);
    });
    it("does not count silence or the threshold itself", () => {
        const s = createSpeechHold();
        expect(speechHoldStep(s, VOCAL_CUT_SPEECH_DB, 0)).toBe(false);
        expect(speechHoldStep(s, -Infinity, 10)).toBe(false);
    });
});

describe("peakingResponseDb", () => {
    it("reaches the band's gain at its centre", () => {
        const band = { frequency: 1000, q: 1, gainDb: -12 };
        expect(peakingResponseDb(band, -12, 1000)).toBeCloseTo(-12, 3);
    });
    it("is flat at 0 dB gain", () => {
        const band = { frequency: 1000, q: 1, gainDb: -12 };
        for (const f of [50, 500, 1000, 5000])
            expect(peakingResponseDb(band, 0, f)).toBeCloseTo(0, 9);
    });
});

describe("vocal cut chain", () => {
    it("cuts the speech band deeply at full depth", () => {
        for (const f of [500, 800, 1000, 1500, 2000, 2500, 3000])
            expect(vocalCutResponseDb(f, 1)).toBeLessThan(-9);
    });
    it("cuts the band edges noticeably", () => {
        expect(vocalCutResponseDb(300, 1)).toBeLessThan(-5);
        expect(vocalCutResponseDb(3400, 1)).toBeLessThan(-6);
    });
    it("leaves bass and treble mostly alone", () => {
        expect(vocalCutResponseDb(60, 1)).toBeGreaterThan(-1.5);
        expect(vocalCutResponseDb(100, 1)).toBeGreaterThan(-2.5);
        expect(vocalCutResponseDb(10000, 1)).toBeGreaterThan(-2.5);
    });
    it("never boosts anything", () => {
        for (let f = 20; f < 20000; f *= 1.1)
            expect(vocalCutResponseDb(f, 1)).toBeLessThanOrEqual(1e-9);
    });
    it("is flat at depth 0", () => {
        for (const f of [100, 1000, 3000])
            expect(vocalCutResponseDb(f, 0)).toBeCloseTo(0, 9);
    });
    it("uses only cuts", () => {
        for (const b of VOCAL_CUT_BANDS) expect(b.gainDb).toBeLessThan(0);
    });
});
