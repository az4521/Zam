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
        expect(p.take()).toBe("page");
    });

    it("hands the value over once", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        p.start(() => Promise.resolve("page"));
        await flush();
        expect(p.take()).toBe("page");
        expect(p.take()).toBeNull();
    });

    it("does not take a value older than the TTL", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        p.start(() => Promise.resolve("page"));
        await flush();
        c.advance(1001);
        expect(p.take()).toBeNull();
    });

    it("loads again after the TTL has passed since the last start", async () => {
        const c = clock();
        const p = createPrefetcher<number>(1000, c.now);
        let n = 0;
        p.start(() => Promise.resolve(++n));
        await flush();
        p.take();
        c.advance(500);
        p.start(() => Promise.resolve(++n));
        expect(n).toBe(1); // still inside the window: no second load
        c.advance(600);
        p.start(() => Promise.resolve(++n));
        await flush();
        expect(p.take()).toBe(2);
    });

    it("lets a failed attempt be retried at once", async () => {
        const c = clock();
        const p = createPrefetcher<string>(1000, c.now);
        p.start(() => Promise.reject(new Error("offline")));
        await flush();
        expect(p.take()).toBeNull();
        p.start(() => Promise.resolve("page"));
        await flush();
        expect(p.take()).toBe("page");
    });

    it("does nothing until start is called", async () => {
        const p = createPrefetcher<string>(1000);
        await flush();
        expect(p.take()).toBeNull();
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
