import { describe, expect, it, vi } from "vitest";
import { withSyncPriorityFetch } from "$lib/utils/requestLanes";
import {
    createNativeApiFetch,
    goesNative,
    nativePriority,
    type NativeApiBridge,
} from "./nativeApiFetch";

const PAGE = "http://127.0.0.1:4100";
const SYNC =
    "https://hs.example/_matrix/client/unstable/org.matrix.simplified_msc3575/sync?pos=1";
const text = (s: string) => new TextEncoder().encode(s) as never;

function fakeBridge(over: Partial<NativeApiBridge> = {}) {
    const chunks = [text('{"a"'), text(":1}")];
    return {
        open: vi.fn(async () => ({
            ok: true,
            status: 200,
            statusText: "OK",
            headers: [
                ["content-type", "application/json"],
                ["content-encoding", "gzip"],
            ] as [string, string][],
        })),
        read: vi.fn(async () => ({ ok: true, data: chunks.shift() })),
        cancel: vi.fn(async () => {}),
        ...over,
    } satisfies NativeApiBridge;
}

describe("goesNative", () => {
    it("takes API calls to another origin and leaves the rest", () => {
        expect(goesNative(SYNC, { body: "{}" }, PAGE)).toBe(true);
        expect(goesNative(SYNC, {}, "https://hs.example")).toBe(false);
        expect(goesNative(SYNC, { keepalive: true }, PAGE)).toBe(false);
        expect(goesNative(SYNC, { body: new Blob() }, PAGE)).toBe(false);
        for (const path of [
            "/_matrix/client/v1/media/download/hs/id",
            "/_matrix/media/v3/upload",
            "/.well-known/matrix/client",
        ])
            expect(goesNative("https://hs.example" + path, {}, PAGE)).toBe(
                false,
            );
        expect(goesNative("nonsense", {}, PAGE)).toBe(false);
    });
});

describe("nativePriority", () => {
    it("gives Electron's name for a fetch priority", () => {
        expect(nativePriority("high")).toBe("highest");
        expect(nativePriority("low")).toBe("lowest");
        expect(nativePriority("auto")).toBe("medium");
        expect(nativePriority(undefined)).toBe("medium");
    });
});

describe("createNativeApiFetch", () => {
    it("is the ordinary fetch without a bridge", () => {
        const ordinary = vi.fn();
        expect(createNativeApiFetch(undefined, ordinary, PAGE)).toBe(ordinary);
    });

    it("sends the request through the bridge and streams the answer", async () => {
        const bridge = fakeBridge();
        const ordinary = vi.fn();
        const res = await createNativeApiFetch(
            bridge,
            ordinary,
            PAGE,
        )(SYNC, {
            method: "POST",
            body: '{"x":"é"}',
            headers: { Authorization: "Bearer t" },
        });
        expect(await res.json()).toEqual({ a: 1 });
        expect(res.headers.get("content-encoding")).toBeNull();
        expect(ordinary).not.toHaveBeenCalled();
        const sent = (
            vi.mocked(bridge.open).mock.calls as unknown[][]
        )[0][0] as {
            method: string;
            headers: [string, string][];
            body: Uint8Array;
        };
        expect(sent.method).toBe("POST");
        expect(new Headers(sent.headers).get("authorization")).toBe("Bearer t");
        expect(new TextDecoder().decode(sent.body)).toBe('{"x":"é"}');
    });

    it("sends sync at the highest priority", async () => {
        const bridge = fakeBridge();
        const f = withSyncPriorityFetch(
            createNativeApiFetch(bridge, vi.fn(), PAGE),
        );
        await f(SYNC);
        await f("https://hs.example/_matrix/client/v3/rooms/!r/messages?dir=b");
        expect(bridge.open).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({ priority: "highest" }),
        );
        expect(bridge.open).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ priority: "medium" }),
        );
    });

    it("aborts a request still waiting for its answer", async () => {
        const bridge = fakeBridge({ open: () => new Promise(() => {}) });
        const ac = new AbortController();
        const p = createNativeApiFetch(
            bridge,
            vi.fn(),
            PAGE,
        )(SYNC, { signal: ac.signal });
        ac.abort();
        await expect(p).rejects.toMatchObject({ name: "AbortError" });
        expect(bridge.cancel).toHaveBeenCalledOnce();
    });

    it("aborts a body that is still coming", async () => {
        const bridge = fakeBridge({ read: () => new Promise(() => {}) });
        const ac = new AbortController();
        const res = await createNativeApiFetch(
            bridge,
            vi.fn(),
            PAGE,
        )(SYNC, { signal: ac.signal });
        const body = res.text();
        ac.abort();
        await expect(body).rejects.toMatchObject({ name: "AbortError" });
        expect(bridge.cancel).toHaveBeenCalledOnce();
    });

    it("fails as fetch does when the network does", async () => {
        const bridge = fakeBridge({
            open: async () => ({ ok: false, error: "net::ERR_FAILED" }),
        });
        await expect(
            createNativeApiFetch(bridge, vi.fn(), PAGE)(SYNC),
        ).rejects.toBeInstanceOf(TypeError);
    });

    it("leaves a redirect to the browser", async () => {
        const followed = new Response("ok");
        const ordinary = vi.fn(async () => followed);
        const bridge = fakeBridge({
            open: async () => ({ ok: true, status: 307, redirect: "/x" }),
        });
        expect(await createNativeApiFetch(bridge, ordinary, PAGE)(SYNC)).toBe(
            followed,
        );
    });

    it("falls back rather than run into main's limit", async () => {
        const ordinary = vi.fn(async () => new Response("ok"));
        const f = createNativeApiFetch(
            fakeBridge({ open: () => new Promise(() => {}) }),
            ordinary,
            PAGE,
        );
        for (let i = 0; i < 48; i++) void f(SYNC);
        await f(SYNC);
        expect(ordinary).toHaveBeenCalledOnce();
    });
});
