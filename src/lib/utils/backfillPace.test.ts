import { describe, expect, it } from "vitest";
import { createBackfillPace } from "./backfillPace";

const ROW = 72;
const open = { metered: false, rowsLoaded: 50 };
const metered = { metered: true, rowsLoaded: 50 };
const chromium = () => createBackfillPace({ spacer: false });

/** A pace that has measured pages of two seconds. */
function slowPages() {
    const pace = chromium();
    pace.pageTook(4550); // 300 * 0.6 + 4550 * 0.4
    return pace;
}

describe("createBackfillPace", () => {
    it("asks for the fixed minimum while nothing scrolls", () => {
        expect(chromium().target(1000, open)).toEqual({ buffer: 30, page: 15 });
        expect(createBackfillPace({ spacer: true }).target(1000, open)).toEqual(
            { buffer: 90, page: 40 },
        );
    });

    it("loads further ahead on a fast scroll up, and less as it fades", () => {
        const pace = chromium();
        pace.scrolled(720, ROW, 1000);
        expect(pace.target(1000, open)).toEqual({ buffer: 90, page: 60 });
        expect(pace.target(2000, open)).toEqual({ buffer: 34, page: 23 });
    });

    it("keeps the speed through jitter and drops it on a scroll down", () => {
        const pace = chromium();
        pace.scrolled(720, ROW, 1000);
        pace.scrolled(-2, ROW, 1016);
        expect(pace.target(1000, open)).toEqual({ buffer: 90, page: 60 });
        pace.scrolled(-10, ROW, 1032);
        expect(pace.target(1032, open)).toEqual({ buffer: 30, page: 15 });
    });

    it("learns how long a page takes, but not from pages in memory", () => {
        const pace = chromium();
        pace.pageTook(1300);
        expect(pace.target(1000, open)).toEqual({ buffer: 70, page: 35 });
        pace.pageTook(2);
        expect(pace.target(1000, open)).toEqual({ buffer: 70, page: 35 });
    });

    it("stays within its limits", () => {
        const pace = chromium();
        pace.pageTook(1300);
        pace.pageTook(1300);
        pace.scrolled(1e6, ROW, 9000);
        expect(pace.target(9000, open)).toEqual({ buffer: 300, page: 100 });
        expect(pace.target(9000, metered)).toEqual({ buffer: 150, page: 100 });
    });

    it("keeps nothing extra at rest on a metered connection", () => {
        const pace = slowPages();
        expect(pace.target(1000, open)).toEqual({ buffer: 150, page: 100 });
        expect(pace.target(1000, metered)).toEqual({ buffer: 30, page: 15 });
    });

    it("asks for a small page while a room opens", () => {
        const pace = chromium();
        pace.scrolled(720, ROW, 1000);
        expect(pace.target(1000, { metered: false, rowsLoaded: 3 }).page).toBe(
            15,
        );
    });

    it("goes no further ahead than the list can hold", () => {
        const pace = slowPages();
        expect(pace.target(1000, { ...open, maxBuffer: 80 }).buffer).toBe(80);
        expect(pace.target(1000, { ...open, maxBuffer: 5 }).buffer).toBe(30);
    });

    it("forgets the speed on stop, not the page time", () => {
        const pace = chromium();
        pace.pageTook(1300);
        pace.scrolled(720, ROW, 1000);
        pace.stop();
        expect(pace.target(1000, open)).toEqual({ buffer: 70, page: 35 });
    });
});

describe("scrolling back through history, simulated", () => {
    type Target = { buffer: number; page: number };

    /** 60 frames a second: a page lands, the rows move, the next is asked. */
    function simulate(
        pageMs: number,
        seconds: number,
        pxPerS: (s: number) => number,
        fixed?: Target,
    ) {
        const pace = chromium();
        const frame = 1000 / 60;
        let above = 30;
        let stuckMs = 0;
        let pending: { rows: number; at: number } | null = null;
        for (let i = 0; i < seconds * 60; i++) {
            const now = 1000 + i * frame;
            if (pending && now >= pending.at) {
                above += pending.rows;
                pending = null;
                pace.pageTook(pageMs);
            }
            const wanted = (pxPerS((i * frame) / 1000) * frame) / 1000 / ROW;
            const moved = Math.min(above, wanted);
            if (moved < wanted) stuckMs += frame;
            above -= moved;
            pace.scrolled(moved * ROW, ROW, now);
            const { buffer, page } = fixed ?? pace.target(now, open);
            if (!pending && above < buffer)
                pending = { rows: Math.min(100, page), at: now + pageMs };
        }
        return { stuckMs, unseen: above };
    }

    const flings = (s: number) => 15_000 * Math.exp(-(s % 0.9) / 0.5);

    it("rarely runs out of rows where a fixed buffer does", () => {
        const today = { buffer: 30, page: 15 };
        expect(simulate(400, 5.4, flings, today).stuckMs).toBeGreaterThan(2500);
        expect(simulate(400, 5.4, flings).stuckMs).toBeLessThan(600);
    });

    it("loads hardly anything unread while reading slowly", () => {
        const { stuckMs, unseen } = simulate(150, 20, () => 150);
        expect(stuckMs).toBe(0);
        expect(unseen).toBeLessThanOrEqual(40);
    });
});
