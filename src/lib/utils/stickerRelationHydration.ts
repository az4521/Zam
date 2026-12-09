/**
 * Bounded, deduplicated, concurrency-limited scheduler and eligibility predicate
 * for hydrating `moe.crafty.matrix.sticker_attachment` relations on messages
 * that live outside a contiguous live timeline (e.g., context windows,
 * threads, or rooms that experienced a timeline gap/reset).
 */

export interface StickerHydrationEligibility {
    eventId: string;
    isCachedOnly: boolean;
    inLiveChain: boolean;
    timelineCount: number;
    roomHadGap: boolean;
}

/**
 * Whether a message needs an explicit `/relations` query to recover placed
 * stickers. Contiguous live timelines with no gaps already contain every
 * synced/paginated relation event in memory and need zero extra requests.
 */
export function shouldHydrateStickerRelations(
    opts: StickerHydrationEligibility,
): boolean {
    if (!opts.eventId.startsWith("$") || opts.isCachedOnly) {
        return false;
    }
    return !opts.inLiveChain || opts.timelineCount > 1 || opts.roomHadGap;
}

export type StickerHydrationResult = "done" | "retry";

export interface StickerRelationHydrator {
    schedule: (
        key: string,
        run: () => Promise<StickerHydrationResult>,
    ) => () => void;
    clear: () => void;
    isHydrated: (key: string) => boolean;
}

interface QueuedJob {
    key: string;
    run: () => Promise<StickerHydrationResult>;
    waiters: number;
}

export function createStickerRelationHydrator(opts?: {
    maxEntries?: number;
    maxConcurrent?: number;
}): StickerRelationHydrator {
    const maxEntries = Math.max(1, opts?.maxEntries ?? 2000);
    const maxConcurrent = Math.max(1, opts?.maxConcurrent ?? 3);

    const hydrated = new Set<string>();
    const inFlight = new Map<string, number>();
    const queued = new Map<string, QueuedJob>();
    const queueOrder: string[] = [];
    let generation = 0;

    function rememberHydrated(key: string): void {
        hydrated.delete(key);
        hydrated.add(key);
        while (hydrated.size > maxEntries) {
            const oldest = hydrated.keys().next().value;
            if (oldest === undefined) break;
            hydrated.delete(oldest);
        }
    }

    function touchHydrated(key: string): boolean {
        if (!hydrated.has(key)) return false;
        hydrated.delete(key);
        hydrated.add(key);
        return true;
    }

    function drain(): void {
        while (inFlight.size < maxConcurrent && queueOrder.length > 0) {
            const nextKey = queueOrder.shift()!;
            const job = queued.get(nextKey);
            if (!job) continue;
            queued.delete(nextKey);

            const jobGen = generation;
            inFlight.set(job.key, jobGen);

            let runPromise: Promise<StickerHydrationResult>;
            try {
                runPromise = Promise.resolve(job.run());
            } catch (err) {
                runPromise = Promise.reject(err);
            }

            runPromise
                .then(
                    (outcome) => {
                        if (inFlight.get(job.key) === jobGen) {
                            inFlight.delete(job.key);
                        }
                        if (jobGen === generation && outcome === "done") {
                            rememberHydrated(job.key);
                        }
                    },
                    () => {
                        if (inFlight.get(job.key) === jobGen) {
                            inFlight.delete(job.key);
                        }
                    },
                )
                .finally(() => {
                    drain();
                });
        }
    }

    return {
        schedule(key, run) {
            if (touchHydrated(key) || inFlight.has(key)) {
                return () => {};
            }

            const existing = queued.get(key);
            if (existing) {
                existing.waiters += 1;
                let cancelled = false;
                return () => {
                    if (cancelled) return;
                    cancelled = true;
                    existing.waiters -= 1;
                    if (existing.waiters <= 0 && queued.get(key) === existing) {
                        queued.delete(key);
                        const idx = queueOrder.indexOf(key);
                        if (idx !== -1) queueOrder.splice(idx, 1);
                    }
                };
            }

            const job: QueuedJob = { key, run, waiters: 1 };
            queued.set(key, job);
            queueOrder.push(key);
            drain();

            let cancelled = false;
            return () => {
                if (cancelled) return;
                cancelled = true;
                job.waiters -= 1;
                if (job.waiters <= 0 && queued.get(key) === job) {
                    queued.delete(key);
                    const idx = queueOrder.indexOf(key);
                    if (idx !== -1) queueOrder.splice(idx, 1);
                }
            };
        },
        clear() {
            generation += 1;
            hydrated.clear();
            inFlight.clear();
            queued.clear();
            queueOrder.length = 0;
        },
        isHydrated(key) {
            return hydrated.has(key);
        },
    };
}
