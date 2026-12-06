import { describe, expect, it } from "vitest";
import { SwipeVelocity } from "./swipeVelocity";

describe("SwipeVelocity", () => {
    it("measures a steady drag", () => {
        const v = new SwipeVelocity();
        v.reset(0, 0);
        for (let t = 8; t <= 80; t += 8) v.add(t, t * 1.2);
        expect(v.velocity(82)).toBeCloseTo(1.2, 5);
    });

    it("keeps a flick when the last move before lift-off is tiny", () => {
        const v = new SwipeVelocity();
        v.reset(0, 0);
        v.add(16, 20);
        v.add(32, 40);
        v.add(48, 60);
        v.add(50, 60.5); // decelerating final sample
        // The last-sample-only estimate here would be 0.25 px/ms (below the
        // 0.35 flick threshold); the windowed one stays well above it.
        expect(v.velocity(52)).toBeGreaterThan(1);
    });

    it("ignores a duplicate-timestamp sample", () => {
        const v = new SwipeVelocity();
        v.reset(0, 0);
        v.add(16, 16);
        v.add(16, 17);
        expect(v.velocity(16)).toBeCloseTo(17 / 16, 5);
    });

    it("drops to zero after a pause before release", () => {
        const v = new SwipeVelocity();
        v.reset(0, 0);
        v.add(16, 30);
        v.add(32, 60);
        expect(v.velocity(32 + 150)).toBe(0);
    });

    it("only counts recent movement", () => {
        const v = new SwipeVelocity();
        v.reset(0, 0);
        v.add(50, 100); // fast early
        for (let t = 60; t <= 300; t += 10) v.add(t, 100); // then held still
        expect(v.velocity(300)).toBe(0);
    });

    it("reports direction", () => {
        const v = new SwipeVelocity();
        v.reset(0, 200);
        v.add(16, 180);
        v.add(32, 160);
        expect(v.velocity(32)).toBeCloseTo(-1.25, 5);
    });

    it("is zero with a single sample", () => {
        const v = new SwipeVelocity();
        v.reset(0, 0);
        expect(v.velocity(5)).toBe(0);
    });
});
