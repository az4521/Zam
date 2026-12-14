import { describe, expect, it } from "vitest";
import {
    occlusionProbePoints,
    sameSurfaceRect,
    surfaceRectOf,
    widgetSurfaceFrameName,
} from "./widgetSurfaceKeys";

describe("widgetSurfaceFrameName", () => {
    it("matches the name electron/widgetSurfaces.cjs accepts", () => {
        expect(widgetSurfaceFrameName(7)).toMatch(/^zam-widget-surface-\d+$/);
    });
});

describe("surfaceRectOf", () => {
    it("rounds edges, not sizes, so neighbours stay flush", () => {
        expect(
            surfaceRectOf({ left: 10.4, top: 20.6, width: 99.4, height: 50 }),
        ).toEqual({ x: 10, y: 21, width: 100, height: 50 });
    });

    it("is null for an empty slot", () => {
        expect(
            surfaceRectOf({ left: 5, top: 5, width: 0, height: 40 }),
        ).toBeNull();
        expect(
            surfaceRectOf({ left: 5, top: 5, width: 40, height: 0.2 }),
        ).toBeNull();
    });
});

describe("sameSurfaceRect", () => {
    const a = { x: 1, y: 2, width: 3, height: 4 };
    it("compares by value", () => {
        expect(sameSurfaceRect(a, { ...a })).toBe(true);
        expect(sameSurfaceRect(a, { ...a, width: 5 })).toBe(false);
    });
    it("treats null as hidden", () => {
        expect(sameSurfaceRect(null, null)).toBe(true);
        expect(sameSurfaceRect(a, null)).toBe(false);
        expect(sameSurfaceRect(null, a)).toBe(false);
    });
});

describe("occlusionProbePoints", () => {
    it("covers the slot edge to edge, inset from its border", () => {
        const pts = occlusionProbePoints(
            { x: 100, y: 50, width: 205, height: 105 },
            3,
            2,
        );
        expect(pts).toHaveLength(9);
        const xs = [...new Set(pts.map((p) => p.x))].sort((a, b) => a - b);
        const ys = [...new Set(pts.map((p) => p.y))].sort((a, b) => a - b);
        expect(xs).toEqual([102, 202, 302]);
        expect(ys).toEqual([52, 102, 152]);
    });

    it("skips what reaches only a few pixels in from the edge", () => {
        const pts = occlusionProbePoints({
            x: 0,
            y: 0,
            width: 400,
            height: 300,
        });
        for (const p of pts) {
            expect(p.x).toBeGreaterThanOrEqual(8);
            expect(p.y).toBeGreaterThanOrEqual(8);
            expect(p.x).toBeLessThanOrEqual(392);
            expect(p.y).toBeLessThanOrEqual(292);
        }
    });

    it("keeps every point inside the slot", () => {
        const r = { x: 0, y: 0, width: 3, height: 3 };
        for (const p of occlusionProbePoints(r)) {
            expect(p.x).toBeGreaterThanOrEqual(0);
            expect(p.x).toBeLessThan(3);
            expect(p.y).toBeGreaterThanOrEqual(0);
            expect(p.y).toBeLessThan(3);
        }
    });
});
