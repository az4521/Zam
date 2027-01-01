import { describe, expect, it } from "vitest";
import { muxWebmAudio } from "./webmAudioMux";
import { isWebm } from "./webmProbe";

function text(buf: Uint8Array): string {
    return Array.from(buf, (b) => String.fromCharCode(b)).join("");
}

describe("muxWebmAudio", () => {
    const packets = Array.from({ length: 400 }, (_, i) => ({
        timestampUs: i * 20_000,
        durationUs: 20_000,
        data: new Uint8Array([i % 256, 1, 2, 3]),
    }));

    it("writes an Opus audio-only WebM", () => {
        const out = muxWebmAudio({
            codec: "opus",
            channels: 2,
            sampleRate: 48000,
            packets,
        });
        expect(isWebm(out)).toBe(true);
        const s = text(out);
        expect(s).toContain("webm");
        expect(s).toContain("A_OPUS");
        expect(s).toContain("OpusHead");
        expect(s).not.toContain("V_VP");
        // 8 s of audio: two clusters (5 s each) at least.
        expect(s.split("\x1f\x43\xb6\x75").length - 1).toBeGreaterThanOrEqual(
            2,
        );
    });

    it("needs CodecPrivate for Vorbis", () => {
        expect(() =>
            muxWebmAudio({
                codec: "vorbis",
                channels: 2,
                sampleRate: 44100,
                packets,
            }),
        ).toThrow();
        const out = muxWebmAudio({
            codec: "vorbis",
            channels: 2,
            sampleRate: 44100,
            packets,
            codecPrivate: new Uint8Array([2, 1, 1, 9, 9, 9]),
        });
        expect(text(out)).toContain("A_VORBIS");
    });

    it("rejects a track with no packets", () => {
        expect(() =>
            muxWebmAudio({
                codec: "opus",
                channels: 1,
                sampleRate: 48000,
                packets: [],
            }),
        ).toThrow();
    });
});
