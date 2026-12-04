import { describe, expect, it } from "vitest";
import { parseSearchQuery } from "./messageSearch";
import {
    bloomByteSize,
    bloomMayMatch,
    buildBlockBloom,
    queryTrigramHashes,
} from "./trigramBloom";

describe("trigramBloom", () => {
    it("chooses power-of-two byte sizes within [512, 8192]", () => {
        expect(bloomByteSize(0)).toBe(512);
        expect(bloomByteSize(4000)).toBe(512);
        expect(bloomByteSize(10000)).toBe(1024);
        expect(bloomByteSize(1_000_000)).toBe(8192);
    });

    it("has zero false negatives across ASCII, accented text, phrases, and CJK", () => {
        const entries = [
            { b: "Hello Café World" },
            { b: "日本語テストメッセージ" },
            { b: "exact phrase matching works" },
        ];
        const bloom = buildBlockBloom(entries);

        expect(bloomMayMatch(bloom, parseSearchQuery("cafe"))).toBe(true);
        expect(bloomMayMatch(bloom, parseSearchQuery("CAFÉ"))).toBe(true);
        expect(bloomMayMatch(bloom, parseSearchQuery("日本語"))).toBe(true);
        expect(
            bloomMayMatch(bloom, parseSearchQuery('"phrase matching"')),
        ).toBe(true);
        expect(bloomMayMatch(bloom, parseSearchQuery("llo"))).toBe(true);
    });

    it("conservatively returns true for short (< 3 char) queries and empty/invalid blooms", () => {
        const bloom = buildBlockBloom([
            { b: "something completely different" },
        ]);
        expect(queryTrigramHashes(parseSearchQuery("東京"))).toHaveLength(0);
        expect(bloomMayMatch(bloom, parseSearchQuery("東京"))).toBe(true);
        expect(bloomMayMatch(bloom, parseSearchQuery("hi"))).toBe(true);
        expect(
            bloomMayMatch(new Uint8Array(0), parseSearchQuery("missingword")),
        ).toBe(true);
        expect(
            bloomMayMatch(new Uint8Array(300), parseSearchQuery("missingword")),
        ).toBe(true);
    });

    it("rejects blocks that clearly do not contain the query trigrams", () => {
        const bloom = buildBlockBloom(
            Array.from({ length: 100 }, (_, i) => ({
                b: `ordinary chat line number ${i} about groceries and weather`,
            })),
        );
        expect(bloomMayMatch(bloom, parseSearchQuery("xylophonequartz"))).toBe(
            false,
        );
        expect(
            bloomMayMatch(bloom, parseSearchQuery('"quantum entanglement"')),
        ).toBe(false);
    });
});
