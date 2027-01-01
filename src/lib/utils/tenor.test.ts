import { afterEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({
    value: {} as { tenorApiKey?: string | null },
}));
vi.mock("$lib/runtimeConfig", () => ({ runtimeConfig: () => config.value }));

import {
    fetchTenor,
    normalizeTenorItems,
    tenorEnabled,
    tenorUrl,
} from "./tenor";

const item = (id: string, over: object = {}) => ({
    id,
    itemurl: `https://tenor.com/view/cat-gif-${id}`,
    media_formats: {
        gif: {
            url: `https://media1.tenor.com/m/${id}/c.gif`,
            dims: [220, 110],
        },
        tinygif: {
            url: `https://media.tenor.com/${id}/t.gif`,
            dims: [110, 55],
        },
        tinymp4: {
            url: `https://media.tenor.com/${id}/t.mp4`,
            dims: [110, 55],
        },
        tinygifpreview: {
            url: `https://media.tenor.com/${id}/t.png`,
            dims: [110, 55],
        },
    },
    ...over,
});

afterEach(() => {
    config.value = {};
    vi.unstubAllGlobals();
});

describe("tenorUrl", () => {
    it("searches, or asks for the featured GIFs without a query", () => {
        const search = new URL(tenorUrl("k", " a&b ", "p1"));
        expect(search.pathname).toBe("/v2/search");
        expect(search.searchParams.get("q")).toBe("a&b");
        expect(search.searchParams.get("pos")).toBe("p1");
        expect(search.searchParams.get("client_key")).toBe("tenor_web");
        const featured = new URL(tenorUrl("k", "  "));
        expect(featured.pathname).toBe("/v2/featured");
        expect(featured.searchParams.has("q")).toBe(false);
        expect(featured.searchParams.has("pos")).toBe(false);
    });
});

describe("normalizeTenorItems", () => {
    it("maps an item to a picker result", () => {
        const { items, next } = normalizeTenorItems({
            results: [item("1")],
            next: "n",
        });
        expect(next).toBe("n");
        expect(items).toEqual([
            {
                id: "1",
                url: "https://media1.tenor.com/m/1/c.gif",
                pageUrl: "https://tenor.com/view/cat-gif-1",
                previewUrl: "https://media.tenor.com/1/t.gif",
                previewVideoUrl: "https://media.tenor.com/1/t.mp4",
                previewPosterUrl: "https://media.tenor.com/1/t.png",
                width: 220,
                height: 110,
            },
        ]);
    });

    it("drops media that isn't on Tenor's own hosts", () => {
        const gif = (url: string) => ({ media_formats: { gif: { url } } });
        const { items } = normalizeTenorItems({
            results: [
                gif("https://tenor.com.evil.example/a.gif"),
                gif("http://media.tenor.com/a.gif"),
                gif("javascript:alert(1)"),
                {},
                null,
                item("2", { itemurl: "https://evil.example/x" }),
            ],
        });
        expect(items.map((i) => [i.id, i.pageUrl])).toEqual([["2", undefined]]);
    });

    it("survives a malformed answer", () => {
        for (const bad of [null, {}, { results: "x", next: 4 }])
            expect(normalizeTenorItems(bad)).toEqual({ items: [], next: "" });
    });
});

describe("fetchTenor", () => {
    const answer = (...pages: object[]) => {
        const fetch = vi.fn();
        for (const p of pages)
            fetch.mockResolvedValueOnce({ ok: true, json: async () => p });
        vi.stubGlobal("fetch", fetch);
        return fetch;
    };
    const posOf = (call: unknown[]) =>
        new URL(call[0] as string).searchParams.get("pos");

    it("follows Tenor's cursor from page to page, then stops", async () => {
        const fetch = answer(
            { results: [item("1")], next: "c2" },
            { results: [item("2")], next: "" },
        );
        expect((await fetchTenor("cat", 1)).hasNext).toBe(true);
        expect((await fetchTenor("cat", 2)).hasNext).toBe(false);
        expect(fetch.mock.calls.map(posOf)).toEqual([null, "c2"]);
        expect(await fetchTenor("cat", 3)).toEqual({
            items: [],
            hasNext: false,
        });
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("never uses one search's cursor for another", async () => {
        const fetch = answer(
            { results: [item("1")], next: "cats" },
            { results: [item("2")], next: "dogs" },
            { results: [item("3")], next: "" },
        );
        await fetchTenor("cat", 1);
        await fetchTenor("dog", 1);
        expect((await fetchTenor("cat", 2)).items).toEqual([]);
        await fetchTenor("dog", 2);
        expect(fetch.mock.calls.map(posOf)).toEqual([null, null, "dogs"]);
    });

    it("throws when Tenor refuses", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue({ ok: false, status: 403 }),
        );
        await expect(fetchTenor("cat", 1)).rejects.toThrow("403");
    });

    it("can be turned off, or given another key", async () => {
        expect(tenorEnabled()).toBe(true);
        config.value = { tenorApiKey: null };
        expect(tenorEnabled()).toBe(false);
        await expect(fetchTenor("cat", 1)).rejects.toThrow();
        config.value = { tenorApiKey: "mine" };
        const fetch = answer({ results: [] });
        await fetchTenor("cat", 1);
        expect(new URL(fetch.mock.calls[0][0]).searchParams.get("key")).toBe(
            "mine",
        );
    });
});
