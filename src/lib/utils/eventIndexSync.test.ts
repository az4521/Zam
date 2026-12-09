import { beforeAll, describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
    addRange,
    subtractRanges,
    intersectRanges,
    rangesCover,
    packEntries,
    packRedactions,
    unpackBlock,
    dedupeEntries,
    entriesInRange,
    parseSyncBlock,
    parseSyncDone,
    parseSyncInfo,
    parseSyncProbe,
    parseSyncRedactions,
    parseSyncRequest,
    peerRefusal,
    rankPeerCandidates,
    redactionDigest,
    selectSyncPeers,
    shouldYieldSimultaneous,
    windowRanges,
    DAY_MS,
    capAudit,
    dayCounts,
    daysTheyLack,
    type IndexSyncBlock,
    type PeerCandidate,
    type Range,
} from "./eventIndexSync";
import { entryKey } from "./eventIndex";
import { eventIdHash, type CompactEntry } from "./indexBlock";
import { initPpmd } from "./ppmd";

const H = eventIdHash;

beforeAll(async () => {
    await initPpmd(readFileSync("src/lib/utils/ppmd.wasm"));
});

const entry = (id: string, t: number, b = `body ${id}`): CompactEntry => ({
    h: H(id),
    s: "@a:x",
    t,
    m: "m.text",
    b,
});

/** Base64 of a legacy chunk: deflate-raw of a JSON array, as older builds sent. */
async function legacyChunk(items: unknown[]): Promise<string> {
    const json = new TextEncoder().encode(JSON.stringify(items));
    const stream = new CompressionStream("deflate-raw");
    const writer = stream.writable.getWriter();
    void writer.write(json).then(() => writer.close());
    const bytes = new Uint8Array(
        await new Response(stream.readable).arrayBuffer(),
    );
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
}

/** Deterministic pseudo-random text, so the blocks don't compress away. */
function noise(seed: number, length: number): string {
    let x = seed || 1;
    let out = "";
    while (out.length < length) {
        x = (x * 1103515245 + 12345) & 0x7fffffff;
        out += x.toString(36);
    }
    return out.slice(0, length);
}

const validBlock = (): IndexSyncBlock => ({
    id: "req1",
    roomId: "!r:x",
    range: [0, 10],
    seq: 0,
    total: 1,
    data: "AAAA",
});

describe("addRange", () => {
    it("adds to an empty list", () => {
        expect(addRange([], [1, 5])).toEqual([[1, 5]]);
    });

    it("keeps disjoint ranges sorted", () => {
        expect(addRange([[10, 12]], [1, 3])).toEqual([
            [1, 3],
            [10, 12],
        ]);
    });

    it("merges overlapping and contained ranges", () => {
        expect(addRange([[1, 5]], [3, 9])).toEqual([[1, 9]]);
        expect(addRange([[1, 9]], [3, 4])).toEqual([[1, 9]]);
    });

    it("merges ranges that are adjacent (next starts 1 ms after the last ends)", () => {
        expect(addRange([[0, 4]], [5, 9])).toEqual([[0, 9]]);
    });

    it("leaves a 2 ms gap unmerged", () => {
        expect(addRange([[0, 4]], [6, 9])).toEqual([
            [0, 4],
            [6, 9],
        ]);
    });

    it("bridges several ranges with one addition", () => {
        expect(
            addRange(
                [
                    [0, 1],
                    [5, 6],
                    [10, 11],
                ],
                [1, 10],
            ),
        ).toEqual([[0, 11]]);
    });

    it("does not mutate its input", () => {
        const input: Range[] = [[0, 4]];
        addRange(input, [5, 9]);
        expect(input).toEqual([[0, 4]]);
    });

    it("ignores an invalid range", () => {
        expect(addRange([[0, 4]], [9, 1])).toEqual([[0, 4]]);
        expect(addRange([[0, 4]], [NaN, 9])).toEqual([[0, 4]]);
    });
});

describe("subtractRanges", () => {
    it("returns the whole want when nothing is covered", () => {
        expect(subtractRanges([0, 10], [])).toEqual([[0, 10]]);
    });

    it("returns nothing when fully covered", () => {
        expect(subtractRanges([2, 8], [[0, 10]])).toEqual([]);
        expect(subtractRanges([0, 10], [[0, 10]])).toEqual([]);
    });

    it("returns the gap in the middle", () => {
        expect(subtractRanges([0, 10], [[3, 5]])).toEqual([
            [0, 2],
            [6, 10],
        ]);
    });

    it("trims the left and right edges", () => {
        expect(subtractRanges([0, 10], [[0, 4]])).toEqual([[5, 10]]);
        expect(subtractRanges([0, 10], [[6, 20]])).toEqual([[0, 5]]);
    });

    it("returns several holes sorted", () => {
        expect(
            subtractRanges(
                [0, 20],
                [
                    [12, 14],
                    [3, 4],
                    [8, 9],
                ],
            ),
        ).toEqual([
            [0, 2],
            [5, 7],
            [10, 11],
            [15, 20],
        ]);
    });

    it("treats adjacent covering ranges as one cover", () => {
        expect(
            subtractRanges(
                [0, 9],
                [
                    [0, 4],
                    [5, 9],
                ],
            ),
        ).toEqual([]);
    });

    it("ignores have ranges outside want", () => {
        expect(
            subtractRanges(
                [10, 20],
                [
                    [0, 5],
                    [30, 40],
                ],
            ),
        ).toEqual([[10, 20]]);
    });

    it("handles an unsorted, overlapping have list", () => {
        expect(
            subtractRanges(
                [0, 10],
                [
                    [6, 8],
                    [2, 7],
                ],
            ),
        ).toEqual([
            [0, 1],
            [9, 10],
        ]);
    });

    it("returns nothing for an empty or invalid want", () => {
        expect(subtractRanges([5, 4], [])).toEqual([]);
        expect(subtractRanges([NaN, 4], [])).toEqual([]);
    });
});

describe("intersectRanges", () => {
    it("returns the overlap of two lists", () => {
        expect(
            intersectRanges(
                [
                    [0, 10],
                    [20, 30],
                ],
                [[5, 25]],
            ),
        ).toEqual([
            [5, 10],
            [20, 25],
        ]);
    });

    it("returns nothing for disjoint lists", () => {
        expect(intersectRanges([[0, 4]], [[5, 9]])).toEqual([]);
    });

    it("returns nothing when either side is empty", () => {
        expect(intersectRanges([], [[0, 9]])).toEqual([]);
        expect(intersectRanges([[0, 9]], [])).toEqual([]);
    });

    it("keeps a single shared millisecond", () => {
        expect(intersectRanges([[0, 5]], [[5, 9]])).toEqual([[5, 5]]);
    });

    it("merges adjacent input ranges before intersecting", () => {
        expect(
            intersectRanges(
                [
                    [0, 4],
                    [5, 9],
                ],
                [[3, 6]],
            ),
        ).toEqual([[3, 6]]);
    });
});

describe("rangesCover", () => {
    it("is true when one range covers the whole request", () => {
        expect(rangesCover([[0, 100]], [10, 20])).toBe(true);
    });

    it("is true across adjacent ranges", () => {
        expect(
            rangesCover(
                [
                    [0, 4],
                    [5, 9],
                ],
                [0, 9],
            ),
        ).toBe(true);
    });

    it("is false when a gap remains", () => {
        expect(
            rangesCover(
                [
                    [0, 4],
                    [6, 9],
                ],
                [0, 9],
            ),
        ).toBe(false);
    });

    it("is false for an invalid request", () => {
        expect(rangesCover([[0, 100]], [20, 10])).toBe(false);
    });
});

describe("packEntries", () => {
    it("returns one format 2 block for a small set with the request fields", () => {
        const blocks = packEntries(
            "!room:x",
            "req-1",
            [100, 200],
            [entry("$b", 150), entry("$a", 120)],
        );
        expect(blocks).toHaveLength(1);
        const [b] = blocks;
        expect(b).toMatchObject({
            id: "req-1",
            roomId: "!room:x",
            range: [100, 200],
            seq: 0,
            total: 1,
            fmt: 2,
        });
        expect(b.data.length).toBeLessThanOrEqual(40_000);
    });

    it("returns one empty block when there are no entries", async () => {
        const blocks = packEntries("!r:x", "req", [0, 50], []);
        expect(blocks).toHaveLength(1);
        expect(blocks[0]).toMatchObject({ seq: 0, total: 1, range: [0, 50] });
        expect(await unpackBlock(blocks[0])).toEqual([]);
    });

    it("sorts entries by timestamp before packing", async () => {
        const blocks = packEntries(
            "!r:x",
            "req",
            [0, 100],
            [entry("$c", 30), entry("$a", 10), entry("$b", 20)],
        );
        const out = await unpackBlock(blocks[0]);
        expect(out.map((e) => e.t)).toEqual([10, 20, 30]);
    });

    it("does not mutate its entries array", () => {
        const entries = [entry("$b", 20), entry("$a", 10)];
        packEntries("!r:x", "req", [0, 100], entries);
        expect(entries.map((e) => e.h)).toEqual([H("$b"), H("$a")]);
    });

    it("splits 2000 entries into several blocks, each within maxBytes", async () => {
        const entries: CompactEntry[] = [];
        for (let i = 0; i < 2000; i++) {
            entries.push(entry(`$e${i}`, 1_000_000 - i * 7, noise(i + 1, 120)));
        }
        const maxBytes = 40_000;
        const blocks = packEntries(
            "!big:x",
            "req-big",
            [0, 2_000_000],
            entries,
            maxBytes,
        );

        expect(blocks.length).toBeGreaterThan(1);
        blocks.forEach((b, i) => {
            expect(b.seq).toBe(i);
            expect(b.total).toBe(blocks.length);
            expect(b.data.length).toBeLessThanOrEqual(maxBytes);
            expect(b.range).toEqual([0, 2_000_000]);
            expect(b.roomId).toBe("!big:x");
        });

        const unpacked: CompactEntry[] = [];
        for (const b of blocks) unpacked.push(...(await unpackBlock(b)));
        expect(unpacked).toHaveLength(2000);
        expect(new Set(unpacked.map((e) => e.h)).size).toBe(2000);
        expect(unpacked.map((e) => e.t)).toEqual(
            [...unpacked.map((e) => e.t)].sort((a, b) => a - b),
        );
    });

    it("shortens the body of an entry too big to fit alone", async () => {
        const big = entry("$huge", 5, noise(7, 200_000));
        const blocks = packEntries("!r:x", "req", [0, 10], [big]);
        expect(blocks).toHaveLength(1);
        expect(blocks[0].data.length).toBeLessThanOrEqual(40_000);
        const [out] = await unpackBlock(blocks[0]);
        expect(out.h).toBe(H("$huge"));
        expect(out.t).toBe(5);
        expect(out.b.length).toBeGreaterThan(0);
        expect(out.b.length).toBeLessThan(big.b.length);
        expect(big.b.startsWith(out.b)).toBe(true);
    });

    it("throws when maxBytes cannot hold even an empty block", () => {
        expect(() => packEntries("!r:x", "req", [0, 1], [], 1)).toThrow(
            RangeError,
        );
    });

    it("throws when maxBytes cannot hold one entry with an empty body", () => {
        expect(() =>
            packEntries("!r:x", "req", [0, 1], [entry("$a", 1)], 1),
        ).toThrow(RangeError);
    });
});

describe("unpackBlock", () => {
    it("roundtrips the entries packed into a format 2 block", async () => {
        const entries = [entry("$1", 1, "héllo"), entry("$2", 2, "日本語")];
        const [block] = packEntries("!r:x", "req", [0, 5], entries);
        expect(await unpackBlock(block)).toEqual(entries);
    });

    it("keeps optional edit and voice fields", async () => {
        const edit: CompactEntry = {
            ...entry("$3", 3, "fixed"),
            v: 1,
            o: H("$1"),
        };
        const [block] = packEntries("!r:x", "req", [0, 5], [edit]);
        expect(await unpackBlock(block)).toEqual([edit]);
    });

    it("rejects a format 2 chunk that does not decode", async () => {
        const [block] = packEntries("!r:x", "req", [0, 5], [entry("$1", 1)]);
        // Header bytes that promise more meta than the chunk holds.
        const bytes = Uint8Array.from(atob(block.data), (c) => c.charCodeAt(0));
        const broken = bytes.slice(0, 6);
        broken[0] = 0xff;
        const data = btoa(String.fromCharCode(...broken));
        await expect(unpackBlock({ ...block, data })).rejects.toThrow();
        await expect(unpackBlock({ ...block, data: "AAAA" })).rejects.toThrow();
    });

    it("reads a legacy deflate chunk, dropping malformed items", async () => {
        const junk = [
            { e: "$good", s: "@a:x", t: 1, m: "m.text", b: "good" },
            { e: "$no-time", s: "@a:x", m: "m.text", b: "x" },
            { e: "$nan", s: "@a:x", t: NaN, m: "m.text", b: "x" },
            { e: "$bad-v", s: "@a:x", t: 4, m: "m.text", b: "x", v: 2 },
            { e: "$edit", s: "@a:x", t: 5, m: "m.text", b: "y", o: "$good" },
            null,
            "text",
        ];
        const out = await unpackBlock({
            ...validBlock(),
            data: await legacyChunk(junk),
        });
        expect(out).toEqual([
            {
                h: H("$good"),
                s: "@a:x",
                t: 1,
                m: "m.text",
                b: "good",
            },
            {
                h: H("$edit"),
                s: "@a:x",
                t: 5,
                m: "m.text",
                b: "y",
                o: H("$good"),
            },
        ]);
    });

    it("rejects legacy data that is not base64 deflate", async () => {
        await expect(
            unpackBlock({ ...validBlock(), data: "%%%not base64%%%" }),
        ).rejects.toThrow();
    });
});

describe("dedupeEntries", () => {
    it("drops entries whose key is already known", () => {
        const out = dedupeEntries(
            [entry("$a", 1), entry("$b", 2)],
            new Set([entryKey(entry("$a", 1))]),
        );
        expect(out).toEqual([entry("$b", 2)]);
    });

    it("keeps the first of repeated keys within incoming", () => {
        const out = dedupeEntries(
            [entry("$a", 1, "first"), entry("$a", 1, "second")],
            new Set(),
        );
        expect(out).toEqual([entry("$a", 1, "first")]);
    });

    it("keeps the same event at another time (its key differs)", () => {
        const out = dedupeEntries(
            [entry("$a", 2)],
            new Set([entryKey(entry("$a", 1))]),
        );
        expect(out).toEqual([entry("$a", 2)]);
    });

    it("returns an empty list for empty input", () => {
        expect(dedupeEntries([], new Set(["x"]))).toEqual([]);
    });
});

describe("entriesInRange", () => {
    const entries = [
        entry("$1", 0),
        entry("$2", 5),
        entry("$3", 10),
        entry("$4", 20),
    ];

    it("includes both ends of a range", () => {
        expect(entriesInRange(entries, [[5, 10]]).map((e) => e.h)).toEqual([
            H("$2"),
            H("$3"),
        ]);
    });

    it("matches any of several ranges", () => {
        expect(
            entriesInRange(entries, [
                [0, 0],
                [20, 30],
            ]).map((e) => e.h),
        ).toEqual([H("$1"), H("$4")]);
    });

    it("returns nothing for no ranges", () => {
        expect(entriesInRange(entries, [])).toEqual([]);
    });
});

describe("parseSyncBlock", () => {
    it("accepts a well-formed block", () => {
        expect(parseSyncBlock(validBlock())).toEqual(validBlock());
    });

    it("accepts the upper limits", () => {
        const max = {
            ...validBlock(),
            seq: 999,
            total: 1000,
            data: "A".repeat(100_000),
        };
        expect(parseSyncBlock(max)).not.toBeNull();
    });

    it("returns a fresh object without extra fields", () => {
        const parsed = parseSyncBlock({ ...validBlock(), extra: 1 });
        expect(parsed).toEqual(validBlock());
        expect(parsed).not.toBe(validBlock());
    });

    it.each([
        ["null", null],
        ["a string", "block"],
        ["an array", []],
        ["missing id", { ...validBlock(), id: undefined }],
        ["empty id", { ...validBlock(), id: "" }],
        ["numeric roomId", { ...validBlock(), roomId: 5 }],
        ["range not an array", { ...validBlock(), range: "0-10" }],
        ["range of length 3", { ...validBlock(), range: [0, 5, 9] }],
        ["NaN in range", { ...validBlock(), range: [NaN, 10] }],
        ["infinite range end", { ...validBlock(), range: [0, Infinity] }],
        ["from > to", { ...validBlock(), range: [10, 0] }],
        ["total 0", { ...validBlock(), total: 0 }],
        ["total 1001", { ...validBlock(), total: 1001 }],
        ["fractional total", { ...validBlock(), total: 1.5 }],
        ["negative seq", { ...validBlock(), seq: -1 }],
        ["seq equal to total", { ...validBlock(), seq: 1, total: 1 }],
        ["fractional seq", { ...validBlock(), seq: 0.5 }],
        ["data not a string", { ...validBlock(), data: 42 }],
        ["empty data", { ...validBlock(), data: "" }],
        ["data over 100000", { ...validBlock(), data: "A".repeat(100_001) }],
    ])("rejects %s", (_name, content) => {
        expect(parseSyncBlock(content)).toBeNull();
    });
});

describe("parseSyncRequest", () => {
    const valid = () => ({
        id: "req1",
        rooms: [
            { roomId: "!r:x", missing: [[0, 10] as Range, [20, 30] as Range] },
        ],
    });

    it("accepts a well-formed request", () => {
        expect(parseSyncRequest(valid())).toEqual(valid());
    });

    it("accepts a request with no rooms", () => {
        expect(parseSyncRequest({ id: "req", rooms: [] })).toEqual({
            id: "req",
            rooms: [],
        });
    });

    it("accepts a room with no missing ranges", () => {
        expect(
            parseSyncRequest({
                id: "req",
                rooms: [{ roomId: "!r:x", missing: [] }],
            }),
        ).toEqual({ id: "req", rooms: [{ roomId: "!r:x", missing: [] }] });
    });

    it("accepts 200 rooms and 50 ranges", () => {
        const rooms = Array.from({ length: 200 }, (_, i) => ({
            roomId: `!r${i}:x`,
            missing: Array.from({ length: 50 }, (_, j): Range => [j, j]),
        }));
        expect(parseSyncRequest({ id: "req", rooms })).not.toBeNull();
    });

    it("rejects more than 200 rooms", () => {
        const rooms = Array.from({ length: 201 }, (_, i) => ({
            roomId: `!r${i}:x`,
            missing: [],
        }));
        expect(parseSyncRequest({ id: "req", rooms })).toBeNull();
    });

    it("rejects more than 50 ranges in a room", () => {
        const missing = Array.from({ length: 51 }, (_, j) => [j, j]);
        expect(
            parseSyncRequest({
                id: "req",
                rooms: [{ roomId: "!r:x", missing }],
            }),
        ).toBeNull();
    });

    it.each([
        ["null", null],
        ["missing id", { rooms: [] }],
        ["empty id", { id: "", rooms: [] }],
        ["rooms not an array", { id: "req", rooms: {} }],
        ["room is a string", { id: "req", rooms: ["!r:x"] }],
        ["room missing roomId", { id: "req", rooms: [{ missing: [] }] }],
        [
            "missing not an array",
            { id: "req", rooms: [{ roomId: "!r:x", missing: "x" }] },
        ],
        [
            "bad range inside missing",
            {
                id: "req",
                rooms: [
                    {
                        roomId: "!r:x",
                        missing: [
                            [0, 1],
                            [NaN, 2],
                        ],
                    },
                ],
            },
        ],
        [
            "reversed range inside missing",
            { id: "req", rooms: [{ roomId: "!r:x", missing: [[5, 1]] }] },
        ],
    ])("rejects %s", (_name, content) => {
        expect(parseSyncRequest(content)).toBeNull();
    });
});

describe("windowRanges", () => {
    const at = (t: number): CompactEntry => ({
        h: H(`$${t}`),
        s: "@a:x",
        t,
        m: "m.text",
        b: "x",
    });

    it("tiles the range exactly, newest first", () => {
        const entries = [10, 20, 30, 40, 50].map(at);
        const w = windowRanges(entries, [0, 100], 2);
        expect(w).toEqual([
            [50, 100],
            [30, 49],
            [0, 29],
        ]);
    });

    it("never splits entries with the same timestamp", () => {
        const entries = [10, 20, 20, 20, 30].map(at);
        const w = windowRanges(entries, [0, 99], 2);
        for (const [lo, hi] of w) expect(lo <= hi).toBe(true);
        const starts = w.map((r) => r[0]);
        // 20 appears three times: it can't be a window start between them.
        expect(entries.filter((e) => e.t === 20).length).toBe(3);
        expect(w.filter(([lo, hi]) => lo <= 20 && 20 <= hi).length).toBe(1);
        expect(starts[starts.length - 1]).toBe(0);
    });

    it("returns the whole range for few or no entries", () => {
        expect(windowRanges([], [5, 9], 100)).toEqual([[5, 9]]);
        expect(windowRanges([at(7)], [5, 9], 100)).toEqual([[5, 9]]);
    });
});

describe("peerRefusal", () => {
    const ok = {
        encrypted: true,
        fromUser: "@me:x",
        ownUserId: "@me:x",
        fromDevice: "PHONE",
        ownDeviceId: "DESK",
        verified: true,
        allowed: true,
    };

    it("accepts a verified session of our own account", () => {
        expect(peerRefusal(ok)).toBeNull();
    });

    it.each([
        [{ encrypted: false }, "not Olm-encrypted"],
        [{ fromUser: "@other:x" }, "not our own account"],
        [{ fromDevice: undefined }, "unknown device"],
        [{ fromDevice: "DESK" }, "from this session"],
        [{ verified: false }, "session is not verified"],
        [{ allowed: false }, "session excluded by our settings"],
    ])("refuses %j", (patch, why) => {
        expect(peerRefusal({ ...ok, ...patch })).toBe(why);
    });
});

describe("dayCounts", () => {
    it("counts entries per UTC day, oldest first, skipping empty days", () => {
        const es = [
            entry("a", 3 * DAY_MS + 5),
            entry("b", DAY_MS),
            entry("c", 3 * DAY_MS + DAY_MS - 1),
            entry("d", DAY_MS + 10),
        ];
        expect(dayCounts(es)).toEqual([
            [1, 2],
            [3, 2],
        ]);
    });

    it("returns nothing for no entries", () => {
        expect(dayCounts([])).toEqual([]);
    });
});

describe("daysTheyLack", () => {
    it("lists days where we hold more, newest first", () => {
        expect(
            daysTheyLack(
                [
                    [1, 5],
                    [2, 3],
                    [4, 7],
                ],
                [
                    [1, 5],
                    [2, 1],
                ],
            ),
        ).toEqual([4, 2]);
    });

    it("ignores days where they hold as many or more", () => {
        expect(daysTheyLack([[1, 2]], [[1, 9]])).toEqual([]);
    });

    it("treats an empty list from them as holding nothing", () => {
        expect(daysTheyLack([[1, 1]], [])).toEqual([1]);
    });
});

describe("capAudit", () => {
    it("keeps whole rooms while under the cap", () => {
        const rooms = [{ roomId: "!a", days: [[1, 1] as [number, number]] }];
        expect(capAudit(rooms, 5)).toEqual(rooms);
    });

    it("keeps a room's newest days and drops later rooms when full", () => {
        const days = (n: number) =>
            Array.from({ length: n }, (_, i): [number, number] => [i, 1]);
        const out = capAudit(
            [
                { roomId: "!a", days: days(3) },
                { roomId: "!b", days: days(4) },
                { roomId: "!c", days: days(2) },
            ],
            5,
        );
        expect(out).toEqual([
            { roomId: "!a", days: days(3) },
            {
                roomId: "!b",
                days: [
                    [2, 1],
                    [3, 1],
                ],
            },
        ]);
    });

    it("keeps rooms with no entries, so the peer knows they hold nothing", () => {
        expect(capAudit([{ roomId: "!a", days: [] }], 5)).toEqual([
            { roomId: "!a", days: [] },
        ]);
    });
});

describe("parseSyncRequest audit", () => {
    const base = { id: "req1", rooms: [] };

    it("accepts day counts", () => {
        const req = {
            ...base,
            audit: [{ roomId: "!r:x", days: [[20000, 3]] }],
        };
        expect(parseSyncRequest(req)).toEqual(req);
    });

    it("rejects malformed day counts", () => {
        for (const days of [[[1]], [[1.5, 2]], [[-1, 2]], [["1", 2]], "x"]) {
            expect(
                parseSyncRequest({
                    ...base,
                    audit: [{ roomId: "!r:x", days }],
                }),
            ).toBeNull();
        }
    });

    it("rejects too many day counts in total", () => {
        const days = Array.from({ length: 1300 }, (_, i) => [i, 1]);
        expect(
            parseSyncRequest({
                ...base,
                audit: [
                    { roomId: "!a", days },
                    { roomId: "!b", days },
                ],
            }),
        ).toBeNull();
    });
});

describe("peer election and redaction tombstone sync", () => {
    it("ranks non-busy peers by entries, rooms, coveredMs, and deviceId", () => {
        const ranked = rankPeerCandidates([
            {
                deviceId: "BUSY",
                entries: 99999,
                rooms: 50,
                coveredMs: 1e9,
                busy: true,
                fmt: [2, 3],
            },
            {
                deviceId: "EMPTY",
                entries: 0,
                rooms: 0,
                coveredMs: 0,
                busy: false,
                fmt: [2, 3],
            },
            {
                deviceId: "LEGACY",
                entries: 500,
                rooms: 3,
                coveredMs: 1000,
                busy: false,
                fmt: [1],
            },
            {
                deviceId: "B",
                entries: 200,
                rooms: 4,
                coveredMs: 5000,
                busy: false,
                fmt: [2],
            },
            {
                deviceId: "A",
                entries: 200,
                rooms: 4,
                coveredMs: 5000,
                busy: false,
                fmt: [2, 3],
            },
            {
                deviceId: "TOP",
                entries: 300,
                rooms: 1,
                coveredMs: 100,
                busy: false,
                fmt: [2, 3],
            },
        ]);
        expect(ranked.map((c) => c.deviceId)).toEqual(["TOP", "A", "B"]);
        expect(shouldYieldSimultaneous("DEV_A", "DEV_B")).toBe(true);
        expect(shouldYieldSimultaneous("DEV_B", "DEV_A")).toBe(false);
    });

    it("parses and validates probe, info, and redactions messages", () => {
        expect(parseSyncProbe({ id: "p1", fmt: [2, 3] })).toEqual({
            id: "p1",
            fmt: [2, 3],
        });
        expect(parseSyncProbe({ id: "", fmt: [2] })).toBeNull();

        expect(
            parseSyncInfo({
                id: "p1",
                entries: 100,
                rooms: 3,
                coveredMs: 5000,
                busy: false,
                fmt: [2, 3],
            }),
        ).toEqual({
            id: "p1",
            entries: 100,
            rooms: 3,
            coveredMs: 5000,
            busy: false,
            fmt: [2, 3],
        });
        expect(
            parseSyncInfo({
                id: "p1",
                entries: -1,
                rooms: 3,
                coveredMs: 5000,
                busy: false,
                fmt: [2],
            }),
        ).toBeNull();

        const items: [string, number][] = [
            ["$e2", 200],
            ["$e1", 100],
        ];
        const packets = packRedactions("!r:x", "req1", items, 1);
        expect(packets).toHaveLength(2);
        expect(parseSyncRedactions(packets[0])).toEqual(packets[0]);
        expect(
            parseSyncRedactions({
                ...packets[0],
                items: [["$e1", -5]],
            }),
        ).toBeNull();
    });

    it("computes an order-independent redaction digest and handles v3 chunks", async () => {
        const d1 = redactionDigest([
            ["$b", 200],
            ["$a", 100],
        ]);
        const d2 = redactionDigest([
            ["$a", 100],
            ["$b", 200],
        ]);
        expect(d1).toEqual(d2);
        expect(redactionDigest([])).toEqual({ count: 0, hash: 0 });

        const linked: CompactEntry = { ...entry("$l", 500, "see link"), l: 1 };
        const v3 = packEntries("!r:x", "req", [0, 1000], [linked], 40_000, 3);
        expect(v3[0].fmt).toBe(3);
        expect(parseSyncBlock(v3[0])).toEqual(v3[0]);
        expect(await unpackBlock(v3[0])).toEqual([linked]);

        const v2 = packEntries("!r:x", "req", [0, 1000], [linked], 40_000, 2);
        expect(v2[0].fmt).toBe(2);
        expect((await unpackBlock(v2[0]))[0].l).toBeUndefined();
    });

    it("selects ranked, silent/legacy, mixed-fleet, busy, and empty peers", () => {
        const peer = (
            deviceId: string,
            over: Partial<PeerCandidate> = {},
        ): PeerCandidate => ({
            deviceId,
            entries: 100,
            rooms: 2,
            coveredMs: 5000,
            busy: false,
            fmt: [2, 3],
            ...over,
        });

        // All new ranked peers.
        expect(
            selectSyncPeers(
                ["D1", "D2"],
                [peer("D1", { entries: 50 }), peer("D2", { entries: 200 })],
            ),
        ).toEqual({ primary: ["D2"], followUp: ["D1"], retryBusy: false });

        // All silent/legacy peers (no probe replies) -> nothing queried.
        expect(selectSyncPeers(["OLD1", "OLD2"], [])).toEqual({
            primary: [],
            followUp: [],
            retryBusy: false,
        });

        // Mixed fleet: non-empty new peer + silent old peer -> only ask NEW.
        expect(
            selectSyncPeers(["NEW", "OLD"], [peer("NEW", { entries: 150 })]),
        ).toEqual({ primary: ["NEW"], followUp: [], retryBusy: false });

        // Mixed fleet: empty or busy new peer + silent old peer -> do not ask silent OLD.
        expect(
            selectSyncPeers(
                ["NEW", "OLD"],
                [peer("NEW", { entries: 0, coveredMs: 0 })],
            ),
        ).toEqual({ primary: [], followUp: [], retryBusy: false });
        expect(
            selectSyncPeers(["NEW", "OLD"], [peer("NEW", { busy: true })]),
        ).toEqual({ primary: [], followUp: [], retryBusy: true });

        // All replied, all busy.
        expect(
            selectSyncPeers(
                ["B1", "B2"],
                [peer("B1", { busy: true }), peer("B2", { busy: true })],
            ),
        ).toEqual({ primary: [], followUp: [], retryBusy: true });

        // All replied, all empty.
        expect(
            selectSyncPeers(
                ["E1", "E2"],
                [
                    peer("E1", { entries: 0, coveredMs: 0 }),
                    peer("E2", { entries: 0, coveredMs: 0 }),
                ],
            ),
        ).toEqual({ primary: [], followUp: [], retryBusy: false });
    });

    it("parses and validates INDEX_SYNC_DONE messages", () => {
        expect(parseSyncDone({ id: "req1", more: false })).toEqual({
            id: "req1",
            more: false,
        });
        expect(parseSyncDone({ id: "req2", more: true })).toEqual({
            id: "req2",
            more: true,
        });
        expect(parseSyncDone(null)).toBeNull();
        expect(parseSyncDone({ id: "", more: false })).toBeNull();
        expect(parseSyncDone({ id: "req1", more: "yes" })).toBeNull();
        expect(parseSyncDone({ id: "req1" })).toBeNull();
    });
});
