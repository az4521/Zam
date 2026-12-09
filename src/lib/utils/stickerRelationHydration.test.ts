import { describe, expect, it, vi } from "vitest";
import {
    createStickerRelationHydrator,
    shouldHydrateStickerRelations,
    type StickerHydrationResult,
} from "./stickerRelationHydration";

function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

async function flushMicrotasks(): Promise<void> {
    for (let i = 0; i < 6; i++) {
        await Promise.resolve();
    }
}

describe("shouldHydrateStickerRelations", () => {
    it("skips non-server ids and cached-only rooms", () => {
        expect(
            shouldHydrateStickerRelations({
                eventId: "~local-echo",
                isCachedOnly: false,
                inLiveChain: false,
                timelineCount: 3,
                roomHadGap: true,
            }),
        ).toBe(false);

        expect(
            shouldHydrateStickerRelations({
                eventId: "$abc",
                isCachedOnly: true,
                inLiveChain: false,
                timelineCount: 3,
                roomHadGap: true,
            }),
        ).toBe(false);
    });

    it("skips contiguous live-chain messages in a single gap-free timeline", () => {
        expect(
            shouldHydrateStickerRelations({
                eventId: "$msg1",
                isCachedOnly: false,
                inLiveChain: true,
                timelineCount: 1,
                roomHadGap: false,
            }),
        ).toBe(false);
    });

    it("hydrates context-window/thread messages, multi-timeline rooms, and gappy rooms", () => {
        expect(
            shouldHydrateStickerRelations({
                eventId: "$msg1",
                isCachedOnly: false,
                inLiveChain: false,
                timelineCount: 1,
                roomHadGap: false,
            }),
        ).toBe(true);

        expect(
            shouldHydrateStickerRelations({
                eventId: "$msg1",
                isCachedOnly: false,
                inLiveChain: true,
                timelineCount: 2,
                roomHadGap: false,
            }),
        ).toBe(true);

        expect(
            shouldHydrateStickerRelations({
                eventId: "$msg1",
                isCachedOnly: false,
                inLiveChain: true,
                timelineCount: 1,
                roomHadGap: true,
            }),
        ).toBe(true);
    });
});

describe("createStickerRelationHydrator", () => {
    it("deduplicates in-flight and hydrated keys", async () => {
        const hydrator = createStickerRelationHydrator({ maxConcurrent: 2 });
        const gate = deferred<StickerHydrationResult>();
        const run1 = vi.fn(() => gate.promise);
        const run2 = vi.fn(async () => "done" as const);

        hydrator.schedule("room:$1", run1);
        hydrator.schedule("room:$1", run2);
        expect(run1).toHaveBeenCalledTimes(1);
        expect(run2).not.toHaveBeenCalled();

        gate.resolve("done");
        await flushMicrotasks();

        expect(hydrator.isHydrated("room:$1")).toBe(true);

        const run3 = vi.fn(async () => "done" as const);
        hydrator.schedule("room:$1", run3);
        expect(run3).not.toHaveBeenCalled();
    });

    it("enforces maxConcurrent and cancels queued jobs only when all waiters cancel", async () => {
        const hydrator = createStickerRelationHydrator({ maxConcurrent: 1 });
        const gate1 = deferred<StickerHydrationResult>();
        const run1 = vi.fn(() => gate1.promise);
        const run2 = vi.fn(async () => "done" as const);
        const run3 = vi.fn(async () => "done" as const);
        const run4 = vi.fn(async () => "done" as const);

        hydrator.schedule("room:$1", run1);
        const cancel2a = hydrator.schedule("room:$2", run2);
        const cancel2b = hydrator.schedule("room:$2", run2);
        const cancel3 = hydrator.schedule("room:$3", run3);
        hydrator.schedule("room:$4", run4);

        expect(run1).toHaveBeenCalledTimes(1);
        expect(run2).not.toHaveBeenCalled();
        expect(run3).not.toHaveBeenCalled();
        expect(run4).not.toHaveBeenCalled();

        // Cancel one waiter of $2 (one waiter remains) and the sole waiter of $3
        cancel2a();
        cancel3();

        gate1.resolve("done");
        await flushMicrotasks();

        // $2 ran because one waiter remained; $3 was cancelled; $4 ran.
        expect(run2).toHaveBeenCalledTimes(1);
        expect(run3).not.toHaveBeenCalled();
        expect(run4).toHaveBeenCalledTimes(1);

        // Cancel remaining waiter after it already started -> harmless no-op
        cancel2b();
    });

    it("does not cache retry or rejected outcomes so subsequent mounts can retry", async () => {
        const hydrator = createStickerRelationHydrator();
        const runRetry = vi.fn(async () => "retry" as const);
        hydrator.schedule("room:$1", runRetry);
        await flushMicrotasks();

        expect(hydrator.isHydrated("room:$1")).toBe(false);

        const runFail = vi.fn(async () => {
            throw new Error("boom");
        });
        hydrator.schedule("room:$1", runFail);
        await flushMicrotasks();
        expect(hydrator.isHydrated("room:$1")).toBe(false);

        const runOk = vi.fn(async () => "done" as const);
        hydrator.schedule("room:$1", runOk);
        await flushMicrotasks();
        expect(hydrator.isHydrated("room:$1")).toBe(true);
    });

    it("evicts oldest entries beyond maxEntries", async () => {
        const hydrator = createStickerRelationHydrator({
            maxEntries: 2,
            maxConcurrent: 4,
        });
        hydrator.schedule("k1", async () => "done");
        hydrator.schedule("k2", async () => "done");
        await flushMicrotasks();

        // Touch k1 so k2 becomes oldest
        hydrator.schedule("k1", async () => "done");
        hydrator.schedule("k3", async () => "done");
        await flushMicrotasks();

        expect(hydrator.isHydrated("k1")).toBe(true);
        expect(hydrator.isHydrated("k2")).toBe(false);
        expect(hydrator.isHydrated("k3")).toBe(true);
    });

    it("clear prevents stale in-flight jobs from polluting the new session", async () => {
        const hydrator = createStickerRelationHydrator();
        const gate = deferred<StickerHydrationResult>();
        hydrator.schedule("room:$old", () => gate.promise);

        hydrator.clear();
        gate.resolve("done");
        await flushMicrotasks();

        expect(hydrator.isHydrated("room:$old")).toBe(false);
    });
});
