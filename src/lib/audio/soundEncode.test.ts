import { describe, it, expect, vi, afterEach } from "vitest";
import { encodeSound, encodeWavFallback } from "./soundEncode";
import { MAX_SOUND_BYTES } from "../utils/soundboard";

const RATE = 48000;

function readBlob(blob: Blob): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(blob);
    });
}

function clip(seconds: number): Float32Array {
    const n = Math.round(seconds * RATE);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++)
        out[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / RATE);
    return out;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("WAV fallback", () => {
    it("uses the highest rate that fits 15 s of mono audio", async () => {
        vi.stubGlobal("AudioEncoder", undefined);
        const { blob, mimetype } = await encodeSound([clip(15)], RATE);
        expect(mimetype).toBe("audio/wav");
        expect(blob.size).toBeLessThanOrEqual(MAX_SOUND_BYTES);
        // 48 kHz would be 1,440,044 bytes (too big); 32 kHz gives 960,044.
        expect(blob.size).toBe(44 + 2 * 15 * 32000);

        const view = new DataView(await readBlob(blob));
        const ascii = (o: number, n: number) =>
            String.fromCharCode(
                ...Array.from({ length: n }, (_, i) => view.getUint8(o + i)),
            );
        expect(ascii(0, 4)).toBe("RIFF");
        expect(view.getUint32(4, true)).toBe(blob.size - 8);
        expect(ascii(8, 4)).toBe("WAVE");
        expect(ascii(12, 4)).toBe("fmt ");
        expect(view.getUint32(16, true)).toBe(16);
        expect(view.getUint16(20, true)).toBe(1); // PCM
        expect(view.getUint16(22, true)).toBe(1); // mono
        expect(view.getUint32(24, true)).toBe(32000);
        expect(view.getUint32(28, true)).toBe(64000);
        expect(view.getUint16(32, true)).toBe(2);
        expect(view.getUint16(34, true)).toBe(16);
        expect(ascii(36, 4)).toBe("data");
        expect(view.getUint32(40, true)).toBe(2 * 15 * 32000);
    });

    it("keeps 48 kHz for a short clip and writes 16-bit samples", async () => {
        const blob = encodeWavFallback([clip(1)], RATE);
        const view = new DataView(await readBlob(blob));
        expect(view.getUint32(24, true)).toBe(48000);
        expect(view.getUint32(40, true)).toBe(2 * RATE);
        // Peak sample 0.5 maps to about 16384 (no peak normalisation).
        const max = Math.max(
            ...Array.from({ length: RATE }, (_, i) =>
                view.getInt16(44 + 2 * i, true),
            ),
        );
        expect(max).toBeGreaterThan(15000);
        expect(max).toBeLessThan(17000);
    });

    it("downmixes multiple channels to mono", async () => {
        const blob = encodeWavFallback(
            [clip(0.1), new Float32Array(clip(0.1).length)],
            RATE,
        );
        const view = new DataView(await readBlob(blob));
        expect(view.getUint16(22, true)).toBe(1);
    });

    it("falls back to WAV when AudioEncoder is missing", async () => {
        vi.stubGlobal("AudioEncoder", undefined);
        const { mimetype } = await encodeSound([clip(0.5)], RATE);
        expect(mimetype).toBe("audio/wav");
    });
});
