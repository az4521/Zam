import { describe, expect, it } from "vitest";
import { muxOggVorbis, splitXiphHeaders } from "./oggVorbis";

describe("splitXiphHeaders", () => {
    it("splits the three Vorbis headers", () => {
        const a = new Uint8Array(30).fill(1);
        const b = new Uint8Array(300).fill(2); // needs a 255 run in its length
        const c = new Uint8Array(5).fill(3);
        const priv = new Uint8Array([2, 30, 255, 45, ...a, ...b, ...c]);
        const parts = splitXiphHeaders(priv);
        expect(parts?.map((p) => p.length)).toEqual([30, 300, 5]);
        expect(parts?.[1][0]).toBe(2);
        expect(parts?.[2][0]).toBe(3);
    });
    it("rejects data that is not Xiph-laced headers", () => {
        expect(splitXiphHeaders(new Uint8Array([1, 2, 3]))).toBeNull();
        expect(splitXiphHeaders(new Uint8Array([2, 200, 200, 1]))).toBeNull();
    });
});

describe("muxOggVorbis", () => {
    it("writes OggS pages with BOS first and EOS last", () => {
        const headers = [1, 2, 3].map((n) => new Uint8Array([n, n, n]));
        const packets = [0, 1].map((n) => ({
            data: new Uint8Array([9, n]),
            samples: 1024,
        }));
        const out = muxOggVorbis(headers, packets);
        const view = new DataView(out.buffer);
        const pages: { flags: number; granule: number }[] = [];
        for (let pos = 0; pos < out.length;) {
            expect(String.fromCharCode(...out.subarray(pos, pos + 4))).toBe(
                "OggS",
            );
            const segs = out[pos + 26];
            let len = 0;
            for (let i = 0; i < segs; i++) len += out[pos + 27 + i];
            pages.push({
                flags: out[pos + 5],
                granule: view.getUint32(pos + 6, true),
            });
            pos += 27 + segs + len;
        }
        expect(pages).toHaveLength(5);
        expect(pages[0].flags & 0x02).toBe(0x02);
        expect(pages[4].flags & 0x04).toBe(0x04);
        expect(pages[4].granule).toBe(2048);
    });
});
