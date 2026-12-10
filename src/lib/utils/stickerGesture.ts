/**
 * Pure two-finger gesture math for scaling and rotating a dragged sticker
 * on touch devices. No DOM globals; the caller feeds it touch coordinates.
 *
 * The tracker is absolute-from-baseline: every update returns values computed
 * from the baseline recorded on the first update after reset(). Feeding the
 * same two points again therefore yields the same result (rotation accumulates
 * only the angle change since the previous update, which is zero for identical
 * points), so calling it twice for one touchmove event is harmless.
 */

export interface TouchPoint {
    x: number;
    y: number;
}

export interface TwoTouchMetrics {
    distance: number;
    angleDeg: number;
}

export interface PinchResult {
    scale: number;
    rotation: number;
}

export interface PinchTracker {
    update(
        a: TouchPoint,
        b: TouchPoint,
        currentScale: number,
        currentRotation: number,
    ): PinchResult | null;
    reset(): void;
}

/** Below this finger spacing (px) the scale ratio is meaningless. */
const MIN_BASELINE_DISTANCE = 1;

export function twoTouchMetrics(a: TouchPoint, b: TouchPoint): TwoTouchMetrics {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return {
        distance: Math.hypot(dx, dy),
        angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
}

/** Normalises an angle difference into (-180, 180]. */
export function normaliseAngleDelta(deg: number): number {
    let wrapped = ((deg % 360) + 360) % 360; // [0, 360)
    if (wrapped > 180) wrapped -= 360; // (-180, 180]
    return wrapped;
}

export function createPinchTracker(): PinchTracker {
    let baseline: {
        distance0: number;
        baseScale: number;
        baseRotation: number;
        lastAngle: number;
        total: number;
    } | null = null;

    const record = (
        m: TwoTouchMetrics,
        currentScale: number,
        currentRotation: number,
    ): void => {
        baseline = {
            distance0: m.distance,
            baseScale: currentScale,
            baseRotation: currentRotation,
            lastAngle: m.angleDeg,
            total: 0,
        };
    };

    return {
        update(a, b, currentScale, currentRotation) {
            const m = twoTouchMetrics(a, b);
            if (!baseline) {
                record(m, currentScale, currentRotation);
                return null;
            }
            if (baseline.distance0 < MIN_BASELINE_DISTANCE) {
                // Degenerate baseline (fingers started on top of each other).
                // Ignore this update and start again from here.
                record(m, currentScale, currentRotation);
                return null;
            }
            baseline.total += normaliseAngleDelta(
                m.angleDeg - baseline.lastAngle,
            );
            baseline.lastAngle = m.angleDeg;
            return {
                scale: (baseline.baseScale * m.distance) / baseline.distance0,
                rotation: baseline.baseRotation + baseline.total,
            };
        },
        reset() {
            baseline = null;
        },
    };
}
