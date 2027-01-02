import { describe, expect, it } from "vitest";
import {
    CONGESTION_FLOOR_MS,
    CONGESTION_HOLD_MAX_MS,
    CONGESTION_HOLD_MS,
    CongestionCap,
    RedundancyController,
    RED_MIN_ON_MS,
} from "./audioRedundancy";

function feed(c: RedundancyController, losses: number[], start = 0) {
    const out: (boolean | null)[] = [];
    losses.forEach((l, i) => out.push(c.push(l, start + i * 3000)));
    return out;
}

describe("RedundancyController", () => {
    it("stays off on a clean link", () => {
        const c = new RedundancyController();
        expect(feed(c, Array(20).fill(0)).every((r) => r === null)).toBe(true);
        expect(c.on).toBe(false);
    });

    it("ignores a single spike", () => {
        const c = new RedundancyController();
        feed(c, [0, 0, 0.1, 0, 0]);
        expect(c.on).toBe(false);
    });

    it("comes on after sustained loss", () => {
        const c = new RedundancyController();
        const r = feed(c, [0.03, 0.04, 0.05]);
        expect(r[2]).toBe(true);
        expect(c.on).toBe(true);
    });

    it("waits out the minimum on-time, then needs a quiet stretch", () => {
        const c = new RedundancyController();
        feed(c, [0.05, 0.05, 0.05]);
        const quiet = feed(c, Array(10).fill(0), 9000);
        // 10 quiet samples span 27 s, under the minimum.
        expect(quiet.every((r) => r === null)).toBe(true);
        expect(c.on).toBe(true);
        expect(c.push(0, 6000 + RED_MIN_ON_MS)).toBe(false);
        expect(c.on).toBe(false);
    });

    it("stays on while loss lingers just above the off threshold", () => {
        const c = new RedundancyController();
        feed(c, [0.05, 0.05, 0.05]);
        for (let i = 0; i < 30; i++) c.push(i % 5 === 0 ? 0.01 : 0, 70_000 + i);
        expect(c.on).toBe(true);
    });

    it("ignores missing samples", () => {
        const c = new RedundancyController();
        expect(c.push(null, 0)).toBeNull();
        expect(c.push(Number.NaN, 0)).toBeNull();
    });

    it("stays on for good when it may not switch off", () => {
        const c = new RedundancyController(true);
        feed(c, [0.05, 0.05, 0.05]);
        expect(c.on).toBe(true);
        // Long after the minimum on-time, on a perfectly clean link.
        const quiet = feed(c, Array(40).fill(0), 70_000);
        expect(quiet.every((r) => r === null)).toBe(true);
        expect(c.on).toBe(true);
        expect(c.depth()).toBe(1);
    });

    it("sends two frames on a very lossy link", () => {
        const c = new RedundancyController();
        expect(c.depth()).toBe(0);
        feed(c, [0.03, 0.04, 0.05]);
        expect(c.depth()).toBe(1);
        feed(c, [0.1, 0.12, 0.1], 9000);
        expect(c.depth()).toBe(2);
    });
});

describe("CongestionCap", () => {
    const STEP = 3000;

    /** Feeds round trips one sample apart and remembers the time. */
    function link() {
        const cap = new CongestionCap();
        let now = 1_000_000;
        const feed = (rtt: number | null, route: string | null = "a") => {
            now += STEP;
            return cap.sample(rtt, route, now);
        };
        return {
            feed,
            feedAll: (rtts: (number | null)[]) => rtts.map((r) => feed(r)),
            /** How long a calm link takes to raise the cap, from the first
             *  calm sample. */
            calmUntilRaise(rtt: number): number {
                const before = feed(rtt);
                for (
                    let ms = STEP;
                    ms <= 2 * CONGESTION_HOLD_MAX_MS;
                    ms += STEP
                )
                    if (feed(rtt) > before) return ms;
                return Infinity;
            },
        };
    }

    it("allows two copies on a steady link", () => {
        const { feedAll } = link();
        expect(new Set(feedAll(Array(100).fill(40)))).toEqual(new Set([2]));
    });

    it("gives up one copy per sample that shows a queue", () => {
        const { feedAll } = link();
        expect(feedAll([40, 40, 200, 200, 200])).toEqual([2, 2, 1, 0, 0]);
    });

    it("leaves a small rise alone", () => {
        const { feedAll } = link();
        expect(feedAll([40, 160, 160])).toEqual([2, 2, 2]);
    });

    it("gives the copies back one at a time once the link is calm", () => {
        const { feed, feedAll } = link();
        feedAll([40, 200, 200]);
        // The first calm sample, then 27 s of them.
        expect(feedAll(Array(10).fill(40)).at(-1)).toBe(0);
        expect(feed(40)).toBe(1);
        expect(feedAll(Array(9).fill(40)).at(-1)).toBe(1);
        expect(feed(40)).toBe(2);
    });

    it("starts the calm over after a rise too small to act on", () => {
        const { feed, feedAll, calmUntilRaise } = link();
        feedAll([40, 200, 200]);
        feedAll(Array(9).fill(40));
        expect(feed(140)).toBe(0);
        expect(calmUntilRaise(40)).toBe(CONGESTION_HOLD_MS);
    });

    it("waits twice as long after a relapse, up to a limit", () => {
        const { feed, feedAll, calmUntilRaise } = link();
        feedAll([40, 200, 200]);
        const waits: number[] = [];
        for (let i = 0; i < 6; i++) {
            waits.push(calmUntilRaise(40));
            expect(feed(250)).toBe(0);
        }
        expect(waits).toEqual(
            [30, 60, 120, 240, 240, 240].map((s) => s * 1000),
        );
    });

    it("counts a relapse once, however long it lasts", () => {
        const { feedAll, calmUntilRaise } = link();
        feedAll([40, 200, 200]);
        expect(calmUntilRaise(40)).toBe(CONGESTION_HOLD_MS);
        feedAll([250, 900, 1400, 600]);
        expect(calmUntilRaise(40)).toBe(2 * CONGESTION_HOLD_MS);
    });

    it("does not wait longer when the queue returns after the hold", () => {
        const { feedAll, calmUntilRaise } = link();
        feedAll([40, 200, 200]);
        calmUntilRaise(40);
        calmUntilRaise(40);
        feedAll(Array(11).fill(40));
        feedAll([200, 200]);
        expect(calmUntilRaise(40)).toBe(CONGESTION_HOLD_MS);
    });

    it("does not take a long calm stretch for a raise", () => {
        const { feedAll, calmUntilRaise } = link();
        feedAll(Array(11).fill(40));
        feedAll([200, 200]);
        expect(calmUntilRaise(40)).toBe(CONGESTION_HOLD_MS);
    });

    it("keeps the cap without a round trip, and does not call it calm", () => {
        const { feedAll, calmUntilRaise } = link();
        feedAll([40, 200]);
        const none = [null, Number.NaN, 0, -1];
        expect(feedAll([...none, ...none, ...none, ...none])).toEqual(
            Array(16).fill(1),
        );
        expect(calmUntilRaise(40)).toBe(CONGESTION_HOLD_MS);
    });

    it("starts over on another network", () => {
        const { feed, feedAll } = link();
        feedAll([40, 200, 200]);
        // An unknown route is no change.
        expect(feed(200, null)).toBe(0);
        expect(feed(300, "b")).toBe(2);
        // 300 ms is normal here.
        expect(feed(310, "b")).toBe(2);
        expect(feed(460, "b")).toBe(1);
    });

    it("notices another network while there is no round trip", () => {
        const { feed, feedAll } = link();
        feedAll([40, 200, 200]);
        expect(feed(null, "b")).toBe(2);
        expect(feed(300, "b")).toBe(2);
    });

    it("forgets a round trip after two minutes", () => {
        const cap = new CongestionCap();
        cap.sample(40, "a", 0);
        expect(cap.sample(300, "a", CONGESTION_FLOOR_MS + 1000)).toBe(2);
    });

    it("takes a rise that lasts for the new normal", () => {
        const { feed, feedAll, calmUntilRaise } = link();
        feed(40);
        expect(feedAll(Array(40).fill(300)).at(-1)).toBe(0);
        expect(calmUntilRaise(300)).toBe(CONGESTION_HOLD_MS);
    });
});
