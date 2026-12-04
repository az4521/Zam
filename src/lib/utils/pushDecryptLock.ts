/**
 * Web Lock helpers for the headless push decryptor.
 *
 * Concurrent pushes (or a push arriving right as a backgrounding page
 * releases the store) must wait briefly on the lock instead of failing
 * immediately with `ifAvailable: true`, while still bounding the wait when a
 * running page actually holds the lock in `shared` mode.
 */

/**
 * Whether `name` is currently held in `shared` mode by some context.
 * Returns `null` when `navigator.locks.query()` is unavailable or throws.
 */
export async function hasSharedLock(
    locks: LockManager | undefined,
    name: string,
): Promise<boolean | null> {
    if (!locks || typeof locks.query !== "function") return null;
    try {
        const snapshot = await locks.query();
        const held = snapshot.held ?? [];
        return held.some(
            (entry) => entry.name === name && entry.mode === "shared",
        );
    } catch {
        return null;
    }
}

export interface AcquireExclusiveLockOptions {
    /** Wait ceiling when a running page is known to hold the lock shared. */
    sharedWaitMs: number;
    /** Wait ceiling when no shared holder is known (e.g. another push holds it). */
    exclusiveWaitMs: number;
    /** Called if the lock wait aborts before the lock is granted. */
    onBusy?: (reason: string) => void;
}

/**
 * Acquire `name` in `exclusive` mode up to a bounded wait, run `fn`, and
 * return its result. Returns `null` when `locks` is missing or the wait times
 * out before the lock is granted.
 */
export async function acquireExclusiveLock<T>(
    locks: LockManager | undefined,
    name: string,
    opts: AcquireExclusiveLockOptions,
    fn: () => Promise<T>,
): Promise<T | null> {
    if (!locks || typeof locks.request !== "function") return null;

    const shared = await hasSharedLock(locks, name);
    const waitMs = shared === true ? opts.sharedWaitMs : opts.exclusiveWaitMs;
    const abort = new AbortController();
    let timedOut = false;
    let granted = false;

    const timer = setTimeout(() => {
        timedOut = true;
        abort.abort();
    }, waitMs);

    try {
        return await locks.request(
            name,
            { mode: "exclusive", signal: abort.signal },
            async () => {
                granted = true;
                clearTimeout(timer);
                return await fn();
            },
        );
    } catch (err) {
        clearTimeout(timer);
        if (
            !granted &&
            (timedOut || (err as { name?: string })?.name === "AbortError")
        ) {
            opts.onBusy?.(
                shared === true
                    ? "store in use by a running page"
                    : "lock wait timed out",
            );
            return null;
        }
        throw err;
    } finally {
        clearTimeout(timer);
    }
}
