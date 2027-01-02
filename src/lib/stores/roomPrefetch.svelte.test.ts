import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({
    client: {},
    synced: true,
    /** Rooms whose prefetch started, in order. */
    started: [] as string[],
    /** Rooms whose prefetch brought messages. */
    loaded: new Set<string>(),
    settle: new Map<
        string,
        { resolve(loaded?: boolean): void; reject(err: unknown): void }
    >(),
}));

vi.mock("$lib/matrix/client", () => ({
    getLoadedEventCount: (roomId: string) => (sdk.loaded.has(roomId) ? 20 : 0),
    getPrefetchedAnchor: () => null,
    getUnreadAnchor: () => null,
    isInitialSyncComplete: () => sdk.synced,
    isRoomListLoading: () => false,
    prefetchContextWindow: vi.fn(),
    prefetchRoomTimeline: (roomId: string) => {
        sdk.started.push(roomId);
        return new Promise<void>((resolve, reject) =>
            sdk.settle.set(roomId, {
                resolve(loaded = true) {
                    if (loaded) sdk.loaded.add(roomId);
                    resolve();
                },
                reject,
            }),
        );
    },
}));
vi.mock("$lib/matrix/runtime", () => ({
    captureClient: () => ({ client: sdk.client, generation: 1 }),
    ownedClient: (owner: { client: object }) =>
        owner.client === sdk.client ? owner.client : null,
}));
vi.mock("$lib/stores/rooms.svelte", () => ({
    roomsState: { activeRoomId: null },
}));

import { prefetchGate } from "$lib/utils/prefetchGate";
import { PREFETCH_SETTLE_MS } from "$lib/utils/roomPrefetch";
import {
    intendRoom,
    observeRoomRow,
    startRoomPrefetch,
} from "./roomPrefetch.svelte";

let report: (rows: Element[], isIntersecting: boolean) => void;
class FakeObserver {
    constructor(cb: (entries: object[]) => void) {
        report = (rows, isIntersecting) =>
            cb(rows.map((target) => ({ target, isIntersecting })));
    }
    observe() {}
    unobserve() {}
    disconnect() {}
}

let cleanups: (() => void)[];

function addRow(roomId: string): Element {
    const row = document.body.appendChild(document.createElement("div"));
    const release = observeRoomRow(row, roomId);
    cleanups.push(() => {
        release();
        row.remove();
    });
    return row;
}

/** Let promise callbacks run without moving the clock. */
const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    sdk.client = {};
    sdk.synced = true;
    sdk.started = [];
    sdk.loaded.clear();
    sdk.settle.clear();
    prefetchGate.reset();
    cleanups = [startRoomPrefetch()];
});

afterEach(async () => {
    // Stopped first, or each one that settles starts the next.
    for (const cleanup of cleanups.reverse()) cleanup();
    for (const { resolve } of sdk.settle.values()) resolve();
    await flush();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe("visible rooms", () => {
    it("starts the next room without waiting", async () => {
        report(["!a", "!b", "!c"].map(addRow), true);
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        expect(sdk.started).toEqual(["!a", "!b"]);
        sdk.settle.get("!a")!.resolve();
        await flush();
        expect(sdk.started).toEqual(["!a", "!b", "!c"]);
    });

    it.each([
        ["an error", () => sdk.settle.get("!a")!.reject(new TypeError())],
        ["nothing loaded", () => sdk.settle.get("!a")!.resolve(false)],
    ])("waits before the next room after %s", async (_name, fail) => {
        report(["!a", "!b", "!c"].map(addRow), true);
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        fail();
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS - 1);
        expect(sdk.started).toEqual(["!a", "!b"]);
        await vi.advanceTimersByTimeAsync(1);
        expect(sdk.started).toEqual(["!a", "!b", "!c"]);
    });

    it("waits while the list still moves", async () => {
        report(["!a", "!b", "!c"].map(addRow), true);
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        report([addRow("!d")], true);
        sdk.settle.get("!a")!.resolve();
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS - 1);
        expect(sdk.started).toEqual(["!a", "!b"]);
        await vi.advanceTimersByTimeAsync(1);
        expect(sdk.started).toEqual(["!a", "!b", "!c"]);
    });

    it("starts nothing while a room is being opened", async () => {
        const release = prefetchGate.hold(Date.now());
        report([addRow("!a")], true);
        await vi.advanceTimersByTimeAsync(5_000);
        expect(sdk.started).toEqual([]);
        release();
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        expect(sdk.started).toEqual(["!a"]);
    });

    it("pauses for as long as the server asked", async () => {
        report(["!a", "!b", "!c"].map(addRow), true);
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        // The fetch watcher reads the wait from the answer, then the request
        // fails with the same 429.
        prefetchGate.rateLimited(20_000, Date.now());
        sdk.settle.get("!a")!.reject({ httpStatus: 429 });
        await vi.advanceTimersByTimeAsync(19_999);
        expect(sdk.started).toEqual(["!a", "!b"]);
        await vi.advanceTimersByTimeAsync(1);
        expect(sdk.started).toEqual(["!a", "!b", "!c"]);
    });

    it("pauses on a 429 that named no wait", async () => {
        report(["!a", "!b", "!c"].map(addRow), true);
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        sdk.settle.get("!a")!.reject({ httpStatus: 429 });
        await vi.advanceTimersByTimeAsync(29_999);
        expect(sdk.started).toEqual(["!a", "!b"]);
        await vi.advanceTimersByTimeAsync(1);
        expect(sdk.started).toEqual(["!a", "!b", "!c"]);
    });

    it("does not start the next room for a replaced client", async () => {
        report(["!a", "!b", "!c"].map(addRow), true);
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        sdk.client = {};
        sdk.settle.get("!a")!.resolve();
        await flush();
        expect(sdk.started).toEqual(["!a", "!b"]);
    });
});

describe("intendRoom", () => {
    it("loads the room under the pointer beside two running prefetches", async () => {
        report(["!a", "!b", "!c", "!z"].map(addRow), true);
        await vi.advanceTimersByTimeAsync(PREFETCH_SETTLE_MS);
        intendRoom("!z", "hover");
        expect(sdk.started).toEqual(["!a", "!b", "!z"]);
        intendRoom("!c", "hover");
        expect(sdk.started).toEqual(["!a", "!b", "!z"]);
    });

    it("loads only a pressed room on mobile data", async () => {
        vi.stubGlobal(
            "navigator",
            Object.create(navigator, {
                connection: { value: { type: "cellular" } },
            }),
        );
        report([addRow("!a")], true);
        await vi.advanceTimersByTimeAsync(10_000);
        intendRoom("!a", "hover");
        expect(sdk.started).toEqual([]);
        intendRoom("!a", "press");
        expect(sdk.started).toEqual(["!a"]);
    });

    it("waits for the first sync", () => {
        sdk.synced = false;
        intendRoom("!a", "press");
        expect(sdk.started).toEqual([]);
    });
});
