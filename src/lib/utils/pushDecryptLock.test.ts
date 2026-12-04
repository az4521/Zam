import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { acquireExclusiveLock, hasSharedLock } from "./pushDecryptLock";

describe("hasSharedLock", () => {
    it("returns null when locks or query is unavailable", async () => {
        expect(await hasSharedLock(undefined, "lock")).toBeNull();
        expect(await hasSharedLock({} as LockManager, "lock")).toBeNull();
    });

    it("detects shared holders matching the lock name", async () => {
        const locks = {
            query: async () => ({
                held: [
                    { name: "other", mode: "shared" },
                    { name: "target", mode: "exclusive" },
                ],
            }),
        } as unknown as LockManager;
        expect(await hasSharedLock(locks, "target")).toBe(false);

        const sharedLocks = {
            query: async () => ({
                held: [{ name: "target", mode: "shared" }],
            }),
        } as unknown as LockManager;
        expect(await hasSharedLock(sharedLocks, "target")).toBe(true);
    });

    it("returns null if query throws", async () => {
        const locks = {
            query: async () => {
                throw new Error("denied");
            },
        } as unknown as LockManager;
        expect(await hasSharedLock(locks, "target")).toBeNull();
    });
});

describe("acquireExclusiveLock", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it("returns null when locks is missing", async () => {
        const res = await acquireExclusiveLock(
            undefined,
            "lock",
            { sharedWaitMs: 100, exclusiveWaitMs: 500 },
            async () => "ok",
        );
        expect(res).toBeNull();
    });

    it("waits briefly and acquires when an existing holder releases before timeout", async () => {
        let holderRelease: () => void = () => {};
        const waiters: (() => void)[] = [];
        let busy = true;

        const locks = {
            query: async () => ({
                held: busy ? [{ name: "lock", mode: "exclusive" }] : [],
            }),
            request: (
                _name: string,
                opts: { signal?: AbortSignal },
                cb: () => Promise<unknown>,
            ) =>
                new Promise((resolve, reject) => {
                    if (opts.signal?.aborted) {
                        reject(new DOMException("Aborted", "AbortError"));
                        return;
                    }
                    const onAbort = () => {
                        reject(new DOMException("Aborted", "AbortError"));
                    };
                    opts.signal?.addEventListener("abort", onAbort, {
                        once: true,
                    });
                    const grant = () => {
                        opts.signal?.removeEventListener("abort", onAbort);
                        Promise.resolve(cb()).then(resolve, reject);
                    };
                    if (!busy) {
                        grant();
                    } else {
                        waiters.push(grant);
                        holderRelease = () => {
                            busy = false;
                            waiters.shift()?.();
                        };
                    }
                }),
        } as unknown as LockManager;

        const p = acquireExclusiveLock(
            locks,
            "lock",
            { sharedWaitMs: 500, exclusiveWaitMs: 5000 },
            async () => "decrypted",
        );

        await vi.advanceTimersByTimeAsync(100);
        holderRelease?.();
        await expect(p).resolves.toBe("decrypted");
    });

    it("uses sharedWaitMs when a shared holder is present and reports busy on timeout", async () => {
        const onBusy = vi.fn();
        const locks = {
            query: async () => ({
                held: [{ name: "lock", mode: "shared" }],
            }),
            request: (
                _name: string,
                opts: { signal?: AbortSignal },
                _cb: () => Promise<unknown>,
            ) =>
                new Promise((_resolve, reject) => {
                    opts.signal?.addEventListener(
                        "abort",
                        () => reject(new DOMException("Aborted", "AbortError")),
                        { once: true },
                    );
                }),
        } as unknown as LockManager;

        const p = acquireExclusiveLock(
            locks,
            "lock",
            { sharedWaitMs: 250, exclusiveWaitMs: 5000, onBusy },
            async () => "never",
        );

        await vi.advanceTimersByTimeAsync(250);
        await expect(p).resolves.toBeNull();
        expect(onBusy).toHaveBeenCalledWith("store in use by a running page");
    });

    it("uses exclusiveWaitMs when no shared holder is present", async () => {
        const onBusy = vi.fn();
        const locks = {
            query: async () => ({
                held: [{ name: "lock", mode: "exclusive" }],
            }),
            request: (
                _name: string,
                opts: { signal?: AbortSignal },
                _cb: () => Promise<unknown>,
            ) =>
                new Promise((_resolve, reject) => {
                    opts.signal?.addEventListener(
                        "abort",
                        () => reject(new DOMException("Aborted", "AbortError")),
                        { once: true },
                    );
                }),
        } as unknown as LockManager;

        const p = acquireExclusiveLock(
            locks,
            "lock",
            { sharedWaitMs: 250, exclusiveWaitMs: 1200, onBusy },
            async () => "never",
        );

        await vi.advanceTimersByTimeAsync(300);
        expect(onBusy).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(900);
        await expect(p).resolves.toBeNull();
        expect(onBusy).toHaveBeenCalledWith("lock wait timed out");
    });

    it("rethrows errors thrown by fn rather than swallowing them as lock timeout", async () => {
        const locks = {
            query: async () => ({ held: [] }),
            request: (
                _name: string,
                _opts: { signal?: AbortSignal },
                cb: () => Promise<unknown>,
            ) => Promise.resolve(cb()),
        } as unknown as LockManager;

        await expect(
            acquireExclusiveLock(
                locks,
                "lock",
                { sharedWaitMs: 100, exclusiveWaitMs: 500 },
                async () => {
                    throw new DOMException("Fetch aborted", "AbortError");
                },
            ),
        ).rejects.toThrow("Fetch aborted");
    });
});
