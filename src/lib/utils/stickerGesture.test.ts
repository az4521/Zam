import { describe, expect, it } from "vitest";
import {
    createPinchTracker,
    normaliseAngleDelta,
    twoTouchMetrics,
} from "./stickerGesture";

describe("twoTouchMetrics", () => {
    it("measures distance and angle in degrees", () => {
        const m = twoTouchMetrics({ x: 0, y: 0 }, { x: 3, y: 4 });
        expect(m.distance).toBeCloseTo(5);
        expect(m.angleDeg).toBeCloseTo(Math.atan2(4, 3) * (180 / Math.PI));
    });

    it("reports a 90 degree angle for a vertical pair", () => {
        const m = twoTouchMetrics({ x: 0, y: 0 }, { x: 0, y: 10 });
        expect(m.angleDeg).toBeCloseTo(90);
    });
});

describe("normaliseAngleDelta", () => {
    it("wraps into (-180, 180]", () => {
        expect(normaliseAngleDelta(20)).toBeCloseTo(20);
        expect(normaliseAngleDelta(-340)).toBeCloseTo(20);
        expect(normaliseAngleDelta(340)).toBeCloseTo(-20);
        expect(normaliseAngleDelta(180)).toBeCloseTo(180);
        expect(normaliseAngleDelta(-180)).toBeCloseTo(180);
    });
});

describe("createPinchTracker", () => {
    const origin = { x: 0, y: 0 };

    it("returns null on the baseline update", () => {
        const t = createPinchTracker();
        expect(t.update(origin, { x: 100, y: 0 }, 1, 0)).toBeNull();
    });

    it("pinch out doubles the scale", () => {
        const t = createPinchTracker();
        t.update(origin, { x: 100, y: 0 }, 1, 0);
        const r = t.update(origin, { x: 200, y: 0 }, 1, 0);
        expect(r?.scale).toBeCloseTo(2);
        expect(r?.rotation).toBeCloseTo(0);
    });

    it("pinch in halves the scale", () => {
        const t = createPinchTracker();
        t.update(origin, { x: 100, y: 0 }, 1, 0);
        const r = t.update(origin, { x: 50, y: 0 }, 1, 0);
        expect(r?.scale).toBeCloseTo(0.5);
    });

    it("scales relative to the baseline scale", () => {
        const t = createPinchTracker();
        t.update(origin, { x: 100, y: 0 }, 2, 0);
        const r = t.update(origin, { x: 150, y: 0 }, 2, 0);
        expect(r?.scale).toBeCloseTo(3);
    });

    it("a 90 degree twist adds 90 to the rotation", () => {
        const t = createPinchTracker();
        t.update(origin, { x: 100, y: 0 }, 1, 10);
        const r = t.update(origin, { x: 0, y: 100 }, 1, 10);
        expect(r?.rotation).toBeCloseTo(100);
    });

    it("rotating through the 180 degree boundary adds +20, not -340", () => {
        const t = createPinchTracker();
        // Angle 170 degrees.
        const start = {
            x: 100 * Math.cos((170 * Math.PI) / 180),
            y: 100 * Math.sin((170 * Math.PI) / 180),
        };
        t.update(origin, start, 1, 0);
        // Angle -170 degrees (i.e. 190 degrees).
        const end = {
            x: 100 * Math.cos((-170 * Math.PI) / 180),
            y: 100 * Math.sin((-170 * Math.PI) / 180),
        };
        const r = t.update(origin, end, 1, 0);
        expect(r?.rotation).toBeCloseTo(20);
    });

    it("identical points fed twice do not double the rotation", () => {
        const t = createPinchTracker();
        t.update(origin, { x: 100, y: 0 }, 1, 0);
        const first = t.update(origin, { x: 0, y: 100 }, 1, 0);
        const second = t.update(origin, { x: 0, y: 100 }, 1, 0);
        expect(first?.rotation).toBeCloseTo(90);
        expect(second?.rotation).toBeCloseTo(90);
    });

    it("reset() restarts the baseline", () => {
        const t = createPinchTracker();
        t.update(origin, { x: 100, y: 0 }, 1, 0);
        t.update(origin, { x: 200, y: 0 }, 1, 0);
        t.reset();
        expect(t.update(origin, { x: 300, y: 0 }, 1, 0)).toBeNull();
        const r = t.update(origin, { x: 600, y: 0 }, 1, 0);
        expect(r?.scale).toBeCloseTo(2);
    });

    it("ignores a tiny baseline distance", () => {
        const t = createPinchTracker();
        expect(t.update(origin, { x: 0.5, y: 0 }, 1, 0)).toBeNull();
        // Still degenerate: stays ignored instead of exploding the scale.
        expect(t.update(origin, { x: 0.6, y: 0 }, 1, 0)).toBeNull();
        // A real spread re-baselines, then later updates scale from there.
        expect(t.update(origin, { x: 100, y: 0 }, 1, 0)).toBeNull();
        const r = t.update(origin, { x: 200, y: 0 }, 1, 0);
        expect(r?.scale).toBeCloseTo(2);
    });
});
