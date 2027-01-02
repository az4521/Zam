/**
 * Says when background room loading has to wait: while the open room or a jump
 * loads something, and after the server answered "too many requests". Nothing
 * renders from it, so it is plain state that an effect can touch.
 */

/** A hold ends by itself after this, so a hung request can't stop prefetching for good. */
const MAX_HOLD_MS = 15_000;
/** The pause when the server names none, and its bounds when it does. */
const DEFAULT_PAUSE_MS = 30_000;
const MIN_PAUSE_MS = 5_000;
const MAX_PAUSE_MS = 300_000;

export interface PrefetchGate {
    /** The open room loads something. Returns the release, which works once. */
    hold(now: number): (now?: number) => void;
    held(now: number): boolean;
    /** The server turned a request away. A shorter pause never cuts a longer one. */
    rateLimited(retryAfterMs: number | undefined, now: number): void;
    /** 0 when open, else the time until it opens without a release. */
    waitMs(now: number): number;
    /** What is left of the server's pause alone. */
    limitedMs(now: number): number;
    /** Called when the last hold is released. Returns the unsubscribe. */
    onOpen(cb: () => void): () => void;
    /** Drops all holds and the pause. Listeners stay. */
    reset(): void;
}

export function createPrefetchGate(): PrefetchGate {
    const holds = new Set<{ until: number }>();
    const listeners = new Set<() => void>();
    let pausedUntil = 0;

    const heldMs = (now: number) => {
        let left = 0;
        for (const hold of holds) {
            if (hold.until <= now) holds.delete(hold);
            else left = Math.max(left, hold.until - now);
        }
        return left;
    };
    const limitedMs = (now: number) => Math.max(0, pausedUntil - now);

    return {
        hold(now) {
            const hold = { until: now + MAX_HOLD_MS };
            holds.add(hold);
            return (releasedAt = Date.now()) => {
                if (!holds.delete(hold) || heldMs(releasedAt) > 0) return;
                for (const cb of listeners) cb();
            };
        },
        held: (now) => heldMs(now) > 0,
        rateLimited(retryAfterMs = DEFAULT_PAUSE_MS, now) {
            const pause = Math.min(
                MAX_PAUSE_MS,
                Math.max(MIN_PAUSE_MS, retryAfterMs),
            );
            pausedUntil = Math.max(pausedUntil, now + pause);
        },
        waitMs: (now) => Math.max(heldMs(now), limitedMs(now)),
        limitedMs,
        onOpen(cb) {
            listeners.add(cb);
            return () => listeners.delete(cb);
        },
        reset() {
            holds.clear();
            pausedUntil = 0;
        },
    };
}

/** The gate of this app: the open room holds it, the room prefetch asks it. */
export const prefetchGate = createPrefetchGate();

/** Keeps the room prefetch waiting until `work`, which has just started, is done. */
export async function holdPrefetchWhile<T>(work: Promise<T>): Promise<T> {
    const release = prefetchGate.hold(Date.now());
    try {
        return await work;
    } finally {
        release();
    }
}
