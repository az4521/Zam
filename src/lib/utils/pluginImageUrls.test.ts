import { describe, expect, it, vi } from "vitest";
import { PluginImageUrlCache, isPluginImageMxc } from "./pluginImageUrls";

function tracker() {
    const revoked: string[] = [];
    return { revoked, revoke: (url: string) => void revoked.push(url) };
}

describe("isPluginImageMxc", () => {
    it("accepts a server name and media id", () => {
        expect(isPluginImageMxc("mxc://matrix.org/abc123")).toBe(true);
    });

    it("rejects other schemes, extra path segments and non-strings", () => {
        expect(isPluginImageMxc("https://matrix.org/abc")).toBe(false);
        expect(isPluginImageMxc("mxc://matrix.org/a/b")).toBe(false);
        expect(isPluginImageMxc("mxc://matrix.org/")).toBe(false);
        expect(isPluginImageMxc(42)).toBe(false);
    });
});

describe("PluginImageUrlCache", () => {
    it("makes each key once and returns the same URL after", async () => {
        const cache = new PluginImageUrlCache(4, tracker().revoke);
        const make = vi.fn(async () => "blob:one");
        expect(await cache.get("mxc://s/a", make)).toBe("blob:one");
        expect(await cache.get("mxc://s/a", make)).toBe("blob:one");
        expect(make).toHaveBeenCalledTimes(1);
    });

    it("shares one in-flight fetch between concurrent callers", async () => {
        const cache = new PluginImageUrlCache(4, tracker().revoke);
        const make = vi.fn(async () => "blob:one");
        const [a, b] = await Promise.all([
            cache.get("mxc://s/a", make),
            cache.get("mxc://s/a", make),
        ]);
        expect(a).toBe("blob:one");
        expect(b).toBe("blob:one");
        expect(make).toHaveBeenCalledTimes(1);
    });

    it("keeps different mxc URIs apart", async () => {
        const cache = new PluginImageUrlCache(4, tracker().revoke);
        expect(await cache.get("mxc://s/a", async () => "blob:a")).toBe(
            "blob:a",
        );
        expect(await cache.get("mxc://s/b", async () => "blob:b")).toBe(
            "blob:b",
        );
        expect(cache.size).toBe(2);
    });

    it("evicts the least recently used settled entry and revokes its URL", async () => {
        const t = tracker();
        const cache = new PluginImageUrlCache(2, t.revoke);
        await cache.get("mxc://s/a", async () => "blob:a");
        await cache.get("mxc://s/b", async () => "blob:b");
        // Touch a, so b is now the least recently used.
        await cache.get("mxc://s/a", async () => "blob:never");
        await cache.get("mxc://s/c", async () => "blob:c");
        expect(t.revoked).toEqual(["blob:b"]);
        expect(cache.size).toBe(2);
    });

    it("does not remember a failed fetch, so the next call tries again", async () => {
        const cache = new PluginImageUrlCache(4, tracker().revoke);
        await expect(
            cache.get("mxc://s/a", async () => {
                throw new Error("offline");
            }),
        ).rejects.toThrow("offline");
        const make = vi.fn(async () => "blob:ok");
        expect(await cache.get("mxc://s/a", make)).toBe("blob:ok");
        expect(make).toHaveBeenCalledTimes(1);
    });

    it("does not remember a null result either", async () => {
        const cache = new PluginImageUrlCache(4, tracker().revoke);
        expect(await cache.get("mxc://s/a", async () => null)).toBeNull();
        expect(cache.size).toBe(0);
    });

    it("clear revokes every URL and forgets every entry", async () => {
        const t = tracker();
        const cache = new PluginImageUrlCache(4, t.revoke);
        await cache.get("mxc://s/a", async () => "blob:a");
        await cache.get("mxc://s/b", async () => "blob:b");
        cache.clear();
        expect(t.revoked.sort()).toEqual(["blob:a", "blob:b"]);
        expect(cache.size).toBe(0);
    });

    it("revokes a fetch that lands after clear instead of keeping it", async () => {
        const t = tracker();
        const cache = new PluginImageUrlCache(4, t.revoke);
        let finish: (url: string) => void = () => {};
        const pending = cache.get(
            "mxc://s/a",
            () => new Promise<string>((resolve) => (finish = resolve)),
        );
        cache.clear();
        finish("blob:late");
        expect(await pending).toBeNull();
        expect(t.revoked).toEqual(["blob:late"]);
        expect(cache.size).toBe(0);
    });
});
