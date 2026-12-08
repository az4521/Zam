import {
    parseOembedTitle,
    parseYoutubeHtmlMeta,
    youtubeMetaFromTitle,
    youtubeOembedUrl,
    youtubeWatchUrl,
    type YoutubeOembedMeta,
} from "./youtube";

export interface YoutubeOembedResponse {
    ok: boolean;
    status?: number;
    json: () => Promise<unknown>;
}

export interface YoutubeMetaDeps {
    fetchOembed: (
        oembedUrl: string,
        signal?: AbortSignal,
    ) => Promise<YoutubeOembedResponse>;
    fetchPage?: ((watchUrl: string) => Promise<string | null>) | null;
    fetchHomeserver?: (
        watchUrl: string,
        signal?: AbortSignal,
    ) => Promise<{ title?: string | null } | null>;
    now?: () => number;
    maxEntries?: number;
    notFoundTtlMs?: number;
}

export type YoutubeMetaPeekResult =
    { hit: true; meta: YoutubeOembedMeta | null } | { hit: false };

export interface YoutubeMetaResolveResult {
    meta: YoutubeOembedMeta | null;
    transientFailure: boolean;
}

interface CacheEntry {
    meta: YoutubeOembedMeta | null;
    expiresAt: number | null;
}

const DEFAULT_MAX_ENTRIES = 1000;
const DEFAULT_NOT_FOUND_TTL_MS = 5 * 60_000;

/**
 * Resolves YouTube video metadata (title + channel author) with an oEmbed-first
 * fallback chain (device page fetch -> bundled preview title -> homeserver
 * /preview_url) and an LRU cache that avoids poisoning on transient failures.
 */
export function createYoutubeMetaResolver(deps: YoutubeMetaDeps) {
    const now = deps.now ?? (() => Date.now());
    const maxEntries = deps.maxEntries ?? DEFAULT_MAX_ENTRIES;
    const notFoundTtlMs = deps.notFoundTtlMs ?? DEFAULT_NOT_FOUND_TTL_MS;
    const cache = new Map<string, CacheEntry>();

    function remember(id: string, entry: CacheEntry) {
        cache.delete(id);
        if (cache.size >= maxEntries) {
            const oldest = cache.keys().next().value;
            if (oldest !== undefined) cache.delete(oldest);
        }
        cache.set(id, entry);
    }

    function peek(id: string): YoutubeMetaPeekResult {
        const entry = cache.get(id);
        if (!entry) return { hit: false };
        if (entry.expiresAt !== null && now() >= entry.expiresAt) {
            cache.delete(id);
            return { hit: false };
        }
        cache.delete(id);
        cache.set(id, entry);
        return { hit: true, meta: entry.meta };
    }

    async function resolve(
        id: string,
        opts?: { bundledTitle?: string | null; signal?: AbortSignal },
    ): Promise<YoutubeMetaResolveResult> {
        const cached = peek(id);
        if (cached.hit) return { meta: cached.meta, transientFailure: false };

        const signal = opts?.signal;
        const watchUrl = youtubeWatchUrl(id);
        const oembedUrl = youtubeOembedUrl(watchUrl);

        let oembedNotFound = false;
        let oembedTransient = false;

        try {
            const res = await deps.fetchOembed(oembedUrl, signal);
            if (signal?.aborted) return { meta: null, transientFailure: false };
            if (res.ok) {
                try {
                    const meta = parseOembedTitle(await res.json());
                    if (signal?.aborted)
                        return { meta: null, transientFailure: false };
                    if (meta) {
                        remember(id, { meta, expiresAt: null });
                        return { meta, transientFailure: false };
                    }
                } catch {
                    if (signal?.aborted)
                        return { meta: null, transientFailure: false };
                    oembedTransient = true;
                }
            } else {
                const status = typeof res.status === "number" ? res.status : 0;
                oembedNotFound = status === 404;
                oembedTransient =
                    status === 0 || status === 429 || status >= 500;
            }
        } catch {
            if (signal?.aborted) return { meta: null, transientFailure: false };
            oembedTransient = true;
        }

        if (deps.fetchPage && !signal?.aborted) {
            const html = await deps.fetchPage(watchUrl).catch(() => null);
            if (signal?.aborted) return { meta: null, transientFailure: false };
            if (html) {
                const pageMeta = parseYoutubeHtmlMeta(html);
                if (pageMeta) {
                    remember(id, { meta: pageMeta, expiresAt: null });
                    return { meta: pageMeta, transientFailure: false };
                }
            }
        }

        const bundledMeta = youtubeMetaFromTitle(opts?.bundledTitle);
        if (bundledMeta) {
            return { meta: bundledMeta, transientFailure: oembedTransient };
        }

        if (deps.fetchHomeserver && !signal?.aborted) {
            const hs = await deps
                .fetchHomeserver(watchUrl, signal)
                .catch(() => null);
            if (signal?.aborted) return { meta: null, transientFailure: false };
            const hsMeta = youtubeMetaFromTitle(hs?.title);
            if (hsMeta) {
                if (!oembedTransient) {
                    remember(id, { meta: hsMeta, expiresAt: null });
                }
                return { meta: hsMeta, transientFailure: oembedTransient };
            }
        }

        if (oembedNotFound && !oembedTransient) {
            remember(id, {
                meta: null,
                expiresAt: now() + notFoundTtlMs,
            });
            return { meta: null, transientFailure: false };
        }

        return { meta: null, transientFailure: true };
    }

    return { peek, resolve };
}

export type YoutubeMetaResolver = ReturnType<typeof createYoutubeMetaResolver>;
