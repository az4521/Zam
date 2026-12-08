import { describe, it, expect } from "vitest";
import {
    RIM_MIN_ARC_DEGREES,
    rimArcDegrees,
    rimFraction,
    rimSweepDegrees,
} from "./mediaRim";

describe("rimFraction", () => {
    it("is null before the first report", () => {
        expect(rimFraction(null)).toBeNull();
        expect(rimFraction(undefined)).toBeNull();
    });

    it("is null when the total is unknown", () => {
        expect(rimFraction({ loaded: 500, total: null })).toBeNull();
    });

    it("is null for a zero, negative or non-finite total", () => {
        expect(rimFraction({ loaded: 0, total: 0 })).toBeNull();
        expect(rimFraction({ loaded: 1, total: -4 })).toBeNull();
        expect(rimFraction({ loaded: 1, total: Number.NaN })).toBeNull();
    });

    it("is the arrived share of a known total", () => {
        expect(rimFraction({ loaded: 0, total: 200 })).toBe(0);
        expect(rimFraction({ loaded: 50, total: 200 })).toBe(0.25);
        expect(rimFraction({ loaded: 200, total: 200 })).toBe(1);
    });

    it("clamps a count that runs past the total", () => {
        expect(rimFraction({ loaded: 300, total: 200 })).toBe(1);
    });

    it("treats a negative or non-finite count as nothing arrived", () => {
        expect(rimFraction({ loaded: -10, total: 200 })).toBe(0);
        expect(rimFraction({ loaded: Number.NaN, total: 200 })).toBe(0);
        expect(
            rimFraction({ loaded: Number.POSITIVE_INFINITY, total: 200 }),
        ).toBe(0);
    });
});

describe("rimSweepDegrees", () => {
    it("keeps null indeterminate", () => {
        expect(rimSweepDegrees(null)).toBeNull();
    });

    it("maps a fraction to degrees of the ring", () => {
        expect(rimSweepDegrees(0)).toBe(0);
        expect(rimSweepDegrees(0.5)).toBe(180);
        expect(rimSweepDegrees(1)).toBe(360);
    });

    it("clamps out-of-range fractions and rounds to hundredths", () => {
        expect(rimSweepDegrees(2)).toBe(360);
        expect(rimSweepDegrees(-1)).toBe(0);
        expect(rimSweepDegrees(1 / 3)).toBe(120);
        expect(rimSweepDegrees(0.1234)).toBe(44.42);
    });
});

describe("rimArcDegrees", () => {
    it("starts at RIM_MIN_ARC_DEGREES for null or non-finite input", () => {
        expect(rimArcDegrees(null)).toBe(RIM_MIN_ARC_DEGREES);
        expect(rimArcDegrees(Number.NaN)).toBe(RIM_MIN_ARC_DEGREES);
        expect(rimArcDegrees(Number.POSITIVE_INFINITY)).toBe(
            RIM_MIN_ARC_DEGREES,
        );
    });

    it("grows linearly from RIM_MIN_ARC_DEGREES to 360 across 0..1", () => {
        expect(rimArcDegrees(0)).toBe(RIM_MIN_ARC_DEGREES);
        expect(rimArcDegrees(0.5)).toBe(220);
        expect(rimArcDegrees(1)).toBe(360);
    });

    it("clamps out-of-range fractions and rounds to hundredths", () => {
        expect(rimArcDegrees(-1)).toBe(RIM_MIN_ARC_DEGREES);
        expect(rimArcDegrees(2)).toBe(360);
        expect(rimArcDegrees(1 / 3)).toBe(173.33);
    });
});
