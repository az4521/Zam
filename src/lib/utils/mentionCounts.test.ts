import { describe, expect, it } from "vitest";
import {
    formatMentionBadge,
    mentionCount,
    sumMentionCounts,
} from "./mentionCounts";

describe("mentionCount", () => {
    it("takes the larger of server highlight and local loud count", () => {
        expect(mentionCount(2, 5)).toBe(5);
        expect(mentionCount(7, 1)).toBe(7);
    });

    it("counts local mentions in encrypted rooms where the server has none", () => {
        expect(mentionCount(0, 3)).toBe(3);
    });

    it("is zero when nothing is counted, and never negative", () => {
        expect(mentionCount(0, 0)).toBe(0);
        expect(mentionCount(-1, -2)).toBe(0);
    });
});

describe("sumMentionCounts", () => {
    it("sums per-room counts", () => {
        expect(sumMentionCounts([1, 0, 4])).toBe(5);
    });

    it("ignores negative and empty input", () => {
        expect(sumMentionCounts([-3, 2])).toBe(2);
        expect(sumMentionCounts([])).toBe(0);
    });
});

describe("formatMentionBadge", () => {
    it("shows the exact number up to 99 and 99+ above", () => {
        expect(formatMentionBadge(1)).toBe("1");
        expect(formatMentionBadge(99)).toBe("99");
        expect(formatMentionBadge(100)).toBe("99+");
    });
});
