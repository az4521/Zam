import { describe, it, expect, vi, afterEach } from "vitest";
import { createPluginFetch, fetchAvailable } from "./pluginFetch";

const enc = (s: string) => new TextEncoder().encode(s);
type Answer = {
    status?: number;
    headers?: [string, string][];
    redirect?: string;
    chunks?: string[];
};

/** A bridge that gives these answers in order. */
function desktop(...answers: Answer[]) {
    const bodies = new Map<number, string[]>();
    const b = {
        open: vi.fn(async (req: { id: number }) => {
            const a = answers.shift();
            if (!a) return { ok: false, error: "net::ERR_FAILED" };
            bodies.set(req.id, [...(a.chunks ?? [])]);
            return {
                ok: true,
                status: a.status ?? 200,
                statusText: "",
                headers: a.headers ?? [],
                redirect: a.redirect,
            };
        }),
        read: vi.fn(async (id: number) => {
            const c = bodies.get(id)?.shift();
            return c === undefined ? { ok: true } : { ok: true, data: enc(c) };
        }),
        cancel: vi.fn(async () => undefined),
    };
    (window as unknown as { desktop?: unknown }).desktop = { pluginFetch: b };
    return b;
}
const host = () => createPluginFetch("p", ["https://a.org", "https://b.org"]);

afterEach(() => {
    delete (window as unknown as { desktop?: unknown }).desktop;
    vi.unstubAllGlobals();
});

describe("zam.network.fetch on the desktop", () => {
    it("gives a Response and reads the body only when asked", async () => {
        const b = desktop({ headers: [["x-a", "1"]], chunks: ["he", "llo"] });
        const r = await host().fetch("https://a.org/f");
        expect(fetchAvailable()).toBe(true);
        expect([r.status, r.headers.get("x-a"), r.url, r.redirected]).toEqual([
            200,
            "1",
            "https://a.org/f",
            false,
        ]);
        expect(b.read).not.toHaveBeenCalled();
        expect(await r.text()).toBe("hello");
    });

    it("refuses a site the manifest does not list", async () => {
        const b = desktop({});
        await expect(host().fetch("https://c.org/")).rejects.toThrow(/c\.org/);
        expect(b.open).not.toHaveBeenCalled();
    });

    it("sends the body with its type", async () => {
        const b = desktop({});
        await host().fetch("https://a.org/", {
            method: "post",
            body: new URLSearchParams({ q: "1" }),
        });
        const req = b.open.mock.calls[0][0] as unknown as {
            method: string;
            headers: [string, string][];
            body: Uint8Array;
        };
        expect(req.method).toBe("POST");
        expect(new TextDecoder().decode(req.body)).toBe("q=1");
        expect(req.headers[0][1]).toMatch(/x-www-form-urlencoded/);
    });

    it("follows a listed redirect without the secrets", async () => {
        const b = desktop(
            { status: 302, redirect: "https://b.org/2" },
            { chunks: ["ok"] },
        );
        const r = await host().fetch("https://a.org/", {
            method: "POST",
            body: "x",
            headers: { authorization: "s", "x-keep": "1" },
        });
        expect([r.url, r.redirected]).toEqual(["https://b.org/2", true]);
        expect(b.open.mock.calls[1][0]).toMatchObject({
            method: "GET",
            body: null,
            headers: [["x-keep", "1"]],
        });
        expect(await r.text()).toBe("ok");
    });

    it("stops at a redirect to an unlisted site", async () => {
        const b = desktop({ status: 302, redirect: "https://c.org/" }, {});
        await expect(host().fetch("https://a.org/")).rejects.toThrow(/c\.org/);
        expect(b.open).toHaveBeenCalledTimes(1);
    });

    it("rejects like fetch when the network fails", async () => {
        desktop();
        await expect(host().fetch("https://a.org/")).rejects.toThrow(TypeError);
    });

    it("aborts the body on the signal and on unload", async () => {
        const b = desktop({ chunks: ["a"] }, { chunks: ["a"] });
        const c = new AbortController();
        const h = host();
        const one = await h.fetch("https://a.org/", { signal: c.signal });
        const two = await h.fetch("https://a.org/");
        c.abort();
        await expect(one.text()).rejects.toThrow();
        expect(b.cancel).toHaveBeenCalledTimes(1);
        h.closeAll();
        await expect(two.text()).rejects.toThrow(/unloaded/);
        expect(b.cancel).toHaveBeenCalledTimes(2);
        await expect(h.fetch("https://a.org/")).rejects.toThrow(/unloaded/);
    });
});

describe("zam.network.fetch elsewhere", () => {
    it("is the browser's fetch, without cookies", async () => {
        const f = vi.fn(async () => new Response("web"));
        vi.stubGlobal("fetch", f);
        const r = await host().fetch("https://a.org/");
        expect(await r.text()).toBe("web");
        expect(fetchAvailable()).toBe(false);
        expect(f).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ credentials: "omit" }),
        );
        await expect(host().fetch("https://c.org/")).rejects.toThrow();
        expect(f).toHaveBeenCalledTimes(1);
    });
});
