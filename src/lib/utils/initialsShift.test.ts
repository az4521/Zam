import { describe, expect, it } from "vitest";
import {
    INITIALS_SHIFT_MAX_EM,
    initialsShiftFromMetrics,
    measureInitialsShift,
} from "./initialsShift";

// A fake canvas context: returns fixed metrics (in px at the 100px probe) and
// records the font it was asked for.
function fakeCtx(m: Record<string, number | undefined>) {
    const ctx = {
        font: "",
        measureText: (_text: string) => m,
    };
    return ctx;
}

describe("initialsShiftFromMetrics", () => {
    it("is zero when the ink is centred in the 1em box", () => {
        // A=0.8, D=0.2: baseline 0.8. Caps with a=0.7 and d=0 span 0.1..0.8,
        // centre 0.45. Here the ink should be at 0.5, so a=0.6, d=0 gives
        // baseline 0.8 - 0.3 = 0.5: shift 0.
        expect(
            initialsShiftFromMetrics({ A: 0.8, D: 0.2, a: 0.6, d: 0 }),
        ).toBeCloseTo(0, 10);
    });

    it("moves ink that sits high down", () => {
        // Ink centre 0.45 (computed above), so shift +0.05em.
        expect(
            initialsShiftFromMetrics({ A: 0.8, D: 0.2, a: 0.7, d: 0 }),
        ).toBeCloseTo(0.05, 10);
    });

    it("moves ink that sits low up", () => {
        // A=0.6, D=0.4: baseline (1-1)/2+0.6=0.6. a=0.5, d=0 -> centre 0.35,
        // shift +0.15. Flip: a=0.2, d=0.1 -> centre 0.6-0.05=0.55, shift -0.05.
        expect(
            initialsShiftFromMetrics({ A: 0.6, D: 0.4, a: 0.2, d: 0.1 }),
        ).toBeCloseTo(-0.05, 10);
    });

    it("returns 0 when any metric is missing or not finite", () => {
        expect(initialsShiftFromMetrics({ A: NaN, D: 0.2, a: 0.7, d: 0 })).toBe(
            0,
        );
        expect(
            initialsShiftFromMetrics({ A: 0.8, D: 0.2, a: Infinity, d: 0 }),
        ).toBe(0);
    });

    it("clamps to +/- 0.3em", () => {
        // Ink far above the box centre (a=2 puts its centre at -0.5em): the
        // raw shift is +1em, clamped to +0.3em.
        expect(initialsShiftFromMetrics({ A: 0, D: 0, a: 2, d: 0 })).toBe(
            INITIALS_SHIFT_MAX_EM,
        );
        // Ink far below the box centre (d=2 puts its centre at 1.5em): -1em
        // raw, clamped to -0.3em.
        expect(initialsShiftFromMetrics({ A: 0, D: 0, a: 0, d: 2 })).toBe(
            -INITIALS_SHIFT_MAX_EM,
        );
    });
});

describe("measureInitialsShift", () => {
    it("probes at 100px with the family and divides metrics by 100", () => {
        const ctx = fakeCtx({
            fontBoundingBoxAscent: 80,
            fontBoundingBoxDescent: 20,
            actualBoundingBoxAscent: 70,
            actualBoundingBoxDescent: 0,
        });
        const shift = measureInitialsShift('"Pixel", sans-serif', ctx);
        expect(ctx.font).toBe('100px "Pixel", sans-serif');
        expect(shift).toBeCloseTo(0.05, 10);
    });

    it("returns 0 for an engine that reports no font bounding box", () => {
        const ctx = fakeCtx({
            actualBoundingBoxAscent: 70,
            actualBoundingBoxDescent: 0,
        });
        expect(measureInitialsShift("serif", ctx)).toBe(0);
    });
});
