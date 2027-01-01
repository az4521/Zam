import { describe, it, expect } from "vitest";
import { createColumnMemory, placeStably } from "./gifColumns";

const key = (s: { id: string }) => s.id;
const one = () => 1;
const ids = (cols: { item: { id: string } }[][]) =>
    cols.map((c) => c.map((p) => p.item.id));
const items = (...names: string[]) => names.map((id) => ({ id }));

describe("placeStably", () => {
    it("places a fresh list round-robin when heights are equal", () => {
        const mem = createColumnMemory();
        const cols = placeStably(
            items("a", "b", "c", "d", "e"),
            2,
            key,
            one,
            mem,
        );
        expect(ids(cols)).toEqual([
            ["a", "c", "e"],
            ["b", "d"],
        ]);
    });

    it("keeps placed tiles in their columns when more are appended", () => {
        const mem = createColumnMemory();
        const before = placeStably(items("a", "b", "c"), 2, key, one, mem);
        const after = placeStably(
            items("a", "b", "c", "d", "e"),
            2,
            key,
            one,
            mem,
        );
        expect(before.map((c) => c.map((p) => p.item.id))).toEqual([
            ["a", "c"],
            ["b"],
        ]);
        // Everything placed before is still in the same column.
        expect(ids(after)[0].slice(0, 2)).toEqual(["a", "c"]);
        expect(ids(after)[1][0]).toBe("b");
    });

    it("does not move the survivors when the oldest page is dropped", () => {
        const mem = createColumnMemory();
        const all = items("a", "b", "c", "d", "e", "f");
        const full = placeStably(all, 3, key, one, mem);
        const trimmed = placeStably(all.slice(3), 3, key, one, mem);
        const column = (cols: { item: { id: string } }[][], id: string) =>
            cols.findIndex((c) => c.some((p) => p.item.id === id));
        expect(column(trimmed, "d")).toBe(column(full, "d"));
        expect(column(trimmed, "e")).toBe(column(full, "e"));
        expect(column(trimmed, "f")).toBe(column(full, "f"));
    });

    it("keeps the flat index of each tile", () => {
        const mem = createColumnMemory();
        const cols = placeStably(items("a", "b", "c"), 2, key, one, mem);
        const idxOf = Object.fromEntries(
            cols.flat().map((p) => [p.item.id, p.idx]),
        );
        expect(idxOf).toEqual({ a: 0, b: 1, c: 2 });
    });

    it("re-places everything when the column count changes", () => {
        const mem = createColumnMemory();
        placeStably(items("a", "b", "c", "d"), 1, key, one, mem);
        const cols = placeStably(items("a", "b", "c", "d"), 2, key, one, mem);
        expect(ids(cols)).toEqual([
            ["a", "c"],
            ["b", "d"],
        ]);
    });

    it("balances by height for new tiles", () => {
        const mem = createColumnMemory();
        const tall = { id: "tall", h: 3 };
        const cols = placeStably(
            [tall, { id: "s1", h: 1 }, { id: "s2", h: 1 }],
            2,
            (x) => x.id,
            (x) => x.h,
            mem,
        );
        expect(cols[0].map((p) => p.item.id)).toEqual(["tall"]);
        expect(cols[1].map((p) => p.item.id)).toEqual(["s1", "s2"]);
    });

    it("forgets keys that left the list, so a returning key is placed afresh", () => {
        const mem = createColumnMemory();
        placeStably(items("a", "b"), 2, key, one, mem);
        placeStably(items("b"), 2, key, one, mem);
        // b kept its column (1); a is new and takes the shorter column 0.
        const cols = placeStably(items("b", "a"), 2, key, one, mem);
        expect(ids(cols)).toEqual([["a"], ["b"]]);
    });

    it("clamps the column count to at least one", () => {
        const cols = placeStably(
            items("a", "b"),
            0,
            key,
            one,
            createColumnMemory(),
        );
        expect(ids(cols)).toEqual([["a", "b"]]);
    });
});
