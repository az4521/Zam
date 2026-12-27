import { describe, it, expect } from "vitest";
import { createPrefetcher, preloadUrlsFor } from "./gifPrefetch";

function clock(start = 0) {
    let t = start;
    return { now: () => t, advance: (ms: number) => (t += ms) };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("createPrefetcher", () => {
    it("runs the load once for repeated intent within the TTL", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        let calls = 0;
        const load = () => {
            calls++;
            return Promise.resolve("page");
        };
        p.start(load);
        p.start(load);
        p.start(load);
        await flush();
        expect(calls).toBe(1);
        expect(await p.claim()).toBe("page");
    });

    it("hands the value over once", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        p.start(() => Promise.resolve("page"));
        await flush();
        expect(await p.claim()).toBe("page");
        expect(p.claim()).toBeNull();
    });

    it("does not take a value older than the TTL", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        p.start(() => Promise.resolve("page"));
        await flush();
        c.advance(1001);
        expect(p.claim()).toBeNull();
    });

    it("loads again after the TTL has passed since the last start", async () => {
        const c = clock();
        const p = createPrefetcher<number>(1000, c.now);
        let n = 0;
        p.start(() => Promise.resolve(++n));
        await flush();
        await p.claim();
        c.advance(500);
        p.start(() => Promise.resolve(++n));
        expect(n).toBe(1); // still inside the window: no second load
        c.advance(600);
        p.start(() => Promise.resolve(++n));
        await flush();
        expect(await p.claim()).toBe(2);
    });

    it("lets a failed attempt be retried at once", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        p.start(() => Promise.reject(new Error("offline")));
        await flush();
        expect(p.claim()).toBeNull();
        p.start(() => Promise.resolve("page"));
        await flush();
        expect(await p.claim()).toBe("page");
    });

    it("lets a claim join a load still in flight, without a second load", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        let calls = 0;
        let finish: (v: string) => void = () => {};
        p.start(() => {
            calls++;
            return new Promise<string>((r) => (finish = r));
        });
        const joined = p.claim();
        expect(joined).not.toBeNull();
        expect(p.claim()).toBeNull(); // handed over once, even in flight
        finish("page");
        expect(await joined).toBe("page");
        expect(calls).toBe(1);
    });

    it("rejects a claimed in-flight load that then fails, so the caller can fall back", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        let fail: (e: Error) => void = () => {};
        p.start(() => new Promise<string>((_, rej) => (fail = rej)));
        const joined = p.claim();
        fail(new Error("offline"));
        await expect(joined).rejects.toThrow("offline");
    });

    it("does nothing until start is called", async () => {
        const p = createPrefetcher<string>(1000);
        await flush();
        expect(p.claim()).toBeNull();
    });
});

describe("preloadUrlsFor", () => {
    it("warms a still per tile, and a poster for video tiles", () => {
        const urls = preloadUrlsFor(
            [
                { previewUrl: "a.webp" },
                {
                    previewUrl: "b.webp",
                    previewVideoUrl: "b.mp4",
                    previewPosterUrl: "b.jpg",
                },
                { previewUrl: "c.webp", previewVideoUrl: "c.mp4" },
            ],
            10,
        );
        expect(urls).toEqual(["a.webp", "b.jpg"]);
    });

    it("stops at the limit and skips duplicates", () => {
        const items = [
            { previewUrl: "x" },
            { previewUrl: "x" },
            { previewUrl: "y" },
            { previewUrl: "z" },
        ];
        expect(preloadUrlsFor(items, 2)).toEqual(["x", "y"]);
    });
});
