import { describe, it, expect } from "vitest";
import {
    nextBackfillLimit,
    updateVisibleRatio,
    countRowsAbove,
    countRowsBelow,
    shouldTryIndexJump,
    BACKFILL_MAX_EVENTS,
    BACKFILL_MIN_EVENTS,
    INITIAL_VISIBLE_RATIO,
    INDEX_JUMP_MIN_EMPTY_STREAK,
} from "./backfillSizing";

describe("nextBackfillLimit", () => {
    it("asks for the usual page in an ordinary room", () => {
        expect(nextBackfillLimit(30, INITIAL_VISIBLE_RATIO)).toBe(15);
    });

    it("aims for the page size it is given", () => {
        expect(nextBackfillLimit(90, INITIAL_VISIBLE_RATIO, 0, 40)).toBe(40);
        expect(nextBackfillLimit(90, 0.5, 0, 40)).toBe(80);
        expect(nextBackfillLimit(90, 0.01, 0, 40)).toBe(300);
    });

    it("scales up when few events are visible, even when rowsNeeded is small", () => {
        // 1 in 4 visible: 15 rows need 60 events.
        expect(nextBackfillLimit(30, 0.25)).toBe(60);
        // Steady scrolling only needs 2 rows, but still scales up so invisible events don't starve it.
        expect(nextBackfillLimit(2, 0.25)).toBe(60);
    });

    it("ramps quickly on consecutive empty pages", () => {
        expect(nextBackfillLimit(2, 1, 0)).toBe(15);
        expect(nextBackfillLimit(2, 1, 1)).toBe(60);
        expect(nextBackfillLimit(2, 1, 2)).toBe(150);
        expect(nextBackfillLimit(2, 1, 3)).toBe(300);
        expect(nextBackfillLimit(2, 1, 10)).toBe(300);
    });

    it("stays within bounds", () => {
        expect(nextBackfillLimit(30, 0)).toBe(BACKFILL_MAX_EVENTS);
        expect(nextBackfillLimit(1, 1)).toBe(BACKFILL_MIN_EVENTS);
        expect(nextBackfillLimit(-5, 1)).toBe(BACKFILL_MIN_EVENTS);
    });
});

describe("shouldTryIndexJump", () => {
    it("triggers once emptyStreak reaches threshold unless showAllEvents is on", () => {
        expect(shouldTryIndexJump(INDEX_JUMP_MIN_EMPTY_STREAK - 1, false)).toBe(
            false,
        );
        expect(shouldTryIndexJump(INDEX_JUMP_MIN_EMPTY_STREAK, false)).toBe(
            true,
        );
        expect(shouldTryIndexJump(INDEX_JUMP_MIN_EMPTY_STREAK + 2, false)).toBe(
            true,
        );
        expect(shouldTryIndexJump(INDEX_JUMP_MIN_EMPTY_STREAK, true)).toBe(
            false,
        );
    });
});

describe("updateVisibleRatio", () => {
    it("moves halfway toward the last page's share", () => {
        expect(updateVisibleRatio(1, 0, 15)).toBe(0.5);
        expect(updateVisibleRatio(0.5, 15, 15)).toBe(0.75);
    });

    it("converges in a join-heavy room so pages grow", () => {
        let ratio = INITIAL_VISIBLE_RATIO;
        const limits: number[] = [];
        for (let i = 0; i < 7; i++) {
            const limit = nextBackfillLimit(30, ratio);
            limits.push(limit);
            // 1 visible message per 50 events.
            ratio = updateVisibleRatio(ratio, Math.round(limit / 50), limit);
        }
        expect(limits[0]).toBe(15);
        expect(limits.at(-1)).toBe(BACKFILL_MAX_EVENTS);
    });

    it("ignores an empty request and clamps odd input", () => {
        expect(updateVisibleRatio(0.3, 5, 0)).toBe(0.3);
        expect(updateVisibleRatio(0, 40, 20)).toBe(0.5);
        expect(updateVisibleRatio(1, -3, 20)).toBe(0.5);
    });
});

describe("countRowsAbove", () => {
    const rows = (bottoms: number[]) =>
        bottoms.map((bottom) => ({
            getBoundingClientRect: () => ({ bottom }),
        }));

    it("counts rows ending at or above the line", () => {
        expect(countRowsAbove(rows([10, 20, 30, 40]), 25)).toBe(2);
        expect(countRowsAbove(rows([10, 20, 30, 40]), 20)).toBe(2);
        expect(countRowsAbove(rows([10, 20, 30, 40]), 0)).toBe(0);
        expect(countRowsAbove(rows([10, 20, 30, 40]), 99)).toBe(4);
        expect(countRowsAbove(rows([]), 5)).toBe(0);
    });
});

describe("countRowsBelow", () => {
    const rows = (tops: number[]) =>
        tops.map((top) => ({
            getBoundingClientRect: () => ({ top }),
        }));

    it("counts rows starting at or below the line", () => {
        expect(countRowsBelow(rows([10, 20, 30, 40]), 25)).toBe(2);
        expect(countRowsBelow(rows([10, 20, 30, 40]), 20)).toBe(3);
        expect(countRowsBelow(rows([10, 20, 30, 40]), 0)).toBe(4);
        expect(countRowsBelow(rows([10, 20, 30, 40]), 99)).toBe(0);
        expect(countRowsBelow(rows([]), 5)).toBe(0);
    });
});
