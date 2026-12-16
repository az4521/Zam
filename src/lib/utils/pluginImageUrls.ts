/**
 * A bounded cache of object URLs for plugin images (`zam.matrix.getImageUrl`),
 * keyed by mxc URI. Entries are settled URLs only: a pending fetch is never
 * evicted, a failed fetch is not remembered (so a later call tries again), and
 * every URL this cache drops is revoked. Pure on purpose: the fetch and the
 * revoke are injected, so the eviction rules can be tested without a browser.
 */

export const PLUGIN_IMAGE_CACHE_MAX = 128;

const MXC_PATTERN = /^mxc:\/\/[^/\s]+\/[^/\s]+$/;

/** True for a well-formed `mxc://server/media-id` URI. */
export function isPluginImageMxc(mxc: unknown): mxc is string {
    return typeof mxc === "string" && MXC_PATTERN.test(mxc);
}

export class PluginImageUrlCache {
    /** Every entry, settled or pending, in least-recently-used order. */
    private entries = new Map<string, Promise<string | null>>();
    /** The URL of each settled entry that produced one. */
    private urls = new Map<string, string>();
    /** Keys whose fetch has settled. */
    private settled = new Set<string>();
    /** Bumped by clear(), so a fetch that lands afterwards is discarded. */
    private generation = 0;

    constructor(
        private readonly max: number,
        private readonly revoke: (url: string) => void = (url) =>
            URL.revokeObjectURL(url),
    ) {}

    get size(): number {
        return this.entries.size;
    }

    /**
     * The URL for `key`, made with `make` when absent. A null result or a
     * rejection is not kept, so the next call makes it again.
     */
    get(
        key: string,
        make: () => Promise<string | null>,
    ): Promise<string | null> {
        const hit = this.entries.get(key);
        if (hit) {
            this.entries.delete(key); // refresh LRU position
            this.entries.set(key, hit);
            return hit;
        }
        const generation = this.generation;
        const pending: Promise<string | null> = make().then(
            (url) => {
                if (generation !== this.generation) {
                    // Cleared while fetching: the URL belongs to a session that
                    // is gone, so it must not be kept or handed out.
                    if (url) this.revoke(url);
                    return null;
                }
                if (this.entries.get(key) !== pending) return url;
                if (url) {
                    this.urls.set(key, url);
                    this.settled.add(key);
                    this.evict(key);
                } else {
                    this.entries.delete(key);
                }
                return url;
            },
            (err: unknown) => {
                if (this.entries.get(key) === pending) {
                    this.entries.delete(key);
                }
                throw err;
            },
        );
        this.entries.set(key, pending);
        return pending;
    }

    /** Revoke every URL and forget every entry (account switch, sign-out). */
    clear(): void {
        this.generation += 1;
        for (const url of this.urls.values()) this.revoke(url);
        this.urls.clear();
        this.settled.clear();
        this.entries.clear();
    }

    private evict(spare: string): void {
        if (this.entries.size <= this.max) return;
        for (const key of [...this.entries.keys()]) {
            if (this.entries.size <= this.max) break;
            if (key === spare) continue;
            // A pending fetch is still on its way to a caller: keep it.
            if (!this.settled.has(key)) continue;
            const url = this.urls.get(key);
            this.entries.delete(key);
            this.urls.delete(key);
            this.settled.delete(key);
            if (url) this.revoke(url);
        }
    }
}
