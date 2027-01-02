import { describe, expect, it } from "vitest";
import {
    AudioClockWatch,
    CLOCK_BEHIND_SAMPLES,
    CLOCK_SETTLE_MS,
} from "./audioClockWatch";

/** Feeds one sample a second, each at the given speed, and returns the
 *  (1-based) samples that reported "behind". */
function run(watch: AudioClockWatch, speeds: number[], start = { s: 0, n: 0 }) {
    const fired: number[] = [];
    watch.sample(start.s, start.n);
    speeds.forEach((speed, i) => {
        start.s += speed;
        start.n += 1000;
        if (watch.sample(start.s, start.n)) fired.push(i + 1);
    });
    return fired;
}
const settled = () => {
    const w = new AudioClockWatch();
    w.reset(-CLOCK_SETTLE_MS);
    return w;
};
const times = (n: number, v: number) => Array<number>(n).fill(v);

describe("AudioClockWatch", () => {
    it("never fires for a clock that keeps up", () => {
        expect(run(settled(), times(20, 1))).toEqual([]);
    });
    it("never fires for ordinary jitter", () => {
        const noise = [0.985, 1.015, 0.99, 1.01, 0.985, 0.985, 0.985, 0.985];
        expect(run(settled(), [...noise, ...noise, ...noise])).toEqual([]);
    });
    it("fires once, at the sixth slow sample in a row", () => {
        const w = new AudioClockWatch();
        w.reset(0);
        expect(run(w, [...times(6, 1), ...times(20, 0.9)])).toEqual([
            6 + CLOCK_BEHIND_SAMPLES,
        ]);
    });
    it("starts over after one good sample", () => {
        expect(run(settled(), [...times(5, 0.9), 1, ...times(5, 0.9)])).toEqual(
            [],
        );
    });
    it("takes a stopped clock for a pause, not for a slow one", () => {
        expect(run(settled(), [...times(4, 1), 0, 0, ...times(10, 1)])).toEqual(
            [],
        );
        expect(run(settled(), [...times(5, 0.9), 0, ...times(5, 0.9)])).toEqual(
            [],
        );
        expect(run(settled(), times(20, 0))).toEqual([]);
    });
    it("ignores the first seconds after a reset", () => {
        const w = new AudioClockWatch();
        w.reset(0);
        expect(run(w, [...times(5, 0.5), ...times(10, 1)])).toEqual([]);
    });
    it("counts only samples that lie fully after those seconds", () => {
        const w = new AudioClockWatch();
        w.reset(0);
        expect(run(w, times(20, 0.5))).toEqual([5 + CLOCK_BEHIND_SAMPLES]);
    });
    it("starts over after a gap, a step back or a bad value", () => {
        for (const [clock, now] of [
            [4.5 + 3.6, 9000], // 4 s without a sample
            [1, 6000], // the clock went back
            [NaN, 6000],
        ]) {
            const w = settled();
            const at = { s: 0, n: 0 };
            expect(run(w, times(5, 0.9), at)).toEqual([]);
            expect(w.sample(clock, now)).toBe(false);
            expect(
                run(w, times(5, 0.9), {
                    s: Number.isNaN(clock) ? 5.4 : clock,
                    n: now + 1000,
                }),
            ).toEqual([]);
        }
    });
    it("fires again after a reset", () => {
        const w = settled();
        expect(run(w, times(10, 0.9))).toHaveLength(1);
        w.reset(10_000);
        expect(run(w, times(20, 0.9), { s: 9, n: 10_000 })).toHaveLength(1);
    });
    it("reports the speed over the last samples", () => {
        const w = settled();
        expect(w.ratio).toBeNull();
        w.sample(0, 0);
        expect(w.ratio).toBeNull();
        run(w, [...times(10, 1), ...times(5, 0.9)]);
        expect(w.ratio).toBeGreaterThan(0.89);
        expect(w.ratio).toBeLessThan(0.91);
        w.reset(20_000);
        expect(w.ratio).toBeNull();
    });
});
