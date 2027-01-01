import { describe, expect, it, vi } from "vitest";
import {
    createHostFetch,
    type HostAnswer,
    type HostRequest,
} from "./hostFetch";

function setup(...answers: (HostAnswer | Promise<HostAnswer>)[]) {
    const requests: HostRequest[] = [];
    const cancel = vi.fn();
    const ordinary = vi.fn(async () => new Response("ordinary"));
    const hostFetch = createHostFetch(
        {
            request: async (r) => {
                requests.push(r);
                return answers.shift()!;
            },
            cancel,
        },
        "@b:hs",
        ordinary as unknown as typeof fetch,
    );
    return { hostFetch, requests, cancel, ordinary };
}
const ok = (
    body: string | Uint8Array,
    status = 200,
    headers: [string, string][] = [],
): HostAnswer => ({ ok: true, status, headers, body });

describe("createHostFetch", () => {
    it("names the account and decodes base64 and binary bodies", async () => {
        const { hostFetch, requests, ordinary } = setup(
            ok(btoa('{"a":1}'), 200, [["content-encoding", "gzip"]]),
            ok(new Uint8Array([1, 2])),
        );
        const res = await hostFetch("https://hs/x", {
            headers: { Authorization: "Bearer t" },
        });
        expect(await res.json()).toEqual({ a: 1 });
        expect(res.headers.has("content-encoding")).toBe(false);
        expect(requests[0]).toMatchObject({
            account: "@b:hs",
            url: "https://hs/x",
            method: "GET",
            headers: [["authorization", "Bearer t"]],
            body: null,
        });
        const bin = await (await hostFetch("https://hs/y")).arrayBuffer();
        expect([...new Uint8Array(bin)]).toEqual([1, 2]);
        expect(ordinary).not.toHaveBeenCalled();
    });

    it("uses the ordinary fetch only when accounts aren't kept apart", async () => {
        const { hostFetch, ordinary } = setup(null, {
            ok: false,
            error: "no route",
        });
        expect(await (await hostFetch("https://hs/x")).text()).toBe("ordinary");
        await expect(hostFetch("https://hs/x")).rejects.toThrow("no route");
        expect(ordinary).toHaveBeenCalledTimes(1);
    });

    it("sends form bodies with their type", async () => {
        const { hostFetch, requests } = setup(ok("", 204));
        const res = await hostFetch("https://hs/x", {
            method: "POST",
            body: new URLSearchParams({ a: "b c" }),
        });
        expect(res.status).toBe(204);
        expect(requests[0].body).toBe("a=b+c");
        expect(requests[0].headers[0][1]).toMatch(/x-www-form-urlencoded/);
    });

    it("follows a redirect without the token on another host", async () => {
        const { hostFetch, requests } = setup(
            ok("", 307, [["Location", "/same"]]),
            ok("", 302, [["location", "https://cdn/file"]]),
            ok(btoa("done")),
        );
        const init = { headers: { Authorization: "Bearer t" } };
        expect(await (await hostFetch("https://hs/x", init)).text()).toBe(
            "done",
        );
        expect(requests.map((r) => [r.url, r.headers.length])).toEqual([
            ["https://hs/x", 1],
            ["https://hs/same", 1],
            ["https://cdn/file", 0],
        ]);
    });

    it("never repeats a POST at a redirect's target", async () => {
        const { hostFetch, requests } = setup(
            ok("", 307, [["location", "https://other/"]]),
        );
        await expect(
            hostFetch("https://hs/x", { method: "POST", body: "secret" }),
        ).rejects.toThrow(TypeError);
        expect(requests).toHaveLength(1);
    });

    it("cancels at the host when aborted", async () => {
        const { hostFetch, requests, cancel } = setup(new Promise(() => {}));
        const controller = new AbortController();
        const run = hostFetch("https://hs/x", { signal: controller.signal });
        controller.abort();
        await expect(run).rejects.toMatchObject({ name: "AbortError" });
        expect(cancel).toHaveBeenCalledWith(requests[0].id);
        await expect(
            hostFetch("https://hs/x", { signal: controller.signal }),
        ).rejects.toMatchObject({ name: "AbortError" });
        expect(requests).toHaveLength(1);
    });
});
