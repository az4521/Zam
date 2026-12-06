// Release-velocity estimate for touch drags (drawers, bottom sheets).
//
// Measuring speed from only the last touchmove is fragile: the final move
// before lift-off is often tiny (the finger decelerates as it leaves the
// glass) and how moves are batched differs between engines (Android System
// WebView in the APK vs a Chromium browser tab). One small last sample turned a
// short flick into "no flick", so short swipes worked in the browser and not
// in the app. Like Android's own VelocityTracker, this averages over a short
// recent window instead, using the events' own timestamps.

/** How far back (ms) samples count towards the release velocity. */
export const VELOCITY_WINDOW_MS = 100;

interface Sample {
    t: number;
    pos: number;
}

export class SwipeVelocity {
    private samples: Sample[] = [];

    constructor(private readonly windowMs = VELOCITY_WINDOW_MS) {}

    /** Start a new gesture at `pos` (px) at event time `t` (ms). */
    reset(t: number, pos: number): void {
        this.samples = [{ t, pos }];
    }

    /** Record a move. Out-of-order timestamps are ignored. */
    add(t: number, pos: number): void {
        const last = this.samples[this.samples.length - 1];
        if (last && t < last.t) return;
        if (last && t === last.t) {
            last.pos = pos; // same instant: keep the newest position
        } else {
            this.samples.push({ t, pos });
        }
        // Keep one sample older than the window so the span can cover it.
        const cutoff = t - this.windowMs;
        while (this.samples.length > 2 && this.samples[1].t <= cutoff) {
            this.samples.shift();
        }
    }

    /**
     * Velocity in px/ms at release time `t`. A pause longer than the window
     * before release yields 0 (a held finger is not a flick).
     */
    velocity(t: number): number {
        const n = this.samples.length;
        if (n < 2) return 0;
        const last = this.samples[n - 1];
        if (t - last.t > this.windowMs) return 0;
        const cutoff = last.t - this.windowMs;
        let first = this.samples[0];
        for (const s of this.samples) {
            if (s.t >= cutoff) {
                first = s;
                break;
            }
        }
        // Too short a span to be meaningful: widen to the oldest kept sample.
        if (last.t - first.t < 8) first = this.samples[0];
        const dt = last.t - first.t;
        if (dt <= 0) return 0;
        return (last.pos - first.pos) / dt;
    }
}
