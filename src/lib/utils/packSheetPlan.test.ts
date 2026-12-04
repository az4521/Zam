import { describe, expect, it } from "vitest";
import { EMOJI_THUMB_SIZE } from "./pickerThumbCache";
import {
    PACK_SHEET_CACHE_MAX_BYTES,
    PACK_SHEET_CACHE_MAX_ENTRIES,
    PACK_SHEET_KINDS,
    SHEET_COLS,
    SHEET_FORMAT_VERSION,
    SHEET_MAX_CELLS,
    cellStyle,
    chunkPack,
    fitInCell,
    likelyAnimated,
    parsePackSheetIndex,
    parseSheetMeta,
    planPackSheetEviction,
    sheetDimensions,
    sheetKey,
    sheetRows,
    tightStyle,
    type CellRect,
    type PackSheetMeta,
} from "./packSheetPlan";

const img = (n: number) => ({ mxc: `mxc://ex.org/${n}` });

describe("chunkPack", () => {
    it("dedupes by mxc keeping the first, preserving order", () => {
        const out = chunkPack([
            { mxc: "mxc://a/1", mimetype: "image/png" },
            { mxc: "mxc://a/2" },
            { mxc: "mxc://a/1", mimetype: "image/gif" },
        ]);
        expect(out).toHaveLength(1);
        expect(out[0].map((i) => i.mxc)).toEqual(["mxc://a/1", "mxc://a/2"]);
        expect(out[0][0].mimetype).toBe("image/png");
    });

    it("splits at 64 cells", () => {
        const images = Array.from({ length: 150 }, (_, i) => img(i));
        const out = chunkPack(images);
        expect(out.map((c) => c.length)).toEqual([64, 64, 22]);
        expect(out.flat().map((i) => i.mxc)).toEqual(images.map((i) => i.mxc));
    });

    it("returns nothing for an empty pack and skips junk", () => {
        expect(chunkPack([])).toEqual([]);
        expect(
            chunkPack([{ mxc: "" }, null as unknown as { mxc: string }]),
        ).toEqual([]);
        expect(SHEET_MAX_CELLS).toBe(64);
    });
});

describe("sheetKey", () => {
    it("is stable for the same list", () => {
        const a = sheetKey("emoji", ["mxc://a/1", "mxc://a/2"]);
        expect(sheetKey("emoji", ["mxc://a/1", "mxc://a/2"])).toBe(a);
    });

    it("changes with order, kind and content", () => {
        const base = sheetKey("emoji", ["mxc://a/1", "mxc://a/2"]);
        expect(sheetKey("emoji", ["mxc://a/2", "mxc://a/1"])).not.toBe(base);
        expect(sheetKey("sticker", ["mxc://a/1", "mxc://a/2"])).not.toBe(base);
        expect(sheetKey("emoji", ["mxc://a/1"])).not.toBe(base);
    });

    it("is a URL-safe token", () => {
        expect(sheetKey("emoji", [])).toMatch(/^emoji-[0-9a-f]+$/);
        expect(sheetKey("sticker", ["mxc://a/b c"])).toMatch(
            /^[A-Za-z0-9_-]+$/,
        );
    });
});

describe("sheet geometry", () => {
    it("rows round up over the column count", () => {
        expect(sheetRows(1)).toBe(1);
        expect(sheetRows(SHEET_COLS)).toBe(1);
        expect(sheetRows(SHEET_COLS + 1)).toBe(2);
        expect(sheetRows(64)).toBe(8);
    });

    it("sheet pixel size follows the kind's cell", () => {
        expect(sheetDimensions("emoji", 9)).toEqual({
            width: 1024,
            height: 256,
        });
        expect(sheetDimensions("sticker", 64)).toEqual({
            width: 1024,
            height: 1024,
        });
    });
});

describe("likelyAnimated", () => {
    it("is true for a sniffed animation, a hint, or an animated mimetype", () => {
        expect(likelyAnimated({ mxc: "x" }, true)).toBe(true);
        expect(likelyAnimated({ mxc: "x", animatedHint: true }, false)).toBe(
            true,
        );
        expect(likelyAnimated({ mxc: "x", mimetype: "image/gif" }, false)).toBe(
            true,
        );
        expect(
            likelyAnimated({ mxc: "x", mimetype: "image/apng" }, false),
        ).toBe(true);
    });

    it("is false for a still image with no hint", () => {
        expect(likelyAnimated({ mxc: "x", mimetype: "image/png" }, false)).toBe(
            false,
        );
        expect(likelyAnimated({ mxc: "x" }, false)).toBe(false);
    });
});

describe("cellStyle", () => {
    const url = "blob:https://app.example/3f2a-1b";

    it("places the corners at 0% and 100%", () => {
        expect(cellStyle(url, 0, 2)).toBe(
            `background-image:url("${url}");background-size:800% 200%;background-position:0% 0%;background-repeat:no-repeat`,
        );
        expect(cellStyle(url, 7, 2)).toContain("background-position:100% 0%");
        expect(cellStyle(url, 8, 2)).toContain("background-position:0% 100%");
        expect(cellStyle(url, 15, 2)).toContain(
            "background-position:100% 100%",
        );
    });

    it("uses the same percent math as emojiSprites", () => {
        // 10 rows: cell (col 3, row 4) is at x = 3/7, y = 4/9.
        const style = cellStyle(url, 4 * SHEET_COLS + 3, 10);
        expect(style).toContain(
            `background-position:${(3 / 7) * 100}% ${(4 / 9) * 100}%`,
        );
        expect(style).toContain("background-size:800% 1000%");
    });

    it("returns empty for a non-blob url or a bad index", () => {
        expect(cellStyle("https://x.example/a.png", 0, 1)).toBe("");
        expect(cellStyle('blob:x")bad', 0, 1)).toBe("");
        expect(cellStyle(url, 8, 1)).toBe("");
        expect(cellStyle(url, -1, 1)).toBe("");
        expect(cellStyle(url, 0.5, 1)).toBe("");
        expect(cellStyle(url, 0, 0)).toBe("");
    });
});

describe("fitInCell", () => {
    it("fits a square into the cell with a 1 px gutter", () => {
        expect(fitInCell(96, 100, 100)).toEqual([1, 1, 94, 94]);
    });

    it("centres a wide image and keeps its ratio to whole pixels", () => {
        // 300x100 at 94 wide is 31.33 tall, drawn as 31, centred vertically.
        expect(fitInCell(96, 300, 100)).toEqual([1, 32, 94, 31]);
    });

    it("centres a tall image", () => {
        expect(fitInCell(96, 100, 300)).toEqual([32, 1, 31, 94]);
    });

    it("never draws less than 1 px or outside the gutter", () => {
        const extreme = fitInCell(96, 10000, 1) as CellRect;
        expect(extreme[3]).toBeGreaterThanOrEqual(1);
        expect(extreme[2]).toBe(94);
        const tiny = fitInCell(96, 1, 1) as CellRect;
        expect(tiny).toEqual([1, 1, 94, 94]);
    });

    it("rejects an empty or non-finite source", () => {
        expect(fitInCell(96, 0, 10)).toBeNull();
        expect(fitInCell(96, 10, Number.NaN)).toBeNull();
    });
});

/** Parse the numbers out of a tightStyle string. */
function parseTight(style: string) {
    const size = /background-size:([\d.e+-]+)% ([\d.e+-]+)%/.exec(style);
    const pos = /background-position:([\d.e+-]+)% ([\d.e+-]+)%/.exec(style);
    if (!size || !pos) throw new Error(`not a tight style: ${style}`);
    return {
        sx: Number(size[1]),
        sy: Number(size[2]),
        px: Number(pos[1]),
        py: Number(pos[2]),
    };
}

describe("tightStyle", () => {
    const url = "blob:https://app.example/3f2a-1b";

    /** The rect's edges, as fractions of the element, must be 0 and 1: the
     *  element shows exactly the drawn pixels and nothing else. */
    function expectExactRect(
        style: string,
        index: number,
        cols: number,
        rows: number,
        cell: number,
        rect: CellRect,
    ) {
        const { sx, sy, px, py } = parseTight(style);
        const bw = sx / 100; // background width, in element widths
        const bh = sy / 100;
        const offX = (px / 100) * (1 - bw);
        const offY = (py / 100) * (1 - bh);
        const x0 = (index % cols) * cell + rect[0];
        const y0 = Math.floor(index / cols) * cell + rect[1];
        const sheetW = cols * cell;
        const sheetH = rows * cell;
        expect(offX + (x0 / sheetW) * bw).toBeCloseTo(0, 9);
        expect(offX + ((x0 + rect[2]) / sheetW) * bw).toBeCloseTo(1, 9);
        expect(offY + (y0 / sheetH) * bh).toBeCloseTo(0, 9);
        expect(offY + ((y0 + rect[3]) / sheetH) * bh).toBeCloseTo(1, 9);
    }

    it("shows a square image's full drawn rect in one row", () => {
        const rect = fitInCell(96, 100, 100) as CellRect;
        const style = tightStyle(url, 0, { cell: 96, rows: 1, rect });
        expect(style).toBe(
            `background-image:url("${url}");background-size:${(768 / 94) * 100}% ${(96 / 94) * 100}%;background-position:${(1 / 674) * 100}% 50%;background-repeat:no-repeat`,
        );
        expectExactRect(style, 0, SHEET_COLS, 1, 96, rect);
    });

    it("shows a 3:1 wide image, cell 0", () => {
        const rect = fitInCell(96, 300, 100) as CellRect;
        const style = tightStyle(url, 0, { cell: 96, rows: 1, rect });
        const { sx, sy } = parseTight(style);
        expect(sx).toBeCloseTo((768 / 94) * 100, 9);
        expect(sy).toBeCloseTo((96 / 31) * 100, 9);
        expectExactRect(style, 0, SHEET_COLS, 1, 96, rect);
    });

    it("shows a tall 1:3 image", () => {
        const rect = fitInCell(96, 100, 300) as CellRect;
        expectExactRect(
            tightStyle(url, 0, { cell: 96, rows: 1, rect }),
            0,
            SHEET_COLS,
            1,
            96,
            rect,
        );
    });

    it("holds for the last cell of a row", () => {
        const rect = fitInCell(96, 300, 100) as CellRect;
        expectExactRect(
            tightStyle(url, 7, { cell: 96, rows: 1, rect }),
            7,
            SHEET_COLS,
            1,
            96,
            rect,
        );
    });

    it("holds for an index in the second row", () => {
        const rect = fitInCell(96, 300, 100) as CellRect;
        const style = tightStyle(url, 9, { cell: 96, rows: 2, rect });
        expectExactRect(style, 9, SHEET_COLS, 2, 96, rect);
        // Second row, second column: the y offset starts at the row.
        const { py } = parseTight(style);
        expect(py).toBeGreaterThan(50);
    });

    it("returns empty for a missing rect, a bad url or a bad index", () => {
        const rect: CellRect = [1, 1, 94, 94];
        expect(tightStyle(url, 0, { cell: 96, rows: 1, rect: null })).toBe("");
        expect(tightStyle(url, 0, { cell: 96, rows: 1, rect: undefined })).toBe(
            "",
        );
        expect(
            tightStyle("https://x.example/a.png", 0, {
                cell: 96,
                rows: 1,
                rect,
            }),
        ).toBe("");
        expect(tightStyle('blob:x")bad', 0, { cell: 96, rows: 1, rect })).toBe(
            "",
        );
        expect(tightStyle(url, 8, { cell: 96, rows: 1, rect })).toBe("");
        expect(
            tightStyle(url, 0, { cell: 96, rows: 1, rect: [0, 1, 94, 94] }),
        ).toBe("");
        expect(
            tightStyle(url, 0, { cell: 96, rows: 1, rect: [1, 1, 96, 94] }),
        ).toBe("");
    });
});

describe("parsePackSheetIndex", () => {
    it("keeps good entries and drops junk", () => {
        const out = parsePackSheetIndex([
            { key: "emoji-abc", bytes: 10, lastUsed: 5 },
            { key: "emoji-abc", bytes: 99, lastUsed: 6 },
            { key: "bad key!", bytes: 1, lastUsed: 1 },
            { key: "x", bytes: -1, lastUsed: 1 },
            { key: "y", bytes: 1, lastUsed: "now" },
            null,
            "junk",
        ]);
        expect(out).toEqual([{ key: "emoji-abc", bytes: 10, lastUsed: 5 }]);
    });

    it("returns an empty index for anything that is not an array", () => {
        expect(parsePackSheetIndex(null)).toEqual([]);
        expect(parsePackSheetIndex({ a: 1 })).toEqual([]);
        expect(parsePackSheetIndex("x")).toEqual([]);
    });
});

describe("planPackSheetEviction", () => {
    it("drops nothing within the limits", () => {
        const index = [
            { key: "a", bytes: 1000, lastUsed: 1 },
            { key: "b", bytes: 1000, lastUsed: 2 },
        ];
        expect(planPackSheetEviction(index, 10)).toEqual([]);
    });

    it("drops least recently used first until the byte cap holds", () => {
        const half = PACK_SHEET_CACHE_MAX_BYTES / 2;
        const index = [
            { key: "new", bytes: half, lastUsed: 30 },
            { key: "old", bytes: half, lastUsed: 10 },
            { key: "mid", bytes: half, lastUsed: 20 },
        ];
        expect(planPackSheetEviction(index, 100)).toEqual(["old"]);
    });

    it("drops by entry count too", () => {
        const index = Array.from(
            { length: PACK_SHEET_CACHE_MAX_ENTRIES + 2 },
            (_, i) => ({
                key: `k${i}`,
                bytes: 1,
                lastUsed: i,
            }),
        );
        expect(planPackSheetEviction(index, 1e9)).toEqual(["k0", "k1"]);
    });

    it("treats a future lastUsed as now", () => {
        const half = PACK_SHEET_CACHE_MAX_BYTES / 2;
        const index = [
            { key: "skewed", bytes: half, lastUsed: 1e15 },
            { key: "fresh", bytes: half, lastUsed: 50 },
            { key: "extra", bytes: 1, lastUsed: 60 },
        ];
        // "skewed" clamps to now (100), so "fresh" is the oldest.
        expect(planPackSheetEviction(index, 100)).toEqual(["fresh"]);
    });
});

describe("parseSheetMeta", () => {
    const valid = (): PackSheetMeta => ({
        v: SHEET_FORMAT_VERSION,
        kind: "emoji",
        cell: 128,
        cols: SHEET_COLS,
        rows: 2,
        mxcs: Array.from({ length: 9 }, (_, i) => `mxc://a/${i}`),
        animated: Array(9).fill(false),
        missing: Array(9).fill(false),
        rects: Array.from({ length: 9 }, () => [1, 1, 126, 126] as CellRect),
    });

    it("accepts a well-formed manifest", () => {
        const meta = parseSheetMeta(valid());
        expect(meta).not.toBeNull();
        expect(meta?.rows).toBe(2);
        expect(meta?.mxcs).toHaveLength(9);
        expect(meta?.rects[0]).toEqual([1, 1, 126, 126]);
    });

    it("rejects a different format version", () => {
        expect(parseSheetMeta({ ...valid(), v: 1 })).toBeNull();
        expect(parseSheetMeta({ ...valid(), v: 2 })).toBeNull();
        expect(parseSheetMeta({ ...valid(), v: 3 })).toBeNull();
        expect(
            parseSheetMeta({ ...valid(), v: SHEET_FORMAT_VERSION + 1 }),
        ).toBeNull();
    });

    it("is at format v4, the 128 px smoothed emoji rebuild", () => {
        expect(SHEET_FORMAT_VERSION).toBe(4);
    });

    it("fetches emoji above the server's 96px crop bucket", () => {
        expect(EMOJI_THUMB_SIZE).toBeGreaterThan(96);
        expect(PACK_SHEET_KINDS.emoji.fetchSize).toBe(EMOJI_THUMB_SIZE);
        // 128 px cells cover 36 px jumbo emoji on 3x screens.
        expect(PACK_SHEET_KINDS.emoji.cell).toBe(128);
    });

    it("treats a manifest without rects as stale", () => {
        const withoutRects: Partial<PackSheetMeta> = valid();
        delete withoutRects.rects;
        expect(parseSheetMeta(withoutRects)).toBeNull();
        expect(parseSheetMeta({ ...valid(), rects: [] })).toBeNull();
    });

    it("needs a rect for each drawn cell and none for a missing one", () => {
        const m = valid();
        const rects = [...m.rects];
        rects[3] = null; // drawn cell without a rect
        expect(parseSheetMeta({ ...m, rects })).toBeNull();

        const missing = [...m.missing];
        missing[2] = true; // missing cell still carrying a rect
        expect(parseSheetMeta({ ...m, missing })).toBeNull();

        const ok = [...m.rects];
        ok[2] = null;
        const okMissing = [...m.missing];
        okMissing[2] = true;
        expect(
            parseSheetMeta({ ...m, rects: ok, missing: okMissing }),
        ).not.toBeNull();
    });

    it("rejects a rect that leaves the cell or its gutter", () => {
        const m = valid();
        const rects = [...m.rects];
        rects[0] = [1, 1, 127, 126]; // 1 + 127 = 128 is not clear of the edge
        expect(parseSheetMeta({ ...m, rects })).toBeNull();
        rects[0] = [0, 1, 126, 126]; // no gutter on the left
        expect(parseSheetMeta({ ...m, rects })).toBeNull();
    });

    it("rejects mismatched lengths", () => {
        const m = valid();
        expect(parseSheetMeta({ ...m, animated: [false] })).toBeNull();
        expect(parseSheetMeta({ ...m, missing: [] })).toBeNull();
    });

    it("rejects a row count that does not fit the cells", () => {
        expect(parseSheetMeta({ ...valid(), rows: 1 })).toBeNull();
    });

    it("rejects unknown kinds, wrong cell sizes and bad values", () => {
        const m = valid();
        expect(parseSheetMeta({ ...m, kind: "avatar" })).toBeNull();
        expect(parseSheetMeta({ ...m, cell: 64 })).toBeNull();
        expect(
            parseSheetMeta({ ...m, mxcs: [1, 2, 3, 4, 5, 6, 7, 8, 9] }),
        ).toBeNull();
        expect(parseSheetMeta(null)).toBeNull();
        expect(parseSheetMeta("junk")).toBeNull();
    });
});
