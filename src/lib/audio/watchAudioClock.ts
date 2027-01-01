/**
 * Feeds an AudioClockWatch from a live context, once a second while it runs.
 * A context that doesn't run (iOS in the background) is never "behind".
 */
import { AudioClockWatch } from "$lib/utils/audioClockWatch";

const SAMPLE_MS = 1000;

export interface AudioClockMonitor {
    /** Speed of the context's clock (1 = real time), null while unknown. */
    readonly ratio: number | null;
    /** Judge afresh, after what runs in the context changed. */
    reset(): void;
    stop(): void;
}

export function watchAudioClock(
    ctx: BaseAudioContext,
    onBehind?: () => void,
): AudioClockMonitor {
    const watch = new AudioClockWatch();
    const reset = () => watch.reset(performance.now());
    reset();
    const timer = setInterval(() => {
        if (ctx.state !== "running") reset();
        else if (watch.sample(ctx.currentTime, performance.now())) onBehind?.();
    }, SAMPLE_MS);
    return {
        get ratio() {
            return watch.ratio;
        },
        reset,
        stop: () => clearInterval(timer),
    };
}
