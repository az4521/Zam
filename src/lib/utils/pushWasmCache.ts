/**
 * CacheStorage-backed, retryable loader for the crypto WASM used by the
 * headless push decryptor (Service Worker and Android hidden WebView).
 *
 * `@matrix-org/matrix-sdk-crypto-wasm`'s default `initAsync` calls bare
 * `fetch(url)` (which inside a Service Worker bypasses the SW's own `fetch`
 * listener and `CacheStorage`), and caches the rejected promise forever if
 * one attempt fails. This helper checks CacheStorage first, validates against
 * SPA-fallback HTML / non-200 responses, stores under `zam-crypto-wasm`, and
 * prunes older hashed WASM versions.
 */

export const CRYPTO_WASM_CACHE_NAME = "zam-crypto-wasm";
export const CRYPTO_WASM_PATH_RE = /\/matrix_sdk_crypto_wasm_bg\.[\w-]+\.wasm$/;

export interface FetchCryptoWasmDeps {
    caches?: CacheStorage | null;
    fetch?: typeof fetch;
}

function isHtmlResponse(res: Response): boolean {
    const ct = res.headers?.get("Content-Type") ?? "";
    return ct.trim().toLowerCase().startsWith("text/html");
}

function isValidWasmResponse(res: Response | null | undefined): boolean {
    if (!res) return false;
    if (res.status !== 200) return false;
    if (isHtmlResponse(res)) return false;
    return true;
}

function resolveCacheStorage(deps?: FetchCryptoWasmDeps): CacheStorage | null {
    if (deps && "caches" in deps) return deps.caches ?? null;
    try {
        return typeof caches !== "undefined" ? caches : null;
    } catch {
        return null;
    }
}

export async function fetchCryptoWasm(
    url: string,
    deps?: FetchCryptoWasmDeps,
): Promise<Response> {
    const cacheStorage = resolveCacheStorage(deps);
    if (cacheStorage) {
        try {
            const cached = await cacheStorage.match(url, { ignoreVary: true });
            if (cached && isValidWasmResponse(cached)) return cached;
        } catch {
            // Private mode or inaccessible CacheStorage: fall back to network.
        }
    }

    const doFetch = deps?.fetch ?? fetch;
    const res = await doFetch(url);
    if (!isValidWasmResponse(res)) {
        const status = res ? res.status : "no response";
        throw new Error(`crypto wasm fetch failed (${status})`);
    }

    if (cacheStorage) {
        try {
            const copy = res.clone();
            const cache = await cacheStorage.open(CRYPTO_WASM_CACHE_NAME);
            await cache.put(url, copy);
            const keys = await cache.keys();
            for (const req of keys) {
                const keyUrl = typeof req === "string" ? req : req.url;
                let pathname = keyUrl;
                try {
                    pathname = new URL(keyUrl, url).pathname;
                } catch {
                    // keep raw string
                }
                if (CRYPTO_WASM_PATH_RE.test(pathname) && keyUrl !== url) {
                    await cache.delete(req);
                }
            }
        } catch {
            // Best-effort caching; never fail the WASM load.
        }
    }

    return res;
}
