import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync } from "svelte";
import {
    LEARNED_PREVIEWS_MAX,
    LEARNED_SIZES_MAX,
    bindLearnedMediaSizes,
    flushLearnedMediaSizes,
    hydrateLearnedMediaSizes,
    learnMediaPreview,
    learnMediaSize,
    learnedMediaPreview,
    learnedMediaSize,
    learnedMediaSizeSnapshot,
    sanitizeMediaSizeEntries,
    unbindLearnedMediaSizes,
} from "./learnedMediaSize";

const MXC = "mxc://example.org/AbC_123-x";

function makeSink(id = "acct-1") {
    const saves: [string, number, number][][] = [];
    return {
        id,
        saves,
        save: vi.fn(async (entries: [string, number, number][]) => {
            saves.push(entries);
        }),
    };
}

beforeEach(async () => {
    vi.useFakeTimers();
    await unbindLearnedMediaSizes();
});

afterEach(async () => {
    await unbindLearnedMediaSizes();
    vi.useRealTimers();
});

describe("key normalisation", () => {
    it("reads an mxc URI back, ignoring any query", () => {
        learnMediaSize(`${MXC}?foo=1`, 640, 480);
        expect(learnedMediaSize(MXC)).toEqual({ width: 640, height: 480 });
    });

    it("maps a download URL on any base URL to the same mxc key", () => {
        learnMediaSize(
            "https://a.example/_matrix/client/v1/media/download/example.org/AbC_123-x",
            800,
            600,
        );
        expect(learnedMediaSize(MXC)).toEqual({ width: 800, height: 600 });
        expect(
            learnedMediaSize(
                "https://b.example/_matrix/media/v3/download/example.org/AbC_123-x",
            ),
        ).toEqual({ width: 800, height: 600 });
    });

    it("drops thumbnail size parameters when reducing to the mxc key", () => {
        learnMediaSize(
            "https://a.example/_matrix/client/v1/media/thumbnail/example.org/AbC_123-x?width=800&height=600&method=scale",
            400,
            300,
        );
        expect(learnedMediaSize(MXC)).toEqual({ width: 400, height: 300 });
        expect(learnedMediaSizeSnapshot()).toEqual([[MXC, 400, 300]]);
    });

    it("keeps third-party URLs for this session only, never in the snapshot", () => {
        const url = "https://cdn.example/pic.png?token=secret";
        learnMediaSize(url, 10, 20);
        expect(learnedMediaSize(url)).toEqual({ width: 10, height: 20 });
        expect(learnedMediaSizeSnapshot()).toEqual([]);
    });

    it("refuses unusable keys and dimensions", () => {
        learnMediaSize(null, 1, 1);
        learnMediaSize(undefined, 1, 1);
        learnMediaSize("", 1, 1);
        learnMediaSize(MXC, 0, 10);
        learnMediaSize(MXC, 10, -4);
        learnMediaSize(MXC, Number.NaN, 10);
        learnMediaSize(MXC, Number.POSITIVE_INFINITY, 10);
        learnMediaSize("x".repeat(3000), 10, 10);
        expect(learnedMediaSize(MXC)).toBeUndefined();
        expect(learnedMediaSizeSnapshot()).toEqual([]);
    });

    it("looks up nothing for a missing key", () => {
        expect(learnedMediaSize(null)).toBeUndefined();
        expect(learnedMediaSize(undefined)).toBeUndefined();
    });
});

describe("cap and eviction", () => {
    it("evicts the oldest entries past the cap", () => {
        for (let i = 0; i < LEARNED_SIZES_MAX + 3; i++) {
            learnMediaSize(`mxc://example.org/id${i}`, 10, 10);
        }
        expect(learnedMediaSize("mxc://example.org/id0")).toBeUndefined();
        expect(learnedMediaSize("mxc://example.org/id2")).toBeUndefined();
        expect(learnedMediaSize("mxc://example.org/id3")).toEqual({
            width: 10,
            height: 10,
        });
        expect(learnedMediaSizeSnapshot()).toHaveLength(LEARNED_SIZES_MAX);
    });

    it("re-learning an entry refreshes its recency", () => {
        learnMediaSize("mxc://example.org/old", 10, 10);
        for (let i = 0; i < LEARNED_SIZES_MAX - 1; i++) {
            learnMediaSize(`mxc://example.org/id${i}`, 10, 10);
        }
        // Touch the oldest, then push one more over the cap.
        learnMediaSize("mxc://example.org/old", 10, 10);
        learnMediaSize("mxc://example.org/new", 10, 10);
        expect(learnedMediaSize("mxc://example.org/old")).toBeDefined();
        expect(learnedMediaSize("mxc://example.org/id0")).toBeUndefined();
    });
});

describe("hydrate", () => {
    it("does not overwrite a size learned this session", () => {
        learnMediaSize(MXC, 1000, 500);
        hydrateLearnedMediaSizes([[MXC, 200, 100]]);
        expect(learnedMediaSize(MXC)).toEqual({ width: 1000, height: 500 });
    });

    it("adds stored sizes that are not in memory yet", () => {
        hydrateLearnedMediaSizes([["mxc://example.org/stored", 320, 240]]);
        expect(learnedMediaSize("mxc://example.org/stored")).toEqual({
            width: 320,
            height: 240,
        });
    });

    it("keeps loaded entries older than session entries", () => {
        learnMediaSize("mxc://example.org/fresh", 1, 1);
        hydrateLearnedMediaSizes([["mxc://example.org/loaded", 2, 2]]);
        const keys = learnedMediaSizeSnapshot().map((e) => e[0]);
        expect(keys).toEqual([
            "mxc://example.org/loaded",
            "mxc://example.org/fresh",
        ]);
    });

    it("ignores hostile or malformed stored entries", () => {
        hydrateLearnedMediaSizes([
            "not an array",
            null,
            { 0: MXC, length: 3 },
            [MXC, 10],
            [MXC, 10, 10, 10],
            [42, 10, 10],
            ["https://evil.example/x?y=1", 10, 10],
            ["https://a.example/_matrix/client/v1/media/download/s/i", 10, 10],
            [MXC, "1px;background:url(https://tracker/x)", 10],
            [MXC, [16], 9],
            ["mxc://example.org/neg", -5, 10],
            ["mxc://example.org/zero", 0, 10],
            ["mxc://example.org/huge", 1e12, 1e12],
            ["mxc://example.org/ok", "640", 480],
        ]);
        expect(learnedMediaSize(MXC)).toBeUndefined();
        expect(learnedMediaSize("mxc://example.org/neg")).toBeUndefined();
        expect(learnedMediaSize("mxc://example.org/huge")).toEqual({
            width: 100000,
            height: 100000,
        });
        expect(learnedMediaSize("mxc://example.org/ok")).toEqual({
            width: 640,
            height: 480,
        });
        expect(learnedMediaSizeSnapshot()).toHaveLength(2);
    });

    it("sanitises a non-array record to nothing", () => {
        expect(sanitizeMediaSizeEntries(undefined)).toEqual([]);
        expect(sanitizeMediaSizeEntries({ length: 1 })).toEqual([]);
    });

    it("keeps the newest entries when a stored record is over the cap", () => {
        const raw: [string, number, number][] = [];
        for (let i = 0; i < LEARNED_SIZES_MAX + 2; i++) {
            raw.push([`mxc://example.org/id${i}`, 5, 5]);
        }
        expect(sanitizeMediaSizeEntries(raw)).toHaveLength(LEARNED_SIZES_MAX);
        expect(sanitizeMediaSizeEntries(raw)[0]![0]).toBe(
            "mxc://example.org/id2",
        );
    });
});

describe("persistence", () => {
    it("never saves before the stored record has been merged", async () => {
        const sink = makeSink();
        bindLearnedMediaSizes(sink);
        learnMediaSize(MXC, 10, 10);
        await vi.advanceTimersByTimeAsync(10_000);
        await flushLearnedMediaSizes();
        expect(sink.save).not.toHaveBeenCalled();
    });

    it("debounces a save after hydration and writes durable entries only", async () => {
        const sink = makeSink();
        bindLearnedMediaSizes(sink);
        hydrateLearnedMediaSizes([]);
        learnMediaSize(MXC, 10, 10);
        learnMediaSize("https://cdn.example/x.png", 3, 3);
        expect(sink.save).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(3000);
        expect(sink.save).toHaveBeenCalledTimes(1);
        expect(sink.saves[0]).toEqual([[MXC, 10, 10]]);
    });

    it("does not save again when nothing changed", async () => {
        const sink = makeSink();
        bindLearnedMediaSizes(sink);
        hydrateLearnedMediaSizes([]);
        learnMediaSize(MXC, 10, 10);
        await flushLearnedMediaSizes();
        learnMediaSize(MXC, 10, 10);
        await flushLearnedMediaSizes();
        expect(sink.save).toHaveBeenCalledTimes(1);
    });

    it("flushes pending sizes on demand", async () => {
        const sink = makeSink();
        bindLearnedMediaSizes(sink);
        hydrateLearnedMediaSizes([]);
        learnMediaSize(MXC, 7, 9);
        await flushLearnedMediaSizes();
        expect(sink.saves.at(-1)).toEqual([[MXC, 7, 9]]);
    });

    it("unbinding flushes first, then drops the account's sizes", async () => {
        const sink = makeSink();
        bindLearnedMediaSizes(sink);
        hydrateLearnedMediaSizes([]);
        learnMediaSize(MXC, 7, 9);
        const done = unbindLearnedMediaSizes();
        expect(sink.save).toHaveBeenCalledTimes(1);
        await done;
        expect(learnedMediaSize(MXC)).toBeUndefined();
        learnMediaSize(MXC, 7, 9);
        await vi.advanceTimersByTimeAsync(10_000);
        expect(sink.save).toHaveBeenCalledTimes(1);
    });

    it("switching account drops the previous account's sizes", async () => {
        const first = makeSink("acct-1");
        bindLearnedMediaSizes(first);
        hydrateLearnedMediaSizes([]);
        learnMediaSize(MXC, 7, 9);
        const second = makeSink("acct-2");
        bindLearnedMediaSizes(second);
        expect(learnedMediaSize(MXC)).toBeUndefined();
        expect(first.save).toHaveBeenCalledTimes(1);
        expect(first.saves[0]).toEqual([[MXC, 7, 9]]);
    });

    it("rebinding the same account keeps its sizes", () => {
        const sink = makeSink();
        bindLearnedMediaSizes(sink);
        learnMediaSize(MXC, 7, 9);
        bindLearnedMediaSizes(makeSink());
        expect(learnedMediaSize(MXC)).toEqual({ width: 7, height: 9 });
    });
});

describe("reactivity", () => {
    /** Runs a $effect that reads a learned size; returns the reads so far. */
    function watch(key: string) {
        const reads: ({ width: number; height: number } | undefined)[] = [];
        const stop = $effect.root(() => {
            $effect(() => {
                reads.push(learnedMediaSize(key));
            });
        });
        flushSync();
        return { reads, stop };
    }

    it("re-runs a reader when a size is learned", () => {
        const { reads, stop } = watch(MXC);
        expect(reads).toEqual([undefined]);
        learnMediaSize(MXC, 10, 20);
        flushSync();
        expect(reads).toEqual([undefined, { width: 10, height: 20 }]);
        stop();
    });

    it("re-runs a reader when a learned size changes", () => {
        learnMediaSize(MXC, 10, 20);
        const { reads, stop } = watch(MXC);
        learnMediaSize(MXC, 30, 40);
        flushSync();
        expect(reads).toEqual([
            { width: 10, height: 20 },
            { width: 30, height: 40 },
        ]);
        stop();
    });

    it("does not re-run a reader for an unchanged re-learn", () => {
        learnMediaSize(MXC, 10, 20);
        const { reads, stop } = watch(MXC);
        learnMediaSize(MXC, 10, 20);
        flushSync();
        expect(reads).toHaveLength(1);
        stop();
    });

    it("re-runs a reader after hydration", () => {
        const { reads, stop } = watch(MXC);
        hydrateLearnedMediaSizes([[MXC, 320, 240]]);
        flushSync();
        expect(reads.at(-1)).toEqual({ width: 320, height: 240 });
        stop();
    });

    it("re-runs a reader when the sizes are cleared", () => {
        learnMediaSize(MXC, 10, 20);
        const { reads, stop } = watch(MXC);
        void unbindLearnedMediaSizes();
        flushSync();
        expect(reads.at(-1)).toBeUndefined();
        stop();
    });
});

describe("previews", () => {
    const PREVIEW = "1x1:AAAA";
    const OTHER = "1x1:////";

    it("keeps a preview with its key", () => {
        learnMediaPreview(MXC, 640, 480, PREVIEW);
        expect(learnedMediaPreview(MXC)).toBe(PREVIEW);
        expect(learnedMediaSize(MXC)).toEqual({ width: 640, height: 480 });
    });

    it("refuses anything but a well-formed preview", () => {
        for (const bad of [
            "data:text/html;base64,PGI+",
            "data:image/svg+xml;base64,PHN2Zz4=",
            'data:image/webp;base64,AA");color:red',
            "https://evil.example/a.webp",
            `data:image/webp;base64,${"A".repeat(2000)}`,
        ]) {
            learnMediaPreview(MXC, 10, 10, bad);
            expect(learnedMediaPreview(MXC)).toBeUndefined();
        }
    });

    it("leaves a size already learned for the key alone", () => {
        learnMediaSize(MXC, 1920, 1080);
        learnMediaPreview(MXC, 480, 270, PREVIEW);
        expect(learnedMediaSize(MXC)).toEqual({ width: 1920, height: 1080 });
        expect(learnedMediaPreview(MXC)).toBe(PREVIEW);
    });

    it("drops the preview when the key's size changes", () => {
        learnMediaPreview(MXC, 640, 480, PREVIEW);
        learnMediaSize(MXC, 640, 480);
        expect(learnedMediaPreview(MXC)).toBe(PREVIEW);
        learnMediaSize(MXC, 100, 100);
        expect(learnedMediaPreview(MXC)).toBeUndefined();
    });

    it("persists and restores previews", () => {
        learnMediaPreview(MXC, 640, 480, PREVIEW);
        const snapshot = learnedMediaSizeSnapshot();
        expect(snapshot).toEqual([[MXC, 640, 480, PREVIEW]]);
        void unbindLearnedMediaSizes();
        hydrateLearnedMediaSizes(sanitizeMediaSizeEntries(snapshot));
        expect(learnedMediaPreview(MXC)).toBe(PREVIEW);
    });

    it("drops a stored entry with a hostile preview", () => {
        expect(
            sanitizeMediaSizeEntries([[MXC, 640, 480, "javascript:alert(1)"]]),
        ).toEqual([]);
    });

    it("adds a stored preview to a size learned again before hydration", () => {
        learnMediaSize(MXC, 640, 480);
        hydrateLearnedMediaSizes([[MXC, 640, 480, PREVIEW]]);
        expect(learnedMediaPreview(MXC)).toBe(PREVIEW);
        learnMediaSize("mxc://example.org/two", 10, 10);
        hydrateLearnedMediaSizes([["mxc://example.org/two", 20, 20, OTHER]]);
        expect(learnedMediaPreview("mxc://example.org/two")).toBeUndefined();
    });

    it("persists previews for the newest keys only", () => {
        for (let i = 0; i < LEARNED_PREVIEWS_MAX + 5; i++)
            learnMediaPreview(`mxc://example.org/m${i}`, 10, 10, PREVIEW);
        const snapshot = learnedMediaSizeSnapshot();
        expect(snapshot).toHaveLength(LEARNED_PREVIEWS_MAX + 5);
        expect(snapshot.filter((e) => e.length === 4)).toHaveLength(
            LEARNED_PREVIEWS_MAX,
        );
        expect(snapshot[0]).toHaveLength(3);
        expect(snapshot.at(-1)).toHaveLength(4);
    });

    it("re-runs a reader when a preview is learned", () => {
        const reads: (string | undefined)[] = [];
        const stop = $effect.root(() => {
            $effect(() => {
                reads.push(learnedMediaPreview(MXC));
            });
        });
        flushSync();
        learnMediaPreview(MXC, 10, 10, PREVIEW);
        flushSync();
        expect(reads).toEqual([undefined, PREVIEW]);
        stop();
    });
});
