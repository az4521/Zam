import { describe, it, expect, vi } from "vitest";
import {
    createRequestLimiter,
    currentHomeserverProtocol,
    homeserverMediaLimit,
    homeserverProtocol,
    isSyncRequestUrl,
    mediaLimitForProtocol,
    requestUrlOf,
    withSyncPriority,
    withSyncPriorityFetch,
} from "./requestLanes";

const HS = "https://matrix.example.org";

function deferred<T = void>() {
    let resolve!: (v: T) => void;
    const promise = new Promise<T>((r) => (resolve = r));
    return { promise, resolve };
}

const flush = () => new Promise<void>((r) => setTimeout(r, 0));

describe("isSyncRequestUrl", () => {
    it("matches classic and sliding sync endpoints", () => {
        expect(isSyncRequestUrl(`${HS}/_matrix/client/v3/sync`)).toBe(true);
        expect(isSyncRequestUrl(`${HS}/_matrix/client/r0/sync`)).toBe(true);
        expect(
            isSyncRequestUrl(
                `${HS}/_matrix/client/unstable/org.matrix.simplified_msc3575/sync`,
            ),
        ).toBe(true);
    });

    it("ignores the query string", () => {
        expect(
            isSyncRequestUrl(`${HS}/_matrix/client/v3/sync?timeout=30000`),
        ).toBe(true);
    });

    it("works under a base path", () => {
        expect(
            isSyncRequestUrl(
                "https://example.org/matrix/_matrix/client/v3/sync",
            ),
        ).toBe(true);
    });

    it("rejects look-alike and other endpoints", () => {
        expect(isSyncRequestUrl(`${HS}/_matrix/client/v3/sync_something`)).toBe(
            false,
        );
        expect(isSyncRequestUrl(`${HS}/_matrix/client/v3/keys/query`)).toBe(
            false,
        );
        expect(
            isSyncRequestUrl(`${HS}/_matrix/client/v1/media/download/a/b`),
        ).toBe(false);
        expect(isSyncRequestUrl(`${HS}/_matrix/client/v3/sync/x`)).toBe(false);
    });
});

describe("withSyncPriority", () => {
    it("marks sync requests high and keeps the rest of the init", () => {
        const init = { method: "POST", headers: { a: "b" } };
        const out = withSyncPriority(
            `${HS}/_matrix/client/unstable/org.matrix.simplified_msc3575/sync`,
            init,
        ) as RequestInit & { priority?: string };
        expect(out.priority).toBe("high");
        expect(out.method).toBe("POST");
        expect(out.headers).toEqual({ a: "b" });
    });

    it("creates an init for a sync request with no init", () => {
        const out = withSyncPriority(`${HS}/_matrix/client/v3/sync`) as {
            priority?: string;
        };
        expect(out.priority).toBe("high");
    });

    it("leaves non-sync requests untouched", () => {
        const init = { method: "GET" };
        expect(
            withSyncPriority(`${HS}/_matrix/client/v3/keys/query`, init),
        ).toBe(init);
        expect(withSyncPriority(`${HS}/x`)).toBeUndefined();
    });

    it("keeps an explicit priority on a non-sync request", () => {
        const init = { priority: "low" } as RequestInit;
        const out = withSyncPriority(`${HS}/media`, init) as {
            priority?: string;
        };
        expect(out.priority).toBe("low");
    });
});

describe("withSyncPriorityFetch", () => {
    it("marks sync for string, URL and Request inputs and leaves others alone", async () => {
        const seen: unknown[] = [];
        const inner = (async (input: RequestInfo | URL, init?: RequestInit) => {
            seen.push([
                requestUrlOf(input),
                (init as { priority?: string } | undefined)?.priority,
            ]);
            return new Response(null);
        }) as typeof fetch;
        const wrapped = withSyncPriorityFetch(inner);
        await wrapped(`${HS}/_matrix/client/v3/sync`);
        await wrapped(new URL(`${HS}/_matrix/client/v3/sync`));
        await wrapped(new Request(`${HS}/_matrix/client/v3/sync`));
        await wrapped(`${HS}/_matrix/client/v1/media/download/a/b`);
        expect(seen).toEqual([
            [`${HS}/_matrix/client/v3/sync`, "high"],
            [`${HS}/_matrix/client/v3/sync`, "high"],
            [`${HS}/_matrix/client/v3/sync`, "high"],
            [`${HS}/_matrix/client/v1/media/download/a/b`, undefined],
        ]);
    });
});

describe("mediaLimitForProtocol", () => {
    it("allows two on HTTP/1.x", () => {
        expect(mediaLimitForProtocol("http/1.1")).toBe(2);
        expect(mediaLimitForProtocol("http/1.0")).toBe(2);
    });

    it("allows three when the protocol is unknown", () => {
        expect(mediaLimitForProtocol("")).toBe(3);
        expect(mediaLimitForProtocol(undefined)).toBe(3);
        expect(mediaLimitForProtocol("something-odd")).toBe(3);
    });

    it("allows six on HTTP/2 and HTTP/3", () => {
        expect(mediaLimitForProtocol("h2")).toBe(6);
        expect(mediaLimitForProtocol("h3")).toBe(6);
        expect(mediaLimitForProtocol("h3-29")).toBe(6);
        expect(mediaLimitForProtocol("H2")).toBe(6);
    });
});

describe("homeserverProtocol", () => {
    it("uses the latest non-empty protocol under the origin", () => {
        const entries = [
            {
                name: `${HS}/_matrix/client/v3/sync`,
                nextHopProtocol: "http/1.1",
            },
            { name: `${HS}/_matrix/media/x`, nextHopProtocol: "h2" },
            { name: `${HS}/_matrix/media/y`, nextHopProtocol: "" },
        ];
        expect(homeserverProtocol(entries, HS)).toBe("h2");
    });

    it("ignores other origins, including look-alike hosts and ports", () => {
        const entries = [
            { name: "https://cdn.example.net/a.png", nextHopProtocol: "h3" },
            { name: `${HS}.evil.test/a.png`, nextHopProtocol: "h3" },
            { name: `${HS}:8443/a.png`, nextHopProtocol: "h3" },
            { name: `${HS}/a.png`, nextHopProtocol: "http/1.1" },
        ];
        expect(homeserverProtocol(entries, HS)).toBe("http/1.1");
    });

    it("is undefined when no entry names a protocol", () => {
        expect(homeserverProtocol([], HS)).toBeUndefined();
        expect(
            homeserverProtocol([{ name: `${HS}/a`, nextHopProtocol: "" }], HS),
        ).toBeUndefined();
    });
});

describe("homeserverMediaLimit", () => {
    it("falls back to three when no entry for the origin is known", () => {
        expect(homeserverMediaLimit("https://no-such-origin.test")).toBe(3);
    });
});

describe("currentHomeserverProtocol caching", () => {
    it("does not cache an empty protocol and picks up a later real one", () => {
        const origin = "https://cache-empty.test";
        const spy = vi.spyOn(performance, "getEntriesByType");
        try {
            spy.mockReturnValueOnce([
                { name: `${origin}/a`, nextHopProtocol: "" },
            ] as unknown as PerformanceEntryList);
            expect(currentHomeserverProtocol(origin)).toBeUndefined();

            spy.mockReturnValueOnce([
                { name: `${origin}/b`, nextHopProtocol: "h2" },
            ] as unknown as PerformanceEntryList);
            expect(currentHomeserverProtocol(origin)).toBe("h2");

            // Once a real value is cached, later reads do not consult performance.
            spy.mockReset();
            expect(currentHomeserverProtocol(origin)).toBe("h2");
            expect(spy).not.toHaveBeenCalled();
        } finally {
            spy.mockRestore();
        }
    });
});

describe("createRequestLimiter", () => {
    it("never runs more than the limit at once and runs FIFO", async () => {
        const lim = createRequestLimiter(() => 2);
        const order: number[] = [];
        let peak = 0;
        const gates = [1, 2, 3, 4].map(() => deferred());
        const all = gates.map((g, i) =>
            lim.run(async () => {
                order.push(i + 1);
                peak = Math.max(peak, lim.active);
                await g.promise;
                return i + 1;
            }),
        );
        await flush();
        expect(order).toEqual([1, 2]);
        expect(lim.active).toBe(2);
        expect(lim.waiting).toBe(2);
        gates[0].resolve();
        await flush();
        expect(order).toEqual([1, 2, 3]);
        gates[1].resolve();
        gates[2].resolve();
        await flush();
        expect(order).toEqual([1, 2, 3, 4]);
        gates[3].resolve();
        await expect(Promise.all(all)).resolves.toEqual([1, 2, 3, 4]);
        expect(order).toEqual([1, 2, 3, 4]);
        expect(peak).toBe(2);
        expect(lim.active).toBe(0);
    });

    it("serves an urgent waiter first, on a slot past the limit", async () => {
        const lim = createRequestLimiter(() => 2);
        const order: string[] = [];
        const gates = new Map<string, ReturnType<typeof deferred<void>>>();
        let urgent = "";
        const add = (name: string) => {
            const gate = deferred();
            gates.set(name, gate);
            return lim.run(
                async () => {
                    order.push(name);
                    await gate.promise;
                },
                undefined,
                () => urgent === name,
            );
        };
        const all = ["a", "b", "c", "d"].map(add);
        await flush();
        expect(order).toEqual(["a", "b"]);

        // Already queued when it becomes urgent.
        urgent = "d";
        lim.recheck();
        await flush();
        expect(order).toEqual(["a", "b", "d"]);
        expect(lim.active).toBe(3);

        // The extra slot goes back: a normal waiter still needs a free one.
        gates.get("d")!.resolve();
        await flush();
        expect(order).toEqual(["a", "b", "d"]);

        // Urgent on arrival, ahead of the one already waiting.
        urgent = "e";
        all.push(add("e"));
        await flush();
        expect(order).toEqual(["a", "b", "d", "e"]);

        // A second urgent one does not go further past the limit.
        urgent = "f";
        all.push(add("f"));
        await flush();
        expect(lim.active).toBe(3);
        gates.get("a")!.resolve();
        await flush();
        expect(order).toEqual(["a", "b", "d", "e", "f"]);

        for (const g of gates.values()) g.resolve();
        await Promise.all(all);
        expect(order).toEqual(["a", "b", "d", "e", "f", "c"]);
        expect(lim.active).toBe(0);
    });

    it("frees the slot when fn throws", async () => {
        const lim = createRequestLimiter(() => 1);
        await expect(
            lim.run(() => Promise.reject(new Error("boom"))),
        ).rejects.toThrow("boom");
        await expect(lim.run(async () => 7)).resolves.toBe(7);
        expect(lim.active).toBe(0);
    });

    it("removes an aborted waiter from the queue and rejects with the reason", async () => {
        const lim = createRequestLimiter(() => 1);
        let finish!: () => void;
        const holder = lim.run(() => new Promise<void>((r) => (finish = r)));
        const ac = new AbortController();
        const reason = new Error("gone");
        const waiting = lim.run(async () => "never", ac.signal);
        expect(lim.waiting).toBe(1);
        ac.abort(reason);
        await expect(waiting).rejects.toBe(reason);
        expect(lim.waiting).toBe(0);
        finish();
        await holder;
        expect(lim.active).toBe(0);
    });

    it("rejects with an AbortError when the signal has no reason", async () => {
        const lim = createRequestLimiter(() => 1);
        const ac = new AbortController();
        ac.abort();
        await expect(lim.run(async () => 1, ac.signal)).rejects.toMatchObject({
            name: "AbortError",
        });
        expect(lim.active).toBe(0);
    });

    it("an abort after a slot is granted does not affect the running task", async () => {
        const lim = createRequestLimiter(() => 1);
        const ac = new AbortController();
        const run = vi.fn(async () => "ok");
        const p = lim.run(run, ac.signal);
        ac.abort();
        await expect(p).resolves.toBe("ok");
        expect(lim.active).toBe(0);
    });

    it("reads the limit on every acquire", async () => {
        let limit = 1;
        const lim = createRequestLimiter(() => limit);
        const gate = deferred<string>();
        const first = lim.run(() => gate.promise);
        limit = 3;
        const second = lim.run(async () => "b");
        const third = lim.run(async () => "c");
        expect(lim.active).toBe(3);
        expect(lim.waiting).toBe(0);
        gate.resolve("a");
        await expect(first).resolves.toBe("a");
        await expect(second).resolves.toBe("b");
        await expect(third).resolves.toBe("c");
    });
});
