import { describe, it, expect } from "vitest";
import {
    measureLoudness,
    normalizeGain,
    applyGain,
    TARGET_LOUDNESS_DB,
    PEAK_CEILING_DB,
    type AudioBufferLike,
} from "./soundLoudness";

const RATE = 48000;

function makeBuffer(
    channels: Float32Array[],
    sampleRate = RATE,
): AudioBufferLike {
    return {
        numberOfChannels: channels.length,
        sampleRate,
        length: channels[0].length,
        getChannelData: (i: number) => channels[i],
    };
}

function sine(amplitude: number, seconds: number, freq = 1000): Float32Array {
    const n = Math.round(seconds * RATE);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++)
        out[i] = amplitude * Math.sin((2 * Math.PI * freq * i) / RATE);
    return out;
}

describe("measureLoudness", () => {
    it("reports the RMS dB of a sine within 0.5 dB", () => {
        const amp = 0.1;
        const m = measureLoudness(makeBuffer([sine(amp, 2)]));
        const expected = 20 * Math.log10(amp) - 10 * Math.log10(2);
        expect(Math.abs(m.loudnessDb - expected)).toBeLessThan(0.5);
    });

    it("reports the sample peak in dBFS", () => {
        const m = measureLoudness(makeBuffer([sine(0.1, 1)]));
        expect(Math.abs(m.peakDb - -20)).toBeLessThan(0.05);
    });

    it("takes the peak over all channels", () => {
        const m = measureLoudness(makeBuffer([sine(0.1, 1), sine(0.5, 1)]));
        expect(Math.abs(m.peakDb - 20 * Math.log10(0.5))).toBeLessThan(0.05);
    });

    it("returns -Infinity loudness and peak for a silent clip", () => {
        const m = measureLoudness(makeBuffer([new Float32Array(RATE)]));
        expect(m.loudnessDb).toBe(-Infinity);
        expect(m.peakDb).toBe(-Infinity);
    });

    it("ignores a long silent or near-silent tail", () => {
        const loud = sine(0.1, 1);
        const tail = new Float32Array(3 * RATE);
        for (let i = 0; i < tail.length; i++)
            tail[i] = 1e-4 * Math.sin(i * 0.37);
        const joined = new Float32Array(loud.length + tail.length);
        joined.set(loud, 0);
        joined.set(tail, loud.length);
        const alone = measureLoudness(makeBuffer([loud]));
        const withTail = measureLoudness(makeBuffer([joined]));
        expect(Math.abs(withTail.loudnessDb - alone.loudnessDb)).toBeLessThan(
            0.5,
        );
    });

    it("applies the relative gate to quiet passages above the absolute gate", () => {
        const loud = sine(0.1, 1);
        const quiet = sine(0.01, 1);
        const joined = new Float32Array(loud.length + quiet.length);
        joined.set(loud, 0);
        joined.set(quiet, loud.length);
        const alone = measureLoudness(makeBuffer([loud]));
        const mixed = measureLoudness(makeBuffer([joined]));
        expect(Math.abs(mixed.loudnessDb - alone.loudnessDb)).toBeLessThan(0.5);
    });
});

describe("normalizeGain", () => {
    it("returns 1 for silence", () => {
        expect(
            normalizeGain({ loudnessDb: -Infinity, peakDb: -Infinity }),
        ).toBe(1);
    });

    it("brings loudness to the target when the peak allows it", () => {
        const m = { loudnessDb: -30, peakDb: -20 };
        const gain = normalizeGain(m);
        expect(gain).toBeCloseTo(
            Math.pow(10, (TARGET_LOUDNESS_DB - -30) / 20),
            6,
        );
    });

    it("caps gain so the peak stays under the ceiling", () => {
        const m = { loudnessDb: -40, peakDb: -6 };
        const gain = normalizeGain(m);
        expect(m.peakDb + 20 * Math.log10(gain)).toBeLessThanOrEqual(
            PEAK_CEILING_DB + 1e-9,
        );
        expect(gain).toBeLessThan(
            Math.pow(10, (TARGET_LOUDNESS_DB - -40) / 20),
        );
    });

    it("clamps gain to [0.05, 8]", () => {
        expect(normalizeGain({ loudnessDb: -90, peakDb: -80 })).toBe(8);
        expect(normalizeGain({ loudnessDb: 30, peakDb: -40 })).toBe(0.05);
    });
});

describe("applyGain", () => {
    it("scales each channel and hard-clips to [-1, 1]", () => {
        const buf = makeBuffer([
            Float32Array.from([0.5, -0.5, 0.2]),
            Float32Array.from([0.9, -0.9, 0]),
        ]);
        const out = applyGain(buf, 2);
        expect(out.length).toBe(2);
        expect(Array.from(out[0])).toEqual(
            [1, -1, 0.4].map((v) => Math.fround(v)),
        );
        expect(Array.from(out[1])).toEqual(
            [1, -1, 0].map((v) => Math.fround(v)),
        );
    });

    it("returns copies, not views of the input", () => {
        const src = Float32Array.from([0.1, 0.2]);
        const out = applyGain(makeBuffer([src]), 1);
        out[0][0] = 0.9;
        expect(src[0]).toBeCloseTo(0.1, 6);
    });
});
