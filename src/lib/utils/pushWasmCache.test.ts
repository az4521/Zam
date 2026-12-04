import { describe, it, expect, vi } from "vitest";
import { CRYPTO_WASM_CACHE_NAME, fetchCryptoWasm } from "./pushWasmCache";

const WASM_URL =
    "https://example.org/_app/immutable/assets/matrix_sdk_crypto_wasm_bg.AbCd1234.wasm";
const OLD_WASM_URL =
    "https://example.org/_app/immutable/assets/matrix_sdk_crypto_wasm_bg.OldHash99.wasm";

function makeFakeCaches(
    initial: Record<string, Map<string, Response>> = {},
): CacheStorage {
    const stores = new Map<string, Map<string, Response>>();
    for (const [name, entries] of Object.entries(initial)) {
        stores.set(name, new Map(entries));
    }
    const ensure = (name: string) => {
        let m = stores.get(name);
        if (!m) {
            m = new Map();
            stores.set(name, m);
        }
        return m;
    };
    return {
        open: async (name: string) => {
            const m = ensure(name);
            return {
                match: async (req: RequestInfo | URL) =>
                    m.get(typeof req === "string" ? req : String(req)),
                put: async (req: RequestInfo | URL, res: Response) => {
                    m.set(typeof req === "string" ? req : String(req), res);
                },
                delete: async (req: RequestInfo | URL) =>
                    m.delete(
                        typeof req === "string"
                            ? req
                            : ((req as Request).url ?? String(req)),
                    ),
                keys: async () =>
                    Array.from(m.keys()).map((u) => ({ url: u }) as Request),
            } as unknown as Cache;
        },
        match: async (req: RequestInfo | URL) => {
            const u = typeof req === "string" ? req : String(req);
            for (const m of stores.values()) {
                const hit = m.get(u);
                if (hit) return hit;
            }
            return undefined;
        },
    } as unknown as CacheStorage;
}

describe("fetchCryptoWasm", () => {
    it("returns a valid cached response without fetching from the network", async () => {
        const cached = new Response(new Uint8Array([0, 97, 115, 109]), {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
        });
        const caches = makeFakeCaches({
            "zam-shell-1.0.0": new Map([[WASM_URL, cached]]),
        });
        const fetchSpy = vi.fn();

        const res = await fetchCryptoWasm(WASM_URL, {
            caches,
            fetch: fetchSpy as unknown as typeof fetch,
        });

        expect(res).toBe(cached);
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("ignores a poisoned HTML cached response and refetches from the network", async () => {
        const poisoned = new Response("<!doctype html>", {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
        });
        const fresh = new Response(new Uint8Array([0, 97, 115, 109]), {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
        });
        const caches = makeFakeCaches({
            [CRYPTO_WASM_CACHE_NAME]: new Map([[WASM_URL, poisoned]]),
        });
        const fetchSpy = vi.fn(async () => fresh);

        const res = await fetchCryptoWasm(WASM_URL, {
            caches,
            fetch: fetchSpy as unknown as typeof fetch,
        });

        expect(res).toBe(fresh);
        expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it("caches a fetched WASM response and prunes older hashed WASM entries", async () => {
        const oldRes = new Response(new Uint8Array([1, 2]), {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
        });
        const otherFileUrl = "https://example.org/other.wasm";
        const otherRes = new Response(new Uint8Array([3, 4]), {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
        });
        const caches = makeFakeCaches({
            [CRYPTO_WASM_CACHE_NAME]: new Map([
                [OLD_WASM_URL, oldRes],
                [otherFileUrl, otherRes],
            ]),
        });
        const fresh = new Response(new Uint8Array([0, 97, 115, 109]), {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
        });
        const fetchSpy = vi.fn(async () => fresh);

        const res = await fetchCryptoWasm(WASM_URL, {
            caches,
            fetch: fetchSpy as unknown as typeof fetch,
        });

        expect(res).toBe(fresh);
        const cache = await caches.open(CRYPTO_WASM_CACHE_NAME);
        expect(await cache.match(WASM_URL)).toBeDefined();
        expect(await cache.match(OLD_WASM_URL)).toBeUndefined();
        expect(await cache.match(otherFileUrl)).toBeDefined();
    });

    it("throws on HTTP 404 or HTML network responses without caching them", async () => {
        const caches = makeFakeCaches();
        const notFound = vi.fn(
            async () => new Response("not found", { status: 404 }),
        );
        await expect(
            fetchCryptoWasm(WASM_URL, {
                caches,
                fetch: notFound as unknown as typeof fetch,
            }),
        ).rejects.toThrow("404");

        const htmlRes = vi.fn(
            async () =>
                new Response("<html></html>", {
                    status: 200,
                    headers: { "Content-Type": "text/html" },
                }),
        );
        await expect(
            fetchCryptoWasm(WASM_URL, {
                caches,
                fetch: htmlRes as unknown as typeof fetch,
            }),
        ).rejects.toThrow("200");

        const cache = await caches.open(CRYPTO_WASM_CACHE_NAME);
        expect((await cache.keys()).length).toBe(0);
    });

    it("falls back cleanly to network when caches is missing or throws", async () => {
        const fresh = new Response(new Uint8Array([0, 97, 115, 109]), {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
        });
        const fetchSpy = vi.fn(async () => fresh);

        const resNoCache = await fetchCryptoWasm(WASM_URL, {
            caches: null,
            fetch: fetchSpy as unknown as typeof fetch,
        });
        expect(resNoCache).toBe(fresh);

        const throwingCaches = {
            match: async () => {
                throw new Error("SecurityError");
            },
            open: async () => {
                throw new Error("SecurityError");
            },
        } as unknown as CacheStorage;
        const fresh2 = new Response(new Uint8Array([0, 97, 115, 109]), {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
        });
        const fetchSpy2 = vi.fn(async () => fresh2);
        const resThrowing = await fetchCryptoWasm(WASM_URL, {
            caches: throwingCaches,
            fetch: fetchSpy2 as unknown as typeof fetch,
        });
        expect(resThrowing).toBe(fresh2);
    });
});
