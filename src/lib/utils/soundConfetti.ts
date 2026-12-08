// Pure helpers for additive soundboard confetti bursts and per-user sound play
// indicators. Kept free of Svelte runes and Matrix/LiveKit state so burst
// stacking, eviction, deterministic piece geometry, and timer lifecycles can be
// unit-tested directly.

export interface SoundPlayMark {
    emoji: string | null;
    seq: number;
}

export interface ConfettiPiece {
    x: number;
    drift: number;
    rise: number;
    spin: number;
    delay: number;
    scale: number;
}

/** Duration of `.sound-confetti-piece` CSS animation in SoundConfetti.svelte. */
export const CONFETTI_ANIMATION_MS = 1400;
/** Maximum per-piece stagger delay in milliseconds. */
export const CONFETTI_MAX_DELAY_MS = 250;
/** Total lifetime of a confetti burst before its DOM nodes are unmounted. */
export const CONFETTI_BURST_MS =
    CONFETTI_ANIMATION_MS + CONFETTI_MAX_DELAY_MS + 50;
/** Safety cap on concurrent in-flight bursts per user. */
export const MAX_CONFETTI_BURSTS_PER_USER = 16;

export function addConfettiBurst(
    map: Record<string, SoundPlayMark[]>,
    userId: string,
    burst: SoundPlayMark,
    maxPerUser = MAX_CONFETTI_BURSTS_PER_USER,
): { next: Record<string, SoundPlayMark[]>; evicted: number[] } {
    const cap = Math.max(1, maxPerUser);
    const existing = map[userId] ?? [];
    const combined = [...existing, burst];
    const overflow = Math.max(0, combined.length - cap);
    const evicted =
        overflow > 0 ? combined.slice(0, overflow).map((b) => b.seq) : [];
    const kept = overflow > 0 ? combined.slice(overflow) : combined;
    return {
        next: {
            ...map,
            [userId]: kept,
        },
        evicted,
    };
}

export function removeConfettiBurst(
    map: Record<string, SoundPlayMark[]>,
    userId: string,
    seq: number,
): Record<string, SoundPlayMark[]> {
    const existing = map[userId];
    if (!existing) return map;
    const idx = existing.findIndex((b) => b.seq === seq);
    if (idx === -1) return map;
    const remaining = [...existing.slice(0, idx), ...existing.slice(idx + 1)];
    if (remaining.length === 0) {
        const { [userId]: _gone, ...rest } = map;
        return rest;
    }
    return {
        ...map,
        [userId]: remaining,
    };
}

/** Deterministic Mulberry32 PRNG seeded per burst so sibling bursts adding or
 *  expiring never reshuffles in-flight pieces. */
function createSeededRandom(seed: number): () => number {
    let state = (Math.imul(seed | 0, 0x9e3779b9) + 0x6d2b79f5) >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Spread, drift, rise, spin, delay, and scale for each piece in a burst. */
export function confettiPieces(
    seed: number,
    count: number,
    range: number,
): ConfettiPiece[] {
    if (count <= 0) return [];
    const rand = createSeededRandom(seed);
    return Array.from({ length: count }, (_, i) => ({
        x:
            ((i + 0.5) / count - 0.5) * range * 1.2 +
            (rand() - 0.5) * range * 0.2,
        drift: (rand() - 0.5) * range * 0.5,
        rise: range * (0.9 + rand() * 0.5),
        spin: (rand() - 0.5) * 80,
        delay: rand() * CONFETTI_MAX_DELAY_MS,
        scale: 0.8 + rand() * 0.5,
    }));
}

export interface SoundPlayTrackerState {
    soundPlays: Record<string, SoundPlayMark>;
    soundConfetti: Record<string, SoundPlayMark[]>;
}

export interface SoundPlayTrackerOptions {
    burstMs?: number;
    maxPerUser?: number;
    now?: () => number;
}

export interface SoundPlayTracker {
    mark(userId: string, emoji: string | null, indicatorMs: number): void;
    clear(): void;
}

/** Coordinates per-user speaking indicators (`soundPlays`) and additive confetti
 *  bursts (`soundConfetti`) so new sounds stack bursts without cutting off
 *  earlier bursts or shortening a longer active speaking indicator. */
export function createSoundPlayTracker(
    onChange: (state: SoundPlayTrackerState) => void,
    options: SoundPlayTrackerOptions = {},
): SoundPlayTracker {
    const burstMs = options.burstMs ?? CONFETTI_BURST_MS;
    const maxPerUser = options.maxPerUser ?? MAX_CONFETTI_BURSTS_PER_USER;
    const now = options.now ?? (() => Date.now());

    let seq = 0;
    let soundPlays: Record<string, SoundPlayMark> = {};
    let soundConfetti: Record<string, SoundPlayMark[]> = {};

    const playTimers = new Map<string, ReturnType<typeof setTimeout>>();
    const playEndsAt = new Map<string, number>();
    const burstTimers = new Map<number, ReturnType<typeof setTimeout>>();

    function emit() {
        onChange({ soundPlays, soundConfetti });
    }

    return {
        mark(userId, emoji, indicatorMs) {
            const burst: SoundPlayMark = { emoji, seq: ++seq };

            soundPlays = {
                ...soundPlays,
                [userId]: burst,
            };

            const endsAt = now() + indicatorMs;
            const prevEndsAt = playEndsAt.get(userId);
            if (
                !playTimers.has(userId) ||
                prevEndsAt === undefined ||
                endsAt >= prevEndsAt
            ) {
                const prevTimer = playTimers.get(userId);
                if (prevTimer) clearTimeout(prevTimer);
                playEndsAt.set(userId, endsAt);
                playTimers.set(
                    userId,
                    setTimeout(() => {
                        playTimers.delete(userId);
                        playEndsAt.delete(userId);
                        const { [userId]: _gone, ...rest } = soundPlays;
                        soundPlays = rest;
                        emit();
                    }, indicatorMs),
                );
            }

            const { next, evicted } = addConfettiBurst(
                soundConfetti,
                userId,
                burst,
                maxPerUser,
            );
            for (const evictedSeq of evicted) {
                const timer = burstTimers.get(evictedSeq);
                if (timer) {
                    clearTimeout(timer);
                    burstTimers.delete(evictedSeq);
                }
            }
            soundConfetti = next;

            burstTimers.set(
                burst.seq,
                setTimeout(() => {
                    burstTimers.delete(burst.seq);
                    soundConfetti = removeConfettiBurst(
                        soundConfetti,
                        userId,
                        burst.seq,
                    );
                    emit();
                }, burstMs),
            );

            emit();
        },
        clear() {
            for (const timer of playTimers.values()) clearTimeout(timer);
            playTimers.clear();
            playEndsAt.clear();
            for (const timer of burstTimers.values()) clearTimeout(timer);
            burstTimers.clear();
            soundPlays = {};
            soundConfetti = {};
            emit();
        },
    };
}
