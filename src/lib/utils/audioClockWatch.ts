/**
 * Notices an audio thread that can't keep up. When a worklet takes longer than
 * the audio it makes, `AudioContext.currentTime` falls behind real time by the
 * same share that goes missing from what is sent or played, and nothing else
 * says so. Fed once a second with both clocks.
 */

/** Below this share of real time the audio has gaps (idle seconds read 0.985
 *  to 1.015). */
export const CLOCK_BEHIND_RATIO = 0.97;
/** This many slow samples in a row, so that one stall doesn't count. */
export const CLOCK_BEHIND_SAMPLES = 6;
/** Below this the clock stands still: a device switch or an interruption. */
export const CLOCK_STOPPED_RATIO = 0.05;
/** A longer wait between samples says nothing: the page was asleep. */
export const CLOCK_GAP_MS = 3_000;
/** Not judged after a reset: a new model compiles on the audio thread. */
export const CLOCK_SETTLE_MS = 5_000;

/** How many samples `ratio` covers. */
const RATIO_SAMPLES = 5;

interface Reading {
    clockS: number;
    nowMs: number;
}

export class AudioClockWatch {
    /** The latest readings of an unbroken row, oldest first. */
    private readings: Reading[] = [];
    private slow = 0;
    private fired = false;
    private settledAtMs = -Infinity;

    /** Take a reading. True once, when the clock has been behind for
     *  CLOCK_BEHIND_SAMPLES in a row; then not again until a reset. */
    sample(clockS: number, nowMs: number): boolean {
        const last = this.readings.at(-1);
        const ratio = last
            ? ((clockS - last.clockS) * 1000) / (nowMs - last.nowMs)
            : 1;
        const broken =
            !Number.isFinite(ratio) ||
            ratio < CLOCK_STOPPED_RATIO ||
            (!!last && nowMs - last.nowMs > CLOCK_GAP_MS);
        if (broken) this.readings = [];
        if (Number.isFinite(clockS)) this.readings.push({ clockS, nowMs });
        if (this.readings.length > RATIO_SAMPLES + 1) this.readings.shift();
        if (broken || !last || ratio >= CLOCK_BEHIND_RATIO) {
            this.slow = 0;
            return false;
        }
        // The whole second has to lie after the settling time.
        if (last.nowMs < this.settledAtMs) return false;
        this.slow++;
        if (this.fired || this.slow < CLOCK_BEHIND_SAMPLES) return false;
        this.fired = true;
        return true;
    }

    /** Start over: another model runs now, or the context was suspended. */
    reset(nowMs: number): void {
        this.readings = [];
        this.slow = 0;
        this.fired = false;
        this.settledAtMs = nowMs + CLOCK_SETTLE_MS;
    }

    /** Speed of the audio clock over the last samples (1 = real time). */
    get ratio(): number | null {
        const first = this.readings[0];
        const last = this.readings.at(-1);
        if (!first || !last || first === last) return null;
        return (
            ((last.clockS - first.clockS) * 1000) / (last.nowMs - first.nowMs)
        );
    }
}
