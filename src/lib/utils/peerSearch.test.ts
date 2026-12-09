import { describe, expect, it } from "vitest";
import {
    MAX_PEER_SEARCH_CHUNKS,
    MAX_PEER_SEARCH_HIT_BODY,
    MAX_PEER_SEARCH_HITS,
    MAX_PEER_SEARCH_QUERY_LEN,
    MAX_PEER_SEARCH_ROOMS,
    clipHitBody,
    hitToCompactEntry,
    mergePeerSearchHits,
    packPeerSearchResults,
    parsePeerSearchAck,
    parsePeerSearchQuery,
    parsePeerSearchResult,
    toPeerSearchHit,
    type PeerSearchHit,
} from "./peerSearch";
import type { CompactEntry } from "./indexBlock";

function makeHit(
    i: number,
    overrides: Partial<PeerSearchHit> = {},
): PeerSearchHit {
    return {
        r: "!room:x",
        h: i + 1,
        t: 1_000 + i,
        s: "@alice:x",
        m: "m.text",
        b: `message ${i}`,
        ...overrides,
    };
}

describe("clipHitBody", () => {
    it("returns short bodies unchanged", () => {
        expect(clipHitBody("hello world", ["world"], 20)).toBe("hello world");
    });

    it("centers the clipped window around the first match", () => {
        const prefix = "a".repeat(200);
        const suffix = "b".repeat(200);
        const body = `${prefix} needle ${suffix}`;
        const clipped = clipHitBody(body, ["NEEDLE"], 40);
        expect(clipped.startsWith("...")).toBe(true);
        expect(clipped.endsWith("...")).toBe(true);
        expect(clipped).toContain("needle");
        expect(clipped.length).toBeLessThanOrEqual(46);
    });

    it("does not split UTF-16 surrogate pairs at either boundary", () => {
        const emoji = "😀"; // 2 UTF-16 code units
        const body = emoji.repeat(30); // length 60
        const clipped = clipHitBody(body, [], 5);
        expect(clipped.endsWith("...")).toBe(true);
        const inner = clipped.slice(0, -3);
        // Valid UTF-16: no lone high/low surrogates
        expect(encodeURIComponent(inner)).toBeTruthy();

        const centered = clipHitBody(
            `${emoji.repeat(10)}hit${emoji.repeat(10)}`,
            ["hit"],
            7,
        );
        expect(encodeURIComponent(centered)).toBeTruthy();
    });
});

describe("toPeerSearchHit / hitToCompactEntry", () => {
    it("round-trips compact entries including optional voice and link flags", () => {
        const entry: CompactEntry = {
            h: 123456,
            t: 9999,
            s: "@bob:x",
            m: "m.audio",
            b: "voice note https://example.com",
            v: 1,
            l: 1,
        };
        const hit = toPeerSearchHit("!r:x", entry, ["voice"]);
        expect(hit.r).toBe("!r:x");
        expect(hitToCompactEntry(hit)).toEqual(entry);
    });
});

describe("packPeerSearchResults", () => {
    it("emits one empty chunk when there are no hits", () => {
        const chunks = packPeerSearchResults("q1", [], true);
        expect(chunks).toEqual([
            { id: "q1", seq: 0, total: 1, complete: true, hits: [] },
        ]);
    });

    it("splits hits into multiple chunks under the byte cap", () => {
        const hits = Array.from({ length: 15 }, (_, i) =>
            makeHit(i, { b: "x".repeat(250) }),
        );
        const chunks = packPeerSearchResults("q2", hits, false, 1500);
        expect(chunks.length).toBeGreaterThan(1);
        const enc = new TextEncoder();
        for (let i = 0; i < chunks.length; i++) {
            expect(chunks[i].seq).toBe(i);
            expect(chunks[i].total).toBe(chunks.length);
            expect(chunks[i].complete).toBe(false);
            expect(
                enc.encode(JSON.stringify(chunks[i])).byteLength,
            ).toBeLessThanOrEqual(1500);
        }
        expect(chunks.flatMap((c) => c.hits)).toEqual(hits);
    });

    it("caps packed hits at MAX_PEER_SEARCH_HITS", () => {
        const hits = Array.from({ length: MAX_PEER_SEARCH_HITS + 25 }, (_, i) =>
            makeHit(i),
        );
        const chunks = packPeerSearchResults("q3", hits, true);
        expect(chunks.flatMap((c) => c.hits)).toHaveLength(
            MAX_PEER_SEARCH_HITS,
        );
    });
});

describe("parsers", () => {
    it("validates PeerSearchQuery and clamps limit", () => {
        expect(
            parsePeerSearchQuery({
                id: "q1",
                rooms: ["!a:x"],
                query: "hello",
                limit: 9999,
            }),
        ).toEqual({
            id: "q1",
            rooms: ["!a:x"],
            query: "hello",
            limit: MAX_PEER_SEARCH_HITS,
        });

        expect(parsePeerSearchQuery(null)).toBeNull();
        expect(
            parsePeerSearchQuery({ id: "", rooms: ["!a:x"], query: "hi" }),
        ).toBeNull();
        expect(
            parsePeerSearchQuery({ id: "q1", rooms: [], query: "hi" }),
        ).toBeNull();
        expect(
            parsePeerSearchQuery({
                id: "q1",
                rooms: Array.from(
                    { length: MAX_PEER_SEARCH_ROOMS + 1 },
                    (_, i) => `!r${i}:x`,
                ),
                query: "hi",
            }),
        ).toBeNull();
        expect(
            parsePeerSearchQuery({ id: "q1", rooms: ["!a:x"], query: "   " }),
        ).toBeNull();
        expect(
            parsePeerSearchQuery({
                id: "q1",
                rooms: ["!a:x"],
                query: "a".repeat(MAX_PEER_SEARCH_QUERY_LEN + 1),
            }),
        ).toBeNull();
        expect(
            parsePeerSearchQuery({
                id: "q1",
                rooms: ["!a:x"],
                query: "hi",
                limit: 0,
            }),
        ).toBeNull();
    });

    it("validates PeerSearchAck", () => {
        expect(parsePeerSearchAck({ id: "q1" })).toEqual({ id: "q1" });
        expect(parsePeerSearchAck({ id: "" })).toBeNull();
        expect(parsePeerSearchAck(null)).toBeNull();
    });

    it("validates PeerSearchResultChunk and rejects malformed fields", () => {
        const valid = {
            id: "q1",
            seq: 0,
            total: 1,
            complete: true,
            hits: [makeHit(1, { v: 1, l: 1 })],
        };
        expect(parsePeerSearchResult(valid)).toEqual(valid);

        expect(parsePeerSearchResult({ ...valid, seq: 1 })).toBeNull();
        expect(
            parsePeerSearchResult({
                ...valid,
                total: MAX_PEER_SEARCH_CHUNKS + 1,
            }),
        ).toBeNull();
        expect(
            parsePeerSearchResult({
                ...valid,
                hits: [
                    makeHit(1, {
                        b: "x".repeat(MAX_PEER_SEARCH_HIT_BODY + 17),
                    }),
                ],
            }),
        ).toBeNull();
        expect(
            parsePeerSearchResult({
                ...valid,
                hits: [makeHit(1, { h: -1 })],
            }),
        ).toBeNull();
        expect(
            parsePeerSearchResult({
                ...valid,
                hits: [{ ...makeHit(1), v: 2 }],
            }),
        ).toBeNull();
    });
});

describe("mergePeerSearchHits", () => {
    it("dedupes by (room, hash, ts), sorts newest-first, and enforces limit", () => {
        const a = makeHit(1, { r: "!r1:x", h: 10, t: 100 });
        const b = makeHit(2, { r: "!r1:x", h: 20, t: 300 });
        const dupA = makeHit(99, { r: "!r1:x", h: 10, t: 100, b: "duplicate" });
        const c = makeHit(3, { r: "!r2:x", h: 30, t: 200 });

        expect(mergePeerSearchHits([a], [dupA, b, c], 2)).toEqual([b, c]);
    });
});
