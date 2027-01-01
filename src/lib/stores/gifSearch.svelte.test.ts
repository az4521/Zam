import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock the KLIPY util: keep url builders as cheap passthroughs, control fetchKlipy.
const fetchKlipy = vi.fn();
vi.mock("$lib/utils/klipy", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/utils/klipy")>()),
    fetchKlipy: (url: string) => fetchKlipy(url),
    trendingUrl: (kind: string, page: number) => `trending:${kind}:${page}`,
    searchUrl: (kind: string, q: string, page: number) =>
        `search:${kind}:${q}:${page}`,
}));

// The picker's trending prefetch is module state. Stub its claim so each test
// decides what is in flight.
const prefetchClaim = vi.hoisted(() =>
    vi.fn<() => Promise<unknown> | null>(() => null),
);
vi.mock("$lib/utils/gifPrefetch", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/utils/gifPrefetch")>()),
    trendingPrefetch: { start: () => {}, claim: prefetchClaim },
}));

import {
    gifSearchState,
    loadGifs,
    queueSearch,
    loadMore,
} from "./gifSearch.svelte";

function page(items: number, hasNext: boolean, startId = 0) {
    return {
        items: Array.from({ length: items }, (_, i) => ({
            id: String(startId + i),
            url: `u${startId + i}`,
            previewUrl: `p${startId + i}`,
            width: 1,
            height: 1,
        })),
        hasNext,
    };
}

beforeEach(() => {
    vi.useFakeTimers();
    fetchKlipy.mockReset();
    gifSearchState.kind = "gifs";
    gifSearchState.query = "";
    gifSearchState.items = [];
    gifSearchState.page = 1;
    gifSearchState.loading = false;
    gifSearchState.error = null;
    gifSearchState.exhausted = false;
});

afterEach(() => {
    vi.useRealTimers();
});

describe("gifSearch store: plugin source", () => {
    it("loads from the source, pages through it, and swaps back to KLIPY clean", async () => {
        const fetch = vi.fn().mockResolvedValue(page(2, true));
        const src = { key: "plugin:a:b", fetch };
        loadGifs("gifs", "cat", src);
        await vi.advanceTimersByTimeAsync(0);
        expect(fetch).toHaveBeenCalledWith("cat", 1, "gifs");
        expect(gifSearchState.pluginSource).toBe(true);
        expect(fetchKlipy).not.toHaveBeenCalled();
        fetch.mockResolvedValueOnce(page(2, false, 2));
        loadMore();
        await vi.advanceTimersByTimeAsync(0);
        expect(fetch).toHaveBeenLastCalledWith("cat", 2, "gifs");
        expect(gifSearchState.items).toHaveLength(4);

        fetchKlipy.mockResolvedValueOnce(page(1, false, 9));
        loadGifs("gifs", "cat");
        expect(gifSearchState.items).toHaveLength(0);
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.pluginSource).toBe(false);
        expect(gifSearchState.items.map((i) => i.id)).toEqual(["9"]);
    });

    it("a failing source shows the generic error, not the KLIPY one", async () => {
        const src = { key: "plugin:a:b", fetch: vi.fn().mockRejectedValue(1) };
        loadGifs("gifs", "", src);
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.error).not.toMatch(/KLIPY/i);
    });
});

describe("gifSearch store", () => {
    it("debounces queueSearch and loads only the latest query", async () => {
        fetchKlipy.mockResolvedValueOnce(page(3, true));
        queueSearch("gifs", "ca");
        queueSearch("gifs", "cat"); // supersedes before the debounce fires
        expect(fetchKlipy).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(350);
        expect(fetchKlipy).toHaveBeenCalledTimes(1);
        expect(fetchKlipy).toHaveBeenCalledWith("search:gifs:cat:1");
        expect(gifSearchState.items).toHaveLength(3);
        expect(gifSearchState.exhausted).toBe(false);
    });

    it("loadGifs with an empty query loads trending immediately", async () => {
        fetchKlipy.mockResolvedValueOnce(page(2, false));
        loadGifs("gifs", "");
        await vi.advanceTimersByTimeAsync(0);
        expect(fetchKlipy).toHaveBeenCalledWith("trending:gifs:1");
        expect(gifSearchState.exhausted).toBe(true);
    });

    it("loadGifs clears a pending debounce (no double fetch)", async () => {
        fetchKlipy.mockResolvedValue(page(1, true));
        queueSearch("gifs", "dog");
        loadGifs("memes", ""); // switching tab mid-debounce
        await vi.advanceTimersByTimeAsync(350);
        expect(fetchKlipy).toHaveBeenCalledTimes(1);
        expect(fetchKlipy).toHaveBeenCalledWith("trending:memes:1");
    });

    it("loadMore appends the next page and stops when exhausted", async () => {
        fetchKlipy.mockResolvedValueOnce(page(2, true));
        loadGifs("gifs", "");
        await vi.advanceTimersByTimeAsync(0);
        fetchKlipy.mockResolvedValueOnce(page(2, false, 2));
        loadMore();
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.items).toHaveLength(4);
        expect(gifSearchState.exhausted).toBe(true);
        loadMore(); // exhausted -> no-op
        expect(fetchKlipy).toHaveBeenCalledTimes(2);
    });

    it("dedups overlapping ids when appending a page", async () => {
        fetchKlipy.mockResolvedValueOnce(page(2, true, 0)); // ids 0,1
        loadGifs("gifs", "");
        await vi.advanceTimersByTimeAsync(0);
        fetchKlipy.mockResolvedValueOnce(page(2, false, 1)); // ids 1,2 (1 overlaps)
        loadMore();
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.items.map((i) => i.id)).toEqual(["0", "1", "2"]);
    });

    it("sets an error message and clears items on failure", async () => {
        fetchKlipy.mockRejectedValueOnce(new Error("KLIPY 429"));
        loadGifs("gifs", "");
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.error).toMatch(/KLIPY/);
        expect(gifSearchState.items).toEqual([]);
    });

    it("loadGifs records the kind so loadMore reuses it", async () => {
        fetchKlipy.mockResolvedValueOnce(page(1, true));
        loadGifs("memes", "");
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.kind).toBe("memes");
        fetchKlipy.mockResolvedValueOnce(page(1, false));
        loadMore();
        await vi.advanceTimersByTimeAsync(0);
        expect(fetchKlipy).toHaveBeenLastCalledWith("trending:memes:2");
    });

    it("drops results from a superseded in-flight request", async () => {
        let resolveOld!: (v: unknown) => void;
        let resolveNew!: (v: unknown) => void;
        const pOld = new Promise((r) => (resolveOld = r));
        const pNew = new Promise((r) => (resolveNew = r));
        fetchKlipy.mockReturnValueOnce(pOld).mockReturnValueOnce(pNew);

        loadGifs("gifs", "old"); // seq 1, awaits pOld
        loadGifs("gifs", "new"); // seq 2, supersedes; awaits pNew

        resolveNew(page(2, false)); // newer resolves first
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.items).toHaveLength(2);
        expect(gifSearchState.exhausted).toBe(true); // newer request's value

        resolveOld(page(5, true)); // older resolves late -> must be ignored
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.items).toHaveLength(2); // unchanged by stale write
        expect(gifSearchState.exhausted).toBe(true); // not clobbered by stale write
    });
});

describe("gifSearch store: trending prefetch join", () => {
    it("joins a prefetch still in flight instead of asking KLIPY again", async () => {
        let finish: (p: unknown) => void = () => {};
        prefetchClaim.mockReturnValueOnce(new Promise((r) => (finish = r)));
        loadGifs("gifs", "");
        expect(fetchKlipy).not.toHaveBeenCalled();
        finish(page(2, false, 40));
        await vi.advanceTimersByTimeAsync(0);
        expect(fetchKlipy).not.toHaveBeenCalled();
        expect(gifSearchState.items.map((i) => i.id)).toEqual(["40", "41"]);
    });

    it("falls back to a normal fetch when the joined prefetch fails", async () => {
        let fail: (e: Error) => void = () => {};
        prefetchClaim.mockReturnValueOnce(
            new Promise((_, rej) => (fail = rej)),
        );
        fetchKlipy.mockResolvedValueOnce(page(1, false, 7));
        loadGifs("gifs", "");
        fail(new Error("offline"));
        await vi.advanceTimersByTimeAsync(0);
        expect(fetchKlipy).toHaveBeenCalledTimes(1);
        expect(gifSearchState.items.map((i) => i.id)).toEqual(["7"]);
    });

    it("a search typed meanwhile wins over a joined prefetch", async () => {
        let finish: (p: unknown) => void = () => {};
        prefetchClaim.mockReturnValueOnce(new Promise((r) => (finish = r)));
        fetchKlipy.mockResolvedValueOnce(page(1, false, 99));
        loadGifs("gifs", "");
        queueSearch("gifs", "cat");
        await vi.advanceTimersByTimeAsync(400);
        finish(page(2, false, 40));
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.items.map((i) => i.id)).toEqual(["99"]);
    });
});

describe("gifSearch store: result cap", () => {
    it("keeps paginating past the cap by dropping the oldest page", async () => {
        // 100-result pages: pages 1-3 fill to 300; page 4 must still load.
        fetchKlipy.mockResolvedValueOnce(page(100, true, 0));
        loadGifs("gifs", "");
        await vi.advanceTimersByTimeAsync(0);
        for (let p = 1; p < 3; p++) {
            fetchKlipy.mockResolvedValueOnce(page(100, true, p * 100));
            loadMore();
            await vi.advanceTimersByTimeAsync(0);
        }
        expect(gifSearchState.items).toHaveLength(300);

        fetchKlipy.mockResolvedValueOnce(page(100, true, 300));
        const dropped = loadMore();
        expect(dropped).toBe(100);
        expect(gifSearchState.items).toHaveLength(200);
        await vi.advanceTimersByTimeAsync(0);
        expect(gifSearchState.items).toHaveLength(300);
        // The oldest page went; the newest kept.
        expect(gifSearchState.items[0].id).toBe("100");
        expect(gifSearchState.items.at(-1)!.id).toBe("399");
        expect(fetchKlipy).toHaveBeenLastCalledWith("trending:gifs:4");
    });
});
