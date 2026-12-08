import { describe, it, expect, vi } from "vitest";
import { createYoutubeMetaResolver } from "./youtubeMeta";

const ID = "jNQXAC9IVRw";

describe("createYoutubeMetaResolver", () => {
    it("resolves via oEmbed, caches hits, and evicts oldest LRU entry", async () => {
        let count = 0;
        const fetchOembed = vi.fn(async (url: string) => {
            count++;
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    title: `Video ${count} (${url.slice(-11)})`,
                    author_name: "Alice",
                }),
            };
        });
        const resolver = createYoutubeMetaResolver({
            fetchOembed,
            maxEntries: 2,
        });

        const r1 = await resolver.resolve("id000000001");
        expect(r1).toEqual({
            meta: { title: "Video 1 (id000000001)", author: "Alice" },
            transientFailure: false,
        });
        expect(resolver.peek("id000000001")).toEqual({
            hit: true,
            meta: { title: "Video 1 (id000000001)", author: "Alice" },
        });

        await resolver.resolve("id000000002");
        // Touch id1 via peek so id2 becomes the oldest
        expect(resolver.peek("id000000001").hit).toBe(true);
        await resolver.resolve("id000000003");

        expect(resolver.peek("id000000002")).toEqual({ hit: false });
        expect(resolver.peek("id000000001").hit).toBe(true);
        expect(resolver.peek("id000000003").hit).toBe(true);
        expect(fetchOembed).toHaveBeenCalledTimes(3);
    });

    it("falls back to device page fetch when oEmbed returns 401", async () => {
        const fetchOembed = vi.fn(async () => ({
            ok: false,
            status: 401,
            json: async () => ({}),
        }));
        const fetchPage = vi.fn(
            async () =>
                `<html><head><meta property="og:title" content="Embed Disabled Clip"><span itemprop="author"><link itemprop="name" content="Bob"></span></head></html>`,
        );
        const fetchHomeserver = vi.fn(async () => ({ title: "HS Title" }));
        const resolver = createYoutubeMetaResolver({
            fetchOembed,
            fetchPage,
            fetchHomeserver,
        });

        const res = await resolver.resolve(ID);
        expect(res).toEqual({
            meta: { title: "Embed Disabled Clip", author: "Bob" },
            transientFailure: false,
        });
        expect(fetchPage).toHaveBeenCalledTimes(1);
        expect(fetchHomeserver).not.toHaveBeenCalled();
        expect(resolver.peek(ID)).toEqual({
            hit: true,
            meta: { title: "Embed Disabled Clip", author: "Bob" },
        });
    });

    it("falls back to bundledTitle when oEmbed fails and no fetchPage is available, skipping homeserver", async () => {
        const fetchOembed = vi.fn(async () => ({
            ok: false,
            status: 401,
            json: async () => ({}),
        }));
        const fetchHomeserver = vi.fn(async () => ({ title: "HS Title" }));
        const resolver = createYoutubeMetaResolver({
            fetchOembed,
            fetchPage: null,
            fetchHomeserver,
        });

        const res = await resolver.resolve(ID, {
            bundledTitle: "Bundled Title - YouTube",
        });
        expect(res).toEqual({
            meta: { title: "Bundled Title", author: null },
            transientFailure: false,
        });
        expect(fetchHomeserver).not.toHaveBeenCalled();
    });

    it("falls back to homeserver preview when oEmbed fails and no page/bundled title is present", async () => {
        const fetchOembed = vi.fn(async () => ({
            ok: false,
            status: 401,
            json: async () => ({}),
        }));
        const fetchHomeserver = vi.fn(async () => ({
            title: "Homeserver Clip - YouTube",
        }));
        const resolver = createYoutubeMetaResolver({
            fetchOembed,
            fetchPage: null,
            fetchHomeserver,
        });

        const res = await resolver.resolve(ID);
        expect(res).toEqual({
            meta: { title: "Homeserver Clip", author: null },
            transientFailure: false,
        });
        expect(fetchHomeserver).toHaveBeenCalledTimes(1);
        expect(resolver.peek(ID)).toEqual({
            hit: true,
            meta: { title: "Homeserver Clip", author: null },
        });
    });

    it("does not cache transient failures (network error, 429, 500) and succeeds on retry", async () => {
        const failures: Array<
            () => Promise<
                | never
                | { ok: false; status: number; json: () => Promise<unknown> }
            >
        > = [
            async () => {
                throw new Error("network down");
            },
            async () => ({ ok: false, status: 429, json: async () => ({}) }),
            async () => ({ ok: false, status: 500, json: async () => ({}) }),
        ];

        for (const fail of failures) {
            let attempt = 0;
            const fetchOembed = vi.fn(async () => {
                attempt++;
                if (attempt === 1) return fail();
                return {
                    ok: true,
                    status: 200,
                    json: async () => ({
                        title: "Recovered",
                        author_name: "Alice",
                    }),
                };
            });
            const resolver = createYoutubeMetaResolver({ fetchOembed });

            const first = await resolver.resolve(ID);
            expect(first).toEqual({ meta: null, transientFailure: true });
            expect(resolver.peek(ID)).toEqual({ hit: false });

            const second = await resolver.resolve(ID);
            expect(second).toEqual({
                meta: { title: "Recovered", author: "Alice" },
                transientFailure: false,
            });
        }
    });

    it("caches definitive 404 misses only for notFoundTtlMs, then retries", async () => {
        let clock = 1000;
        let found = false;
        const fetchOembed = vi.fn(async () => {
            if (!found) {
                return { ok: false, status: 404, json: async () => ({}) };
            }
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    title: "Now Available",
                    author_name: "A",
                }),
            };
        });
        const resolver = createYoutubeMetaResolver({
            fetchOembed,
            now: () => clock,
            notFoundTtlMs: 5000,
        });

        const first = await resolver.resolve(ID);
        expect(first).toEqual({ meta: null, transientFailure: false });
        expect(resolver.peek(ID)).toEqual({ hit: true, meta: null });

        // Within TTL, cached null is returned without calling oEmbed again
        clock = 4000;
        const duringTtl = await resolver.resolve(ID);
        expect(duringTtl).toEqual({ meta: null, transientFailure: false });
        expect(fetchOembed).toHaveBeenCalledTimes(1);

        // Past TTL, expired miss is evicted and retried
        clock = 6000;
        found = true;
        expect(resolver.peek(ID)).toEqual({ hit: false });
        const afterTtl = await resolver.resolve(ID);
        expect(afterTtl).toEqual({
            meta: { title: "Now Available", author: "A" },
            transientFailure: false,
        });
        expect(fetchOembed).toHaveBeenCalledTimes(2);
    });

    it("never caches when the signal is aborted", async () => {
        const ac = new AbortController();
        const fetchOembed = vi.fn(async () => {
            ac.abort();
            throw new DOMException("Aborted", "AbortError");
        });
        const resolver = createYoutubeMetaResolver({ fetchOembed });

        const res = await resolver.resolve(ID, { signal: ac.signal });
        expect(res).toEqual({ meta: null, transientFailure: false });
        expect(resolver.peek(ID)).toEqual({ hit: false });
    });
});
