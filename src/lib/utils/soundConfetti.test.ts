import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    CONFETTI_BURST_MS,
    CONFETTI_MAX_DELAY_MS,
    addConfettiBurst,
    confettiPieces,
    createSoundPlayTracker,
    removeConfettiBurst,
    type SoundPlayMark,
} from "./soundConfetti";

describe("addConfettiBurst / removeConfettiBurst", () => {
    it("stacks new bursts while preserving existing burst references", () => {
        const first: SoundPlayMark = { emoji: "🔊", seq: 1 };
        const second: SoundPlayMark = { emoji: "🎉", seq: 2 };

        const step1 = addConfettiBurst({}, "@alice:example.org", first);
        expect(step1.evicted).toEqual([]);
        expect(step1.next["@alice:example.org"]).toEqual([first]);

        const step2 = addConfettiBurst(
            step1.next,
            "@alice:example.org",
            second,
        );
        expect(step2.evicted).toEqual([]);
        expect(step2.next["@alice:example.org"]).toEqual([first, second]);
        expect(step2.next["@alice:example.org"][0]).toBe(first);
    });

    it("removes only the targeted seq and deletes the user key when empty", () => {
        const a: SoundPlayMark = { emoji: "🔊", seq: 1 };
        const b: SoundPlayMark = { emoji: "🎉", seq: 2 };
        const c: SoundPlayMark = { emoji: "🔥", seq: 3 };
        const map = { "@alice:example.org": [a, b, c] };

        const afterRemoveMiddle = removeConfettiBurst(
            map,
            "@alice:example.org",
            2,
        );
        expect(afterRemoveMiddle["@alice:example.org"]).toEqual([a, c]);

        // Unchanged reference when user or seq is missing
        expect(
            removeConfettiBurst(afterRemoveMiddle, "@bob:example.org", 1),
        ).toBe(afterRemoveMiddle);
        expect(
            removeConfettiBurst(afterRemoveMiddle, "@alice:example.org", 99),
        ).toBe(afterRemoveMiddle);

        const afterRemoveA = removeConfettiBurst(
            afterRemoveMiddle,
            "@alice:example.org",
            1,
        );
        const afterRemoveC = removeConfettiBurst(
            afterRemoveA,
            "@alice:example.org",
            3,
        );
        expect(afterRemoveC).toEqual({});
        expect("@alice:example.org" in afterRemoveC).toBe(false);
    });

    it("evicts oldest bursts when exceeding maxPerUser", () => {
        let map: Record<string, SoundPlayMark[]> = {};
        for (let seq = 1; seq <= 3; seq++) {
            map = addConfettiBurst(
                map,
                "@alice:example.org",
                { emoji: `${seq}`, seq },
                3,
            ).next;
        }
        const overflow = addConfettiBurst(
            map,
            "@alice:example.org",
            { emoji: "4", seq: 4 },
            3,
        );
        expect(overflow.evicted).toEqual([1]);
        expect(overflow.next["@alice:example.org"].map((b) => b.seq)).toEqual([
            2, 3, 4,
        ]);
    });
});

describe("confettiPieces", () => {
    it("is deterministic for a given seed and distinct across seeds", () => {
        const a1 = confettiPieces(1, 6, 36);
        const a2 = confettiPieces(1, 6, 36);
        const b = confettiPieces(2, 6, 36);

        expect(a1).toEqual(a2);
        expect(a1).not.toEqual(b);
    });

    it("returns empty array for count <= 0 and respects geometry bounds", () => {
        expect(confettiPieces(1, 0, 36)).toEqual([]);
        expect(confettiPieces(1, -2, 36)).toEqual([]);

        const range = 40;
        const pieces = confettiPieces(42, 8, range);
        expect(pieces).toHaveLength(8);
        for (const p of pieces) {
            expect(p.delay).toBeGreaterThanOrEqual(0);
            expect(p.delay).toBeLessThanOrEqual(CONFETTI_MAX_DELAY_MS);
            expect(p.scale).toBeGreaterThanOrEqual(0.8);
            expect(p.scale).toBeLessThanOrEqual(1.3);
            expect(p.rise).toBeGreaterThanOrEqual(range * 0.9);
            expect(p.rise).toBeLessThanOrEqual(range * 1.4);
        }
    });
});

describe("createSoundPlayTracker", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(10_000);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("stacks rapid overlapping plays and expires each burst independently", () => {
        let state = {
            soundPlays: {} as Record<string, SoundPlayMark>,
            soundConfetti: {} as Record<string, SoundPlayMark[]>,
        };
        const tracker = createSoundPlayTracker((next) => {
            state = next;
        });

        tracker.mark("@alice:example.org", "🔊", 2000);
        vi.advanceTimersByTime(300);
        tracker.mark("@alice:example.org", "🎉", 2000);

        expect(state.soundConfetti["@alice:example.org"]).toHaveLength(2);
        expect(
            state.soundConfetti["@alice:example.org"].map((b) => b.emoji),
        ).toEqual(["🔊", "🎉"]);

        // First burst expires at t = 10000 + CONFETTI_BURST_MS
        vi.advanceTimersByTime(CONFETTI_BURST_MS - 300);
        expect(state.soundConfetti["@alice:example.org"]).toHaveLength(1);
        expect(state.soundConfetti["@alice:example.org"][0].emoji).toBe("🎉");

        // Second burst expires 300ms later
        vi.advanceTimersByTime(300);
        expect(state.soundConfetti["@alice:example.org"]).toBeUndefined();
    });

    it("keeps short-sound confetti alive after its speaking indicator clears", () => {
        let state = {
            soundPlays: {} as Record<string, SoundPlayMark>,
            soundConfetti: {} as Record<string, SoundPlayMark[]>,
        };
        const tracker = createSoundPlayTracker((next) => {
            state = next;
        });

        tracker.mark("@alice:example.org", "💥", 800);
        expect(state.soundPlays["@alice:example.org"]?.emoji).toBe("💥");
        expect(state.soundConfetti["@alice:example.org"]).toHaveLength(1);

        vi.advanceTimersByTime(800);
        expect(state.soundPlays["@alice:example.org"]).toBeUndefined();
        expect(state.soundConfetti["@alice:example.org"]).toHaveLength(1);

        vi.advanceTimersByTime(CONFETTI_BURST_MS - 800);
        expect(state.soundConfetti["@alice:example.org"]).toBeUndefined();
    });

    it("preserves a longer speaking indicator when a shorter sound plays, and extends when a longer sound plays", () => {
        let state = {
            soundPlays: {} as Record<string, SoundPlayMark>,
            soundConfetti: {} as Record<string, SoundPlayMark[]>,
        };
        const tracker = createSoundPlayTracker((next) => {
            state = next;
        });

        tracker.mark("@alice:example.org", "🎷", 10_000);
        vi.advanceTimersByTime(1000);
        tracker.mark("@alice:example.org", "🔔", 1000);

        // Latest badge emoji updates, both bursts are active
        expect(state.soundPlays["@alice:example.org"]?.emoji).toBe("🔔");
        expect(state.soundConfetti["@alice:example.org"]).toHaveLength(2);

        // After short sound's 1000ms elapses, speaking indicator stays lit for the long sound
        vi.advanceTimersByTime(1000);
        expect(state.soundPlays["@alice:example.org"]).toBeDefined();

        // Short sound played near the end of the long sound extends if it ends later
        vi.advanceTimersByTime(7500);
        expect(state.soundPlays["@alice:example.org"]).toBeDefined();
        tracker.mark("@alice:example.org", "🥁", 2000);

        // Past original 10_000ms mark (at 10_000ms), indicator stays lit until 11_500ms
        vi.advanceTimersByTime(500);
        expect(state.soundPlays["@alice:example.org"]?.emoji).toBe("🥁");

        vi.advanceTimersByTime(1500);
        expect(state.soundPlays["@alice:example.org"]).toBeUndefined();
    });

    it("tracks multiple users independently", () => {
        let state = {
            soundPlays: {} as Record<string, SoundPlayMark>,
            soundConfetti: {} as Record<string, SoundPlayMark[]>,
        };
        const tracker = createSoundPlayTracker((next) => {
            state = next;
        });

        tracker.mark("@alice:example.org", "🔊", 1000);
        tracker.mark("@bob:example.org", "🎉", 2500);

        vi.advanceTimersByTime(1000);
        expect(state.soundPlays["@alice:example.org"]).toBeUndefined();
        expect(state.soundPlays["@bob:example.org"]?.emoji).toBe("🎉");
        expect(state.soundConfetti["@alice:example.org"]).toHaveLength(1);
        expect(state.soundConfetti["@bob:example.org"]).toHaveLength(1);
    });

    it("evicts oldest burst and cancels its timer when exceeding maxPerUser", () => {
        let emissions = 0;
        let state = {
            soundPlays: {} as Record<string, SoundPlayMark>,
            soundConfetti: {} as Record<string, SoundPlayMark[]>,
        };
        const tracker = createSoundPlayTracker(
            (next) => {
                emissions++;
                state = next;
            },
            { maxPerUser: 2, burstMs: 1700 },
        );

        tracker.mark("@alice:example.org", "1", 3000);
        vi.advanceTimersByTime(200);
        tracker.mark("@alice:example.org", "2", 3000);
        vi.advanceTimersByTime(200);
        tracker.mark("@alice:example.org", "3", 3000);

        expect(
            state.soundConfetti["@alice:example.org"].map((b) => b.emoji),
        ).toEqual(["2", "3"]);

        // Advance to when burst "1" would have expired (t = 1700ms -> +1300ms):
        // its timer was cancelled, and burst "2" is still active (expires at 1900ms)
        const emissionsBeforeEvictedExpiry = emissions;
        vi.advanceTimersByTime(1300);
        expect(emissions).toBe(emissionsBeforeEvictedExpiry);
        expect(
            state.soundConfetti["@alice:example.org"].map((b) => b.emoji),
        ).toEqual(["2", "3"]);
    });

    it("clear cancels all pending timers and empties both maps", () => {
        let emissions = 0;
        let state = {
            soundPlays: {} as Record<string, SoundPlayMark>,
            soundConfetti: {} as Record<string, SoundPlayMark[]>,
        };
        const tracker = createSoundPlayTracker((next) => {
            emissions++;
            state = next;
        });

        tracker.mark("@alice:example.org", "🔊", 2000);
        tracker.mark("@bob:example.org", "🎉", 2000);
        tracker.clear();

        expect(state.soundPlays).toEqual({});
        expect(state.soundConfetti).toEqual({});

        const emissionsAtClear = emissions;
        vi.advanceTimersByTime(10_000);
        expect(emissions).toBe(emissionsAtClear);
    });
});
