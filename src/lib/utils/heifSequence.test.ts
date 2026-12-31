import { describe, expect, it } from "vitest";
import { heifSequenceToMp4, heifSequenceVideo } from "./heifSequence";
import { readAvcPicture } from "./heifAvc";
import { boxesIn, findBox, fourcc, viewOf } from "./isoBoxes";

const text = (s: string) => [...s].map((c) => c.charCodeAt(0));
const u16 = (n: number) => [(n >> 8) & 255, n & 255];
const u32 = (n: number) => [...u16(n >>> 16), ...u16(n & 0xffff)];
const box = (type: string, ...body: number[][]) => {
    const flat = body.flat();
    return [...u32(flat.length + 8), ...text(type), ...flat];
};
const full = (type: string, flags: number, ...body: number[][]) =>
    box(type, u32(flags), ...body);

const AVCC = [1, 0x64, 0, 0x1f, 0xff];
const FTYP = box("ftyp", text("avcs"), u32(0), text("msf1"), text("avcs"));

function sequence(
    repeatFlag: number,
    handler = "pict",
    /** In the movie's timescale: 1000 to the second, and a round takes 2 s. */
    trackDuration = 0xffffffff,
    edits: number[][] = [u32(0)],
): Uint8Array {
    const build = (offset: number) => [
        ...FTYP,
        ...full("meta", 0),
        ...box(
            "moov",
            full("mvhd", 0, u32(0), u32(0), u32(1000), u32(0xffffffff)),
            box(
                "trak",
                full(
                    "tkhd",
                    0,
                    u32(0),
                    u32(0),
                    u32(1),
                    u32(0),
                    u32(trackDuration),
                ),
                box("edts", full("elst", repeatFlag, ...edits)),
                box(
                    "mdia",
                    full("mdhd", 0, u32(0), u32(0), u32(600), u32(1200)),
                    full("hdlr", 0, u32(0), text(handler)),
                    box(
                        "minf",
                        box(
                            "stbl",
                            full(
                                "stsd",
                                0,
                                u32(1),
                                box(
                                    "avc1",
                                    new Array(78).fill(0),
                                    box("avcC", AVCC),
                                ),
                            ),
                            full("stsz", 0, u32(0), u32(2), u32(3), u32(4)),
                            full("stco", 0, u32(1), u32(offset)),
                        ),
                    ),
                ),
            ),
        ),
        ...box("mdat", [7, 8, 9, 1, 2, 3, 4]),
    ];
    return new Uint8Array(build(build(0).length - 7));
}

const all = (b: Uint8Array) => ({ body: 0, end: b.length });

describe("heifSequenceToMp4", () => {
    it("relabels the picture track without moving anything", () => {
        const bytes = sequence(0);
        const size = bytes.length;
        expect(heifSequenceToMp4(bytes)).toBe(1);
        expect(bytes.length).toBe(size);
        expect(boxesIn(bytes, 0, size).map((b) => b.type)).toEqual([
            "ftyp",
            "free",
            "moov",
            "mdat",
        ]);
        expect(fourcc(bytes, 8)).toBe("isom");
        const hdlr = findBox(
            bytes,
            all(bytes),
            "moov",
            "trak",
            "mdia",
            "hdlr",
        )!;
        expect(fourcc(bytes, hdlr.body + 8)).toBe("vide");
        expect(
            findBox(bytes, all(bytes), "moov", "trak", "edts"),
        ).not.toBeNull();
    });

    it("gives an endlessly repeating sequence the length of one round", () => {
        const bytes = sequence(1);
        heifSequenceToMp4(bytes);
        const mvhd = findBox(bytes, all(bytes), "moov", "mvhd")!;
        const tkhd = findBox(bytes, all(bytes), "moov", "trak", "tkhd")!;
        expect(viewOf(bytes).getUint32(mvhd.body + 16)).toBe(2000);
        expect(viewOf(bytes).getUint32(tkhd.body + 20)).toBe(2000);
        expect(findBox(bytes, all(bytes), "moov", "trak", "edts")).toBeNull();
    });

    it("tells how many times to play it", () => {
        const plays = (...args: Parameters<typeof sequence>) =>
            heifSequenceToMp4(sequence(...args));
        const edit = [u32(1), u32(2000), u32(0), u32(0x10000)];
        // Not marked as repeating, whatever its duration says.
        expect(plays(0)).toBe(1);
        expect(plays(0, "pict", 6000, edit)).toBe(1);
        expect(plays(1, "pict", 0xffffffff, edit)).toBe(Infinity);
        expect(plays(1, "pict", 6000, edit)).toBe(3);
        expect(plays(1, "pict", 2000, edit)).toBe(1);
        // No usable edit: a round is as long as the pictures.
        expect(plays(1, "pict", 4000)).toBe(2);
    });

    it("leaves other files unchanged", async () => {
        const noPictures = sequence(0, "soun");
        const before = noPictures.slice();
        expect(heifSequenceToMp4(noPictures)).toBe(0);
        expect(noPictures).toEqual(before);
        expect(heifSequenceToMp4(new Uint8Array([1, 2, 3]))).toBe(0);
        expect(await heifSequenceVideo([new Uint8Array(40)])).toBeNull();
    });

    it("survives a file cut short anywhere", () => {
        const bytes = sequence(1);
        for (let n = 0; n < bytes.length; n++) {
            expect(() => heifSequenceToMp4(bytes.slice(0, n))).not.toThrow();
            expect(() => readAvcPicture(bytes.slice(0, n))).not.toThrow();
        }
    });
});

/** A still: items 1 (and 2, for a grid) are H.264; item 9 is the grid. */
function still(grid: boolean): Uint8Array {
    const infe = (id: number, type: string) =>
        box("infe", [2, 0, 0, 0], u16(id), u16(0), text(type), [0]);
    const ids = grid ? [1, 2, 9] : [1];
    const gridData = [0, 0, 0, 1, ...u16(30), ...u16(10)];
    const build = (offset: number) => [
        ...box("ftyp", text("avci"), u32(0), text("mif1"), text("avci")),
        ...full(
            "meta",
            0,
            full("pitm", 0, u16(grid ? 9 : 1)),
            full(
                "iinf",
                0,
                u16(ids.length),
                ...ids.map((id) => infe(id, id === 9 ? "grid" : "avc1")),
            ),
            box(
                "iloc",
                [1, 0, 0, 0],
                u16(0x4400),
                u16(ids.length),
                ...ids.map((id) => [
                    ...u16(id),
                    ...u16(id === 9 ? 1 : 0),
                    ...u16(0),
                    ...u16(1),
                    ...u32(id === 9 ? 0 : offset + (id - 1) * 2),
                    ...u32(id === 9 ? 8 : 2),
                ]),
            ),
            box(
                "iprp",
                box(
                    "ipco",
                    box("avcC", AVCC),
                    full("ispe", 0, u32(20), u32(10)),
                    box("irot", [1]),
                ),
                full(
                    "ipma",
                    0,
                    u32(ids.length),
                    ...ids.map((id) =>
                        id === 9
                            ? [...u16(9), 2, 2, 3]
                            : [...u16(id), 3, 0x81, 2, 3],
                    ),
                ),
            ),
            full("iref", 0, box("dimg", u16(9), u16(2), u16(1), u16(2))),
            box("idat", gridData),
        ),
        ...box("mdat", [5, 6, 7, 8]),
    ];
    return new Uint8Array(build(build(0).length - 4));
}

describe("readAvcPicture", () => {
    it("reads a single picture with its size and rotation", () => {
        const picture = readAvcPicture(still(false))!;
        expect(picture.tiles.map((t) => [...t.data])).toEqual([[5, 6]]);
        expect([...picture.tiles[0].avcC]).toEqual(AVCC);
        expect(picture.size).toEqual({ width: 20, height: 10 });
        expect(picture.transforms).toEqual([{ kind: "rotate", turns: 1 }]);
    });

    it("reads a grid of tiles", () => {
        const picture = readAvcPicture(still(true))!;
        expect(picture.tiles.map((t) => [...t.data])).toEqual([
            [5, 6],
            [7, 8],
        ]);
        expect(picture.columns).toBe(2);
        expect(picture.size).toEqual({ width: 30, height: 10 });
    });

    it("takes the first picture of a sequence", () => {
        const picture = readAvcPicture(sequence(0))!;
        expect([...picture.tiles[0].data]).toEqual([7, 8, 9]);
        expect(picture.size).toBeNull();
    });
});
