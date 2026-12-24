import { describe, it, expect } from "vitest";
import jpeg from "jpeg-js";
import { jpegToProgressive } from "./jpegProgressive";
import { FIXTURES } from "./jpegProgressive.fixtures";
import { progressiveLayout } from "./jpegScans";

const bytesOf = (b64: string) => Uint8Array.from(Buffer.from(b64, "base64"));

function decode(data: Uint8Array) {
    return jpeg.decode(data, { useTArray: true, formatAsRGBA: false });
}

function markers(data: Uint8Array): number[] {
    const found: number[] = [];
    let p = 2;
    while (p + 3 < data.length) {
        const m = data[p + 1];
        found.push(m);
        if (m === 0xda) break;
        p += 2 + ((data[p + 2] << 8) | data[p + 3]);
    }
    return found;
}

/** A Samsung SEF trailer holding `records` (type, payload), as One UI writes it. */
function sefTrailer(records: [number, string][]): Buffer {
    const blocks = records.map(([type, text]) => {
        const head = Buffer.alloc(8);
        head.writeUInt16LE(type, 2);
        head.writeUInt32LE(text.length, 4);
        return Buffer.concat([head, Buffer.from(text, "latin1")]);
    });
    const dir = Buffer.alloc(12 + records.length * 12);
    dir.write("SEFH", 0, "latin1");
    dir.writeUInt32LE(107, 4);
    dir.writeUInt32LE(records.length, 8);
    let back = blocks.reduce((sum, b) => sum + b.length, 0);
    blocks.forEach((b, i) => {
        dir.writeUInt16LE(records[i][0], 12 + i * 12 + 2);
        dir.writeUInt32LE(back, 12 + i * 12 + 4);
        dir.writeUInt32LE(b.length, 12 + i * 12 + 8);
        back -= b.length;
    });
    const end = Buffer.alloc(8);
    end.writeUInt32LE(dir.length, 0);
    end.write("SEFT", 4, "latin1");
    return Buffer.concat([...blocks, dir, end]);
}

const SCREENSHOT_RECORDS: [number, string][] = [
    [0x0c51, "Samsung_Capture_InfoScreenshot"],
    [0x0da1, "Captured_App_Infocom.example.app"],
];

const withTail = (src: Uint8Array, tail: Uint8Array) =>
    new Uint8Array(Buffer.concat([src, tail]));

describe("jpegToProgressive", () => {
    for (const [name, b64] of Object.entries(FIXTURES)) {
        it(`rewrites ${name} as progressive with identical pixels`, () => {
            const src = bytesOf(b64);
            const out = jpegToProgressive(src);
            expect(out).not.toBeNull();
            expect(markers(out!)).toContain(0xc2);
            expect(markers(out!)).not.toContain(0xc0);
            const a = decode(src);
            const b = decode(out!);
            expect([b.width, b.height]).toEqual([a.width, a.height]);
            expect(Buffer.from(b.data).equals(Buffer.from(a.data))).toBe(true);
        });
    }

    it("keeps EXIF and ICC segments byte for byte", () => {
        const src = bytesOf(FIXTURES.exif);
        const out = jpegToProgressive(src)!;
        const app = (d: Uint8Array, m: number) => {
            const segs: string[] = [];
            let p = 2;
            while (d[p + 1] !== 0xda) {
                const len = (d[p + 2] << 8) | d[p + 3];
                if (d[p + 1] === m) {
                    segs.push(
                        Buffer.from(d.subarray(p, p + 2 + len)).toString("hex"),
                    );
                }
                p += 2 + len;
            }
            return segs;
        };
        expect(app(out, 0xe1)).toEqual(app(src, 0xe1));
        expect(app(out, 0xe2)).toEqual(app(src, 0xe2));
        expect(app(src, 0xe1)).toHaveLength(1);
    });

    it("gives the same bytes however many rewrites ran before", () => {
        // The encoder keeps a reusable event log per call; no state may carry over.
        const names = Object.keys(FIXTURES);
        const first = names.map((n) => jpegToProgressive(bytesOf(FIXTURES[n])));
        for (let i = names.length - 1; i >= 0; i--) {
            const again = jpegToProgressive(bytesOf(FIXTURES[names[i]]));
            expect(Buffer.from(again!).equals(Buffer.from(first[i]!))).toBe(
                true,
            );
        }
    });

    it("leaves an already progressive file alone", () => {
        const once = jpegToProgressive(bytesOf(FIXTURES.ycc420))!;
        expect(jpegToProgressive(once)).toBeNull();
    });

    it("refuses data after the end of the image", () => {
        const src = bytesOf(FIXTURES.gray);
        const tail = new Uint8Array([1, 2, 3, 4]);
        expect(jpegToProgressive(withTail(src, tail))).toBeNull();
    });

    it("rewrites a Samsung screenshot and drops its trailer", () => {
        const src = bytesOf(FIXTURES.ycc420);
        const out = jpegToProgressive(
            withTail(src, sefTrailer(SCREENSHOT_RECORDS)),
        );
        expect(out).toEqual(jpegToProgressive(src));
    });

    it("refuses a Samsung trailer that is not only screenshot info", () => {
        const src = bytesOf(FIXTURES.ycc420);
        const refused = (tail: Uint8Array) =>
            expect(jpegToProgressive(withTail(src, tail))).toBeNull();
        // Another record type, such as a motion photo's video.
        refused(
            sefTrailer([
                ...SCREENSHOT_RECORDS,
                [0x0a30, "MotionPhoto_Data....ftypmp42"],
            ]),
        );
        const good = sefTrailer(SCREENSHOT_RECORDS);
        // Bytes the directory does not account for, before or after.
        refused(Buffer.concat([Buffer.from([0]), good]));
        refused(Buffer.concat([good, Buffer.from([0])]));
        // Cut short, or a directory length pointing outside the trailer.
        refused(good.subarray(10));
        refused(good.subarray(good.length - 8));
        const badLength = Buffer.from(good);
        badLength.writeUInt32LE(0xffffffff, badLength.length - 8);
        refused(badLength);
    });

    it("sends all luma detail before the chroma detail", () => {
        const { componentIds, scans } = progressiveLayout(
            jpegToProgressive(bytesOf(FIXTURES.ycc420))!,
        )!;
        const luma = componentIds[0];
        const firstChroma = scans.findIndex(
            (s) => s.ss > 0 && s.componentIds[0] !== luma,
        );
        const before = scans.slice(0, firstChroma);
        expect(before.map((s) => [s.ss, s.se])).toEqual([
            [0, 0],
            [1, 5],
            [6, 63],
        ]);
        expect(before.slice(1).every((s) => s.componentIds[0] === luma)).toBe(
            true,
        );
    });

    it("sends every coefficient of every component down to its last bit", () => {
        for (const b64 of Object.values(FIXTURES)) {
            const { componentIds, scans } = progressiveLayout(
                jpegToProgressive(bytesOf(b64))!,
            )!;
            for (const id of componentIds) {
                // The lowest bit sent so far, per coefficient.
                const bit = new Array<number>(64).fill(0);
                const seen = new Array<boolean>(64).fill(false);
                for (const s of scans) {
                    if (!s.componentIds.includes(id)) continue;
                    for (let k = s.ss; k <= s.se; k++) {
                        // A refinement scan continues where the last one stopped.
                        expect(s.ah).toBe(seen[k] ? bit[k] : 0);
                        if (seen[k]) expect(s.al).toBe(s.ah - 1);
                        seen[k] = true;
                        bit[k] = s.al;
                    }
                }
                expect(seen.every(Boolean)).toBe(true);
                expect(bit.every((b) => b === 0)).toBe(true);
            }
        }
    });

    it("refuses truncated entropy data", () => {
        const src = bytesOf(FIXTURES.q100);
        const cut = new Uint8Array(src.length - 400 + 2);
        cut.set(src.subarray(0, src.length - 400));
        cut.set([0xff, 0xd9], src.length - 400);
        expect(jpegToProgressive(cut)).toBeNull();
    });

    it("refuses things that are not JPEGs", () => {
        expect(
            jpegToProgressive(new Uint8Array([0x89, 0x50, 0x4e, 0x47])),
        ).toBeNull();
        expect(jpegToProgressive(new Uint8Array(0))).toBeNull();
        expect(
            jpegToProgressive(new Uint8Array([0xff, 0xd8, 0xff])),
        ).toBeNull();
    });
});
