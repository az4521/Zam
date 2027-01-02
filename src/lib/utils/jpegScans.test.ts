import { describe, it, expect } from "vitest";
import { jpegToProgressive } from "./jpegProgressive";
import { FIXTURES } from "./jpegProgressive.fixtures";
import {
    choosePrefix,
    jpegFirstPassDone,
    progressiveLayout,
    progressiveScanEnds,
} from "./jpegScans";

const bytesOf = (b64: string) => Uint8Array.from(Buffer.from(b64, "base64"));

describe("progressiveScanEnds", () => {
    for (const [name, b64] of Object.entries(FIXTURES)) {
        it(`returns valid scan ends for ${name}`, () => {
            const out = jpegToProgressive(bytesOf(b64));
            expect(out).not.toBeNull();
            const ends = progressiveScanEnds(out!)!;
            expect(ends).not.toBeNull();
            expect(ends.length).toBeGreaterThan(1);
            for (let i = 1; i < ends.length; i++) {
                expect(ends[i]).toBeGreaterThan(ends[i - 1]);
            }
            expect(ends[ends.length - 1] + 2).toBe(out!.length);
            expect(out![out!.length - 2]).toBe(0xff);
            expect(out![out!.length - 1]).toBe(0xd9);
            for (const e of ends) {
                expect(out![e]).toBe(0xff);
                expect(out![e + 1]).not.toBe(0x00);
            }
        });
    }

    it("returns null for baseline input", () => {
        expect(progressiveScanEnds(bytesOf(FIXTURES.ycc420))).toBeNull();
    });

    it("returns null for empty, random and truncated input", () => {
        expect(progressiveScanEnds(new Uint8Array(0))).toBeNull();
        expect(progressiveScanEnds(new Uint8Array([1, 2, 3, 4, 5]))).toBeNull();
        const out = jpegToProgressive(bytesOf(FIXTURES.ycc420))!;
        expect(progressiveScanEnds(out.subarray(0, out.length - 2))).toBeNull();
        expect(
            progressiveScanEnds(out.subarray(0, Math.floor(out.length / 2))),
        ).toBeNull();
    });
});

describe("choosePrefix", () => {
    for (const name of ["ycc420", "ycc444", "gray", "cmyk"]) {
        it(`respects limits and coverage for ${name}`, () => {
            const out = jpegToProgressive(bytesOf(FIXTURES[name]))!;
            const ends = progressiveScanEnds(out)!;
            expect(choosePrefix(out, out.length)).toEqual({
                length: ends[ends.length - 1],
                scanIndex: ends.length - 1,
            });
            // Smallest scan end whose prefix covers DC of every component plus a luma AC scan.
            let first = -1;
            for (let i = 0; i < ends.length && first < 0; i++) {
                if (choosePrefix(out, ends[i]) !== null) first = i;
            }
            expect(first).toBeGreaterThan(0);
            expect(choosePrefix(out, ends[first])).toEqual({
                length: ends[first],
                scanIndex: first,
            });
            expect(choosePrefix(out, ends[first] - 1)).toBeNull();
            expect(choosePrefix(out, 0)).toBeNull();
            expect(choosePrefix(out, ends[first] + 1)!.length).toBe(
                ends[first],
            );
        });
    }

    it("takes the smallest usable cut above maxBytes, up to the limit", () => {
        const out = jpegToProgressive(bytesOf(FIXTURES.ycc420))!;
        const ends = progressiveScanEnds(out)!;
        expect(choosePrefix(out, 1, out.length)!.length).toBe(ends[1]);
        expect(choosePrefix(out, 1, ends[1] - 1)).toBeNull();
    });

    it("accepts the DC scan alone on a phone-sized photo", () => {
        const out = jpegToProgressive(bytesOf(FIXTURES.ycc420))!;
        const ends = progressiveScanEnds(out)!;
        // Only the header's width matters to the choice: claim 4032 px.
        let p = 2;
        while (out[p + 1] !== 0xc2) p += 2 + ((out[p + 2] << 8) | out[p + 3]);
        out[p + 7] = 4032 >> 8;
        out[p + 8] = 4032 & 0xff;
        expect(choosePrefix(out, ends[0])).toEqual({
            length: ends[0],
            scanIndex: 0,
        });
    });

    it("returns null for non-progressive input", () => {
        expect(choosePrefix(bytesOf(FIXTURES.ycc420), 1e9)).toBeNull();
    });
});

describe("jpegFirstPassDone", () => {
    const fixture = (name: string) =>
        jpegToProgressive(bytesOf(FIXTURES[name]))!;

    it("first pass is done after scan 5, not before", () => {
        const out = fixture("ycc420");
        const ends = progressiveScanEnds(out)!;
        expect(jpegFirstPassDone(out.subarray(0, ends[4]))).toBe(false);
        expect(jpegFirstPassDone(out.subarray(0, ends[4] + 2))).toBe(true);
        expect(jpegFirstPassDone(out)).toBe(true);
    });

    it("a grey image needs three scans", () => {
        const out = fixture("gray");
        const ends = progressiveScanEnds(out)!;
        expect(jpegFirstPassDone(out.subarray(0, ends[2]))).toBe(false);
        expect(jpegFirstPassDone(out.subarray(0, ends[2] + 2))).toBe(true);
    });

    it("a baseline file is ready at once", () => {
        const bytes = bytesOf(FIXTURES.ycc420);
        let sos = 2;
        while (bytes[sos + 1] !== 0xda)
            sos += 2 + ((bytes[sos + 2] << 8) | bytes[sos + 3]);
        expect(jpegFirstPassDone(bytes.subarray(0, sos))).toBe(false);
        expect(jpegFirstPassDone(bytes.subarray(0, sos + 2))).toBe(true);
    });

    it("a refinement scan is no first version", () => {
        const out = fixture("ycc420");
        const scans = progressiveLayout(out)!.scans;
        // The last byte of scan 5's header, just before its data: Ah 0, Al n.
        let sos = scans[3].end;
        while (out[sos + 1] !== 0xda)
            sos += 2 + ((out[sos + 2] << 8) | out[sos + 3]);
        const last = sos + 1 + ((out[sos + 2] << 8) | out[sos + 3]);
        expect(out[last] >> 4).toBe(0);
        out[last] |= 0x10;
        expect(jpegFirstPassDone(out)).toBe(false);
    });

    it("an arithmetic-coded file is never ready", () => {
        const out = fixture("ycc420");
        let sof = 2;
        while (out[sof + 1] !== 0xc2)
            sof += 2 + ((out[sof + 2] << 8) | out[sof + 3]);
        for (const marker of [0xc9, 0xca]) {
            out[sof + 1] = marker;
            expect(jpegFirstPassDone(out)).toBe(false);
        }
    });

    it("empty and random bytes are not ready", () => {
        expect(jpegFirstPassDone(new Uint8Array(0))).toBe(false);
        expect(jpegFirstPassDone(new Uint8Array([1, 2, 3, 4, 5]))).toBe(false);
        expect(
            jpegFirstPassDone(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2])),
        ).toBe(false);
    });
});
