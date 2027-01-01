import {
    describe,
    it,
    expect,
    vi,
    beforeAll,
    beforeEach,
    afterEach,
} from "vitest";

vi.mock("$lib/stores/accounts.svelte", () => ({
    accountsState: { registry: { accounts: [], activeUserId: null } },
    getActiveAccount: () => ({
        accessToken: "tok",
        homeserverUrl: "https://hs.example",
    }),
}));

import { flushSync } from "svelte";
import { runSessionTeardown } from "$lib/utils/sessionCleanup";
import { BLANK_GIF, DEFERRED_SRC_ATTR } from "$lib/utils/sanitizeHtml";
import {
    accountMediaBlobResult,
    accountMediaBlobUrl,
    authedMediaBlobResult,
    avatarBlobs,
    cachedAccountMediaBlobUrl,
    createAccountMediaRetry,
    createMediaRetry,
    downloadUrlForThumbnail,
    guardInertImages,
    holdAccountMediaUrl,
    installMediaHealer,
    isImageHealing,
    isTransientMediaStatus,
    markSwMediaReady,
    mediaRetryDelayMs,
    noteSyncStateForMedia,
    peekAccountMediaBlobUrl,
    prefetchAuthedAvatar,
    rewriteAuthedMediaOrigin,
    swMediaAuth,
    type MediaRetry,
} from "./mediaAuth.svelte";

const MEDIA = "https://hs.example/_matrix/client/v1/media/download/hs.example/";

let blobN = 0;
const fetchMock = vi.fn(async () => ({
    ok: true,
    blob: async () => new Blob(["x"], { type: "image/png" }),
}));

function flush() {
    return new Promise((r) => setTimeout(r, 0));
}

// The token guard (installMediaTokenGuard) takes over `img.src`; an image that
// 401ed anyway (set before the guard, or by markup) is set through the raw
// setter here.
const RAW_SRC = Object.getOwnPropertyDescriptor(
    HTMLImageElement.prototype,
    "src",
)!;
const RAW_GET = Element.prototype.getAttribute;
const raw = (el: Element, name: string) => RAW_GET.call(el, name);

function failingImg(src: string, parent: HTMLElement = document.body) {
    const img = document.createElement("img");
    RAW_SRC.set!.call(img, src);
    parent.appendChild(img);
    img.dispatchEvent(new Event("error"));
    return img;
}

describe("installMediaHealer", () => {
    beforeAll(() => {
        vi.stubGlobal("fetch", fetchMock);
        URL.createObjectURL = () => `blob:healed-${++blobN}`;
        installMediaHealer();
    });
    beforeEach(() => {
        document.body.innerHTML = "";
        fetchMock.mockClear();
    });

    it("heals authed media anywhere, not only inside .message-body", async () => {
        // e.g. a custom-emoji reaction chip; with no service worker (Tor
        // Browser) this is the only thing that can load it.
        const img = failingImg(MEDIA + "a");
        await flush();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0]).toEqual([
            MEDIA + "a",
            { headers: { Authorization: "Bearer tok" }, priority: "low" },
        ]);
        expect(img.src).toMatch(/^blob:healed-/);
    });

    it("fetches a URL once and shares the blob across elements", async () => {
        const a = failingImg(MEDIA + "shared");
        const b = failingImg(MEDIA + "shared");
        await flush();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(a.src).toMatch(/^blob:/);
        expect(b.src).toBe(a.src);
    });

    it("skips <img>s that manage their own retry", async () => {
        const img = document.createElement("img");
        img.setAttribute("data-own-retry", "");
        img.src = MEDIA + "own";
        document.body.appendChild(img);
        img.dispatchEvent(new Event("error"));
        await flush();
        expect(fetchMock).not.toHaveBeenCalled();
        expect(img.src).toBe(MEDIA + "own");
    });

    it("ignores media from other hosts (never leaks the token)", async () => {
        failingImg("https://evil.example/_matrix/client/v1/media/download/x/y");
        await flush();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("does not clobber a src the element switched to meanwhile", async () => {
        const img = failingImg(MEDIA + "old");
        RAW_SRC.set!.call(img, MEDIA + "new");
        await flush();
        expect(img.src).toBe(MEDIA + "new");
    });
});

describe("installMediaHealer retries", () => {
    const ok = () => ({
        ok: true,
        status: 200,
        blob: async () => new Blob(["x"], { type: "image/png" }),
    });
    const status = (code: number) => ({
        ok: false,
        status: code,
        headers: { get: () => null },
        blob: async () => new Blob([]),
    });
    beforeAll(() => {
        URL.createObjectURL = () => `blob:healed-${++blobN}`;
        installMediaHealer();
    });
    beforeEach(() => {
        document.body.innerHTML = "";
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it("retries a heal that failed transiently, then shows the image", async () => {
        const fetch = vi
            .fn()
            .mockRejectedValueOnce(new TypeError("network"))
            .mockResolvedValueOnce(status(502))
            .mockResolvedValue(ok());
        vi.stubGlobal("fetch", fetch);
        const img = failingImg(MEDIA + "flaky");
        expect(isImageHealing(img)).toBe(true);
        await vi.advanceTimersByTimeAsync(0);
        expect(img.src).toBe(MEDIA + "flaky");
        await vi.advanceTimersByTimeAsync(20_000);
        expect(img.src).toMatch(/^blob:healed-/);
        expect(isImageHealing(img)).toBe(false);
    });

    it("does not retry a permanent failure", async () => {
        const fetch = vi.fn().mockResolvedValue(status(403));
        vi.stubGlobal("fetch", fetch);
        const img = failingImg(MEDIA + "gone");
        await vi.advanceTimersByTimeAsync(120_000);
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(isImageHealing(img)).toBe(false);
        expect(img.src).toBe(MEDIA + "gone");
    });

    it("stops retrying once the <img> leaves the page", async () => {
        const fetch = vi.fn().mockRejectedValue(new TypeError("network"));
        vi.stubGlobal("fetch", fetch);
        const img = failingImg(MEDIA + "removed");
        await vi.advanceTimersByTimeAsync(0);
        img.remove();
        await vi.advanceTimersByTimeAsync(120_000);
        expect(fetch).toHaveBeenCalledTimes(1);
    });
});

describe("deferred images (sanitizeMatrixHtml deferSrc)", () => {
    beforeAll(() => {
        URL.createObjectURL = () => `blob:healed-${++blobN}`;
        installMediaHealer();
    });
    beforeEach(() => {
        document.body.innerHTML = "";
    });
    afterEach(() => vi.unstubAllGlobals());

    function deferred(url: string): HTMLImageElement {
        const img = document.createElement("img");
        img.src = BLANK_GIF;
        img.setAttribute(DEFERRED_SRC_ATTR, url);
        document.body.appendChild(img);
        img.dispatchEvent(new Event("load"));
        return img;
    }

    it("fetches the parked URL with the token once the placeholder loads", async () => {
        const fetch = vi.fn(async () => ({
            ok: true,
            status: 200,
            blob: async () => new Blob(["x"], { type: "image/png" }),
        }));
        vi.stubGlobal("fetch", fetch);
        const img = deferred(MEDIA + "emote");
        await flush();
        await flush();
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch.mock.calls[0]).toEqual([
            MEDIA + "emote",
            { headers: { Authorization: "Bearer tok" }, priority: "low" },
        ]);
        expect(raw(img, "src")).toMatch(/^blob:healed-/);
        expect(img.src).toBe(MEDIA + "emote");
        expect(img.hasAttribute(DEFERRED_SRC_ATTR)).toBe(false);
    });

    it("falls back to the URL itself when the fetch fails for good", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                ok: false,
                status: 404,
                headers: { get: () => null },
                blob: async () => new Blob([]),
            })),
        );
        const img = deferred(MEDIA + "missing");
        await flush();
        await flush();
        expect(raw(img, "src")).toBe(MEDIA + "missing");
    });

    it("never sends the token to another host", async () => {
        const fetch = vi.fn();
        vi.stubGlobal("fetch", fetch);
        const img = deferred("https://evil.example/x.png");
        await flush();
        expect(fetch).not.toHaveBeenCalled();
        expect(img.src).toBe("https://evil.example/x.png");
    });
});

describe("token guard (no service worker to add the token)", () => {
    const okFetch = () =>
        vi.fn(async () => ({
            ok: true,
            status: 200,
            blob: async () => new Blob(["x"], { type: "image/png" }),
        }));
    beforeAll(() => {
        URL.createObjectURL = () => `blob:healed-${++blobN}`;
        installMediaHealer();
    });
    beforeEach(() => {
        document.body.innerHTML = "";
    });
    afterEach(() => vi.unstubAllGlobals());

    it("never lets an <img> request authed media itself, however its src is set", async () => {
        const fetch = okFetch();
        vi.stubGlobal("fetch", fetch);
        const byProp = document.createElement("img");
        byProp.src = MEDIA + "prop";
        const byAttr = document.createElement("img");
        byAttr.setAttribute("src", MEDIA + "attr");
        for (const img of [byProp, byAttr]) {
            expect(RAW_SRC.get!.call(img)).toBe(BLANK_GIF);
        }
        // Reading it back gives what the page set.
        expect(byProp.src).toBe(MEDIA + "prop");
        await flush();
        await flush();
        expect(fetch).toHaveBeenCalledTimes(2);
        for (const call of fetch.mock.calls as unknown as [
            string,
            RequestInit,
        ][])
            expect(call[1].headers).toEqual({ Authorization: "Bearer tok" });
        expect(RAW_SRC.get!.call(byProp)).toMatch(/^blob:healed-/);
        expect(RAW_SRC.get!.call(byAttr)).toMatch(/^blob:healed-/);
    });

    it("treats setting the same URL again as no change", async () => {
        const fetch = okFetch();
        vi.stubGlobal("fetch", fetch);
        const img = document.createElement("img");
        img.setAttribute("src", MEDIA + "same");
        await flush();
        await flush();
        const shown = raw(img, "src");
        expect(shown).toMatch(/^blob:healed-/);
        img.setAttribute("src", img.getAttribute("src")!);
        img.src = MEDIA + "same";
        expect(raw(img, "src")).toBe(shown);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it("hides the placeholder's load from the page", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(() => new Promise(() => {})),
        );
        const img = document.createElement("img");
        const onload = vi.fn();
        img.addEventListener("load", onload);
        document.body.appendChild(img);
        img.src = MEDIA + "slow";
        img.dispatchEvent(new Event("load"));
        expect(onload).not.toHaveBeenCalled();
    });

    it("guards video posters and media sources too", async () => {
        const fetch = okFetch();
        vi.stubGlobal("fetch", fetch);
        const video = document.createElement("video");
        video.poster = MEDIA + "poster";
        video.setAttribute("src", MEDIA + "clip");
        expect(raw(video, "poster")).toBeNull();
        expect(raw(video, "src")).toBeNull();
        expect(video.getAttribute("poster")).toBe(MEDIA + "poster");
        await flush();
        await flush();
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(raw(video, "poster")).toMatch(/^blob:healed-/);
        expect(raw(video, "src")).toMatch(/^blob:healed-/);
        // Still reads as the URL the page set, as with a service worker.
        expect(video.getAttribute("src")).toBe(MEDIA + "clip");
    });

    it("guards images in inert parsed HTML before they reach the page", async () => {
        const fetch = okFetch();
        vi.stubGlobal("fetch", fetch);
        const tpl = document.createElement("template");
        tpl.innerHTML = `<img src="${MEDIA}inert" alt=":e:">`;
        guardInertImages(tpl.content);
        const img = tpl.content.querySelector("img")!;
        expect(raw(img, "src")).toBe(BLANK_GIF);
        await flush();
        await flush();
        expect(raw(img, "src")).toMatch(/^blob:healed-/);
    });

    it("leaves other hosts and local URLs alone", () => {
        const fetch = vi.fn();
        vi.stubGlobal("fetch", fetch);
        const a = document.createElement("img");
        a.src = "https://cdn.example/a.png";
        const b = document.createElement("img");
        b.src = "blob:local";
        expect(RAW_SRC.get!.call(a)).toBe("https://cdn.example/a.png");
        expect(RAW_SRC.get!.call(b)).toBe("blob:local");
        expect(fetch).not.toHaveBeenCalled();
    });

    it("retries a transient failure and stops once the element leaves the page", async () => {
        vi.useFakeTimers();
        try {
            const fetch = vi
                .fn()
                .mockRejectedValueOnce(new TypeError("network"))
                .mockResolvedValue({
                    ok: true,
                    status: 200,
                    blob: async () => new Blob(["x"], { type: "image/png" }),
                });
            vi.stubGlobal("fetch", fetch);
            const img = document.createElement("img");
            document.body.appendChild(img);
            img.src = MEDIA + "flaky-guard";
            await vi.advanceTimersByTimeAsync(0);
            expect(RAW_SRC.get!.call(img)).toBe(BLANK_GIF);
            await vi.advanceTimersByTimeAsync(5_000);
            expect(RAW_SRC.get!.call(img)).toMatch(/^blob:healed-/);

            const gone = vi.fn().mockRejectedValue(new TypeError("network"));
            vi.stubGlobal("fetch", gone);
            const img2 = document.createElement("img");
            document.body.appendChild(img2);
            img2.src = MEDIA + "removed-guard";
            await vi.advanceTimersByTimeAsync(0);
            img2.remove();
            await vi.advanceTimersByTimeAsync(120_000);
            expect(gone).toHaveBeenCalledTimes(1);
        } finally {
            vi.useRealTimers();
        }
    });
});

// Module state (swMediaAuth.ready) only ever goes false -> true, so these run
// in order: not-ready behaviour first, then markSwMediaReady.
describe("media auth without a ready service worker", () => {
    beforeAll(() => {
        vi.stubGlobal("fetch", fetchMock);
        URL.createObjectURL = () => `blob:healed-${++blobN}`;
        URL.revokeObjectURL = () => {};
    });
    beforeEach(() => {
        document.body.innerHTML = "";
        fetchMock.mockClear();
    });

    function retryFor(src: string): { retry: MediaRetry; stop: () => void } {
        let retry!: MediaRetry;
        const stop = $effect.root(() => {
            retry = createMediaRetry(() => src);
        });
        flushSync();
        return { retry, stop };
    }

    it("fetches authed media with the token instead of handing the <img> a URL that would 401", async () => {
        expect(swMediaAuth.ready).toBe(false);
        const { retry, stop } = retryFor(MEDIA + "direct");
        // Never exposes the raw URL, so no token-less request goes out.
        expect(retry.src).toBeUndefined();
        expect(retry.pending).toBe(true);
        await flush();
        flushSync();
        expect(fetchMock).toHaveBeenCalledWith(MEDIA + "direct", {
            headers: { Authorization: "Bearer tok" },
            priority: "low",
        });
        expect(retry.src).toMatch(/^blob:healed-/);
        expect(retry.pending).toBe(false);
        stop();
    });

    it("does not refetch when the getter yields a new object with the same src", async () => {
        // Mirrors a parent that rebuilds its item objects (new identity, same
        // src string) on every layout pass: the src effect must not re-run the
        // authed fetch, which would revoke the blob and loop.
        expect(swMediaAuth.ready).toBe(false);
        const holder = $state({ item: { src: (MEDIA + "sticker") as string } });
        const revoke = vi.spyOn(URL, "revokeObjectURL");
        let retry!: MediaRetry;
        const stop = $effect.root(() => {
            retry = createMediaRetry(() => holder.item.src);
        });
        flushSync();
        await flush();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const url = retry.src;
        expect(url).toMatch(/^blob:healed-/);

        fetchMock.mockClear();
        revoke.mockClear();
        holder.item = { src: MEDIA + "sticker" };
        flushSync();
        await flush();
        flushSync();
        expect(fetchMock).not.toHaveBeenCalled();
        expect(revoke).not.toHaveBeenCalled();
        expect(retry.src).toBe(url);
        expect(retry.pending).toBe(false);
        revoke.mockRestore();
        stop();
    });

    it("refetches when the src string really changes", async () => {
        const holder = $state({ item: { src: (MEDIA + "first") as string } });
        let retry!: MediaRetry;
        const stop = $effect.root(() => {
            retry = createMediaRetry(() => holder.item.src);
        });
        flushSync();
        await flush();
        flushSync();
        fetchMock.mockClear();
        holder.item = { src: MEDIA + "second" };
        flushSync();
        await flush();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(MEDIA + "second", {
            headers: { Authorization: "Bearer tok" },
            priority: "low",
        });
        expect(retry.src).toMatch(/^blob:healed-/);
        stop();
    });

    it("leaves non-homeserver media alone", () => {
        const { retry, stop } = retryFor("https://other.example/pic.png");
        expect(retry.src).toBe("https://other.example/pic.png");
        expect(fetchMock).not.toHaveBeenCalled();
        stop();
    });

    it("retries media that gave up once the worker is ready", async () => {
        fetchMock.mockImplementationOnce(async () => ({
            ok: false,
            blob: async () => new Blob(),
        }));
        const { retry, stop } = retryFor(MEDIA + "flaky");
        await flush();
        flushSync();
        expect(retry.failed).toBe(true);

        markSwMediaReady();
        flushSync();
        expect(retry.failed).toBe(false);
        // The worker adds the token now, so the <img> gets the real URL.
        expect(retry.src).toBe(MEDIA + "flaky");
        stop();
    });

    it("hands the <img> the URL directly once the worker is ready", () => {
        expect(swMediaAuth.ready).toBe(true);
        const { retry, stop } = retryFor(MEDIA + "via-worker");
        expect(retry.src).toBe(MEDIA + "via-worker");
        expect(fetchMock).not.toHaveBeenCalled();
        stop();
    });

    it("retry() starts a failed image over with a fresh authed fetch", async () => {
        fetchMock.mockImplementationOnce(async () => ({
            ok: false,
            blob: async () => new Blob(),
        }));
        const { retry, stop } = retryFor(MEDIA + "gave-up");
        retry.onError(); // the <img> failed: authed fetch, which fails too
        await flush();
        flushSync();
        expect(retry.failed).toBe(true);

        retry.retry();
        flushSync();
        expect(retry.failed).toBe(false);
        expect(retry.src).toBe(MEDIA + "gave-up");
        // A second <img> failure gets the authed fetch again, not a give-up.
        fetchMock.mockClear();
        retry.onError();
        await flush();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(retry.src).toMatch(/^blob:healed-/);
        expect(retry.failed).toBe(false);
        stop();
    });

    it("re-requests broken authed <img>s when the worker becomes ready", () => {
        const broken = document.createElement("img");
        broken.src = MEDIA + "broken";
        broken.dataset.mediaHealed = MEDIA + "broken";
        document.body.appendChild(broken);
        Object.defineProperty(broken, "complete", { value: true });
        let reassigned = false;
        const desc = Object.getOwnPropertyDescriptor(
            HTMLImageElement.prototype,
            "src",
        )!;
        Object.defineProperty(broken, "src", {
            get: () => desc.get!.call(broken),
            set: (v: string) => {
                reassigned = true;
                desc.set!.call(broken, v);
            },
        });
        markSwMediaReady();
        expect(reassigned).toBe(true);
        // Healable again if the worker's request fails too.
        expect(broken.dataset.mediaHealed).toBeUndefined();
    });
});

// Transient failures (5xx, 429, network) are retried on a backoff; permanent
// ones (401/403/404) are not. Runs with the worker ready, so an <img> error
// (onError) is what starts the authed fetch.
describe("transient media failures", () => {
    const okResponse = async () => ({
        ok: true,
        blob: async () => new Blob(["x"], { type: "image/png" }),
    });
    const failWith =
        (
            status: number,
            headers: Record<string, string> = {},
            body: unknown = {},
        ) =>
        async () => ({
            ok: false,
            status,
            headers: new Headers(headers),
            json: async () => body,
            blob: async () => new Blob(),
        });
    const networkError = async (): Promise<never> => {
        throw new TypeError("Failed to fetch");
    };
    const settle = () => vi.advanceTimersByTimeAsync(0);

    function mount(getSrc: () => string): {
        retry: MediaRetry;
        stop: () => void;
    } {
        let retry!: MediaRetry;
        const stop = $effect.root(() => {
            retry = createMediaRetry(getSrc);
        });
        flushSync();
        return { retry, stop };
    }

    beforeAll(() => {
        vi.stubGlobal("fetch", fetchMock);
        URL.createObjectURL = () => `blob:retry-${++blobN}`;
        URL.revokeObjectURL = () => {};
    });
    beforeEach(() => {
        vi.useFakeTimers();
        fetchMock.mockClear();
        fetchMock.mockImplementation(okResponse);
    });
    afterEach(() => {
        vi.useRealTimers();
        fetchMock.mockImplementation(okResponse);
    });

    it("classifies server errors, rate limits and timeouts as transient", () => {
        for (const s of [408, 429, 500, 502, 503]) {
            expect(isTransientMediaStatus(s)).toBe(true);
        }
        for (const s of [400, 401, 403, 404]) {
            expect(isTransientMediaStatus(s)).toBe(false);
        }
    });

    it("retries a 503 on a timer, staying pending, then shows the blob", async () => {
        fetchMock.mockImplementationOnce(failWith(503));
        const { retry, stop } = mount(() => MEDIA + "a");
        void retry.onError();
        await settle();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(retry.pending).toBe(true);
        expect(retry.failed).toBe(false);

        await vi.advanceTimersByTimeAsync(1_499);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);
        await settle();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(retry.src).toMatch(/^blob:retry-/);
        expect(retry.pending).toBe(false);
        expect(retry.failed).toBe(false);
        stop();
    });

    it("backs off exponentially on a non-429, then gives up", async () => {
        fetchMock.mockImplementation(failWith(502));
        const { retry, stop } = mount(() => MEDIA + "b");
        void retry.onError();
        await settle();
        expect(fetchMock).toHaveBeenCalledTimes(1);

        for (const [ms, calls] of [
            [1_499, 1],
            [1, 2],
            [3_999, 2],
            [1, 3],
            [9_999, 3],
            [1, 4],
            [30_000, 5],
            [60_000, 6],
        ] as const) {
            await vi.advanceTimersByTimeAsync(ms);
            await settle();
            expect(fetchMock).toHaveBeenCalledTimes(calls);
        }
        flushSync();
        expect(retry.failed).toBe(true);
        expect(retry.pending).toBe(false);

        await vi.advanceTimersByTimeAsync(600_000);
        expect(fetchMock).toHaveBeenCalledTimes(6);
        stop();
    });

    it("retries a 429 without limit", async () => {
        fetchMock.mockImplementation(failWith(429));
        const { retry, stop } = mount(() => MEDIA + "429");
        void retry.onError();
        await settle();
        // Past the non-429 schedule (105.5 s), then ten more minutes.
        await vi.advanceTimersByTimeAsync(105_500 + 600_000);
        await settle();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(6 + 10);
        expect(retry.failed).toBe(false);
        expect(retry.pending).toBe(true);

        fetchMock.mockImplementation(okResponse);
        await vi.advanceTimersByTimeAsync(60_000);
        await settle();
        flushSync();
        expect(retry.src).toMatch(/^blob:retry-/);
        stop();
    });

    it("waits as long as a 429's Retry-After says, not the backoff", async () => {
        fetchMock.mockImplementationOnce(failWith(429, { "retry-after": "7" }));
        const { retry, stop } = mount(() => MEDIA + "ra");
        void retry.onError();
        await settle();
        await vi.advanceTimersByTimeAsync(6_999);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);
        await settle();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(retry.src).toMatch(/^blob:retry-/);
        stop();
    });

    it("falls back to a Matrix 429 body's retry_after_ms", async () => {
        fetchMock.mockImplementationOnce(
            failWith(
                429,
                {},
                { errcode: "M_LIMIT_EXCEEDED", retry_after_ms: 2_500 },
            ),
        );
        const { retry, stop } = mount(() => MEDIA + "rabody");
        void retry.onError();
        await settle();
        await vi.advanceTimersByTimeAsync(2_499);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);
        await settle();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        stop();
    });

    it("computes retry delays", () => {
        const net = { transient: true };
        const limited = { transient: true, rateLimited: true };
        expect(mediaRetryDelayMs(0, net)).toBe(1_500);
        expect(mediaRetryDelayMs(3, net)).toBe(30_000);
        expect(mediaRetryDelayMs(4, net)).toBe(60_000);
        expect(mediaRetryDelayMs(5, net)).toBeNull();
        expect(mediaRetryDelayMs(0, { transient: false })).toBeNull();
        // A 429 never gives up.
        expect(mediaRetryDelayMs(50, limited)).toBe(60_000);
        // The server's wait wins over the backoff...
        expect(mediaRetryDelayMs(50, { ...limited, retryAfterMs: 5_000 })).toBe(
            5_000,
        );
        expect(mediaRetryDelayMs(0, { ...net, retryAfterMs: 20_000 })).toBe(
            20_000,
        );
        // ...but only a 429 is unlimited, and "0" can't spin a loop.
        expect(mediaRetryDelayMs(5, { ...net, retryAfterMs: 1 })).toBeNull();
        expect(mediaRetryDelayMs(0, { ...limited, retryAfterMs: 0 })).toBe(
            1_000,
        );
    });

    it("retries at once when sync recovers (a proxy came up)", async () => {
        noteSyncStateForMedia("SYNCING");
        fetchMock.mockImplementation(networkError);
        const { retry, stop } = mount(() => MEDIA + "proxy");
        void retry.onError();
        await settle();
        await vi.advanceTimersByTimeAsync(15_500);
        await settle();
        expect(fetchMock).toHaveBeenCalledTimes(4);

        noteSyncStateForMedia("ERROR");
        await settle();
        expect(fetchMock).toHaveBeenCalledTimes(4);
        fetchMock.mockImplementation(okResponse);
        noteSyncStateForMedia("SYNCING");
        await settle();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(5);
        expect(retry.src).toMatch(/^blob:retry-/);
        // Staying live doesn't fire again.
        noteSyncStateForMedia("SYNCING");
        await settle();
        expect(fetchMock).toHaveBeenCalledTimes(5);
        stop();
    });

    it("retries a network error", async () => {
        fetchMock.mockImplementationOnce(networkError);
        const { retry, stop } = mount(() => MEDIA + "net");
        void retry.onError();
        await settle();
        flushSync();
        expect(retry.pending).toBe(true);
        await vi.advanceTimersByTimeAsync(1_500);
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(retry.src).toMatch(/^blob:retry-/);
        stop();
    });

    it.each([401, 403, 404])("does not retry a %i", async (status) => {
        fetchMock.mockImplementation(failWith(status));
        const { retry, stop } = mount(() => MEDIA + `perm${status}`);
        void retry.onError();
        await settle();
        flushSync();
        expect(retry.failed).toBe(true);
        expect(retry.pending).toBe(false);
        await vi.advanceTimersByTimeAsync(60_000);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        stop();
    });

    it("retries straight away when the window comes back online", async () => {
        fetchMock.mockImplementation(failWith(503));
        const { retry, stop } = mount(() => MEDIA + "online");
        void retry.onError();
        await settle();
        // Deep into the schedule: the next try is a minute away.
        await vi.advanceTimersByTimeAsync(15_500);
        await settle();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(4);
        expect(retry.pending).toBe(true);

        fetchMock.mockImplementation(okResponse);
        window.dispatchEvent(new Event("online"));
        await settle();
        flushSync();
        expect(fetchMock).toHaveBeenCalledTimes(5);
        expect(retry.failed).toBe(false);
        expect(retry.src).toMatch(/^blob:retry-/);
        stop();
    });

    it("an online event during a wait retries now, not at the timer", async () => {
        fetchMock.mockImplementationOnce(failWith(503));
        const { retry, stop } = mount(() => MEDIA + "early");
        void retry.onError();
        await settle();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        window.dispatchEvent(new Event("online"));
        await settle();
        expect(fetchMock).toHaveBeenCalledTimes(2);
        flushSync();
        expect(retry.src).toMatch(/^blob:retry-/);
        stop();
    });

    it("a src change cancels the pending retry", async () => {
        fetchMock.mockImplementationOnce(failWith(503));
        const box = $state({ src: MEDIA + "old" });
        const { retry, stop } = mount(() => box.src);
        void retry.onError();
        await settle();
        box.src = MEDIA + "new";
        flushSync();
        await vi.advanceTimersByTimeAsync(60_000);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(retry.failed).toBe(false);
        expect(retry.pending).toBe(false);
        expect(retry.src).toBe(MEDIA + "new");
        stop();
    });

    it("destroying the component cancels the pending retry", async () => {
        fetchMock.mockImplementationOnce(failWith(503));
        const { retry, stop } = mount(() => MEDIA + "gone");
        void retry.onError();
        await settle();
        stop();
        window.dispatchEvent(new Event("online"));
        await vi.advanceTimersByTimeAsync(60_000);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("shares a single window online listener across multiple instances", () => {
        const addSpy = vi.spyOn(window, "addEventListener");
        const removeSpy = vi.spyOn(window, "removeEventListener");
        const a = mount(() => MEDIA + "shared-online-a");
        const b = mount(() => MEDIA + "shared-online-b");
        const c = mount(() => MEDIA + "shared-online-c");

        const onlineAdds = addSpy.mock.calls.filter(([t]) => t === "online");
        expect(onlineAdds).toHaveLength(1);

        a.stop();
        b.stop();
        expect(
            removeSpy.mock.calls.filter(([t]) => t === "online"),
        ).toHaveLength(0);

        c.stop();
        expect(
            removeSpy.mock.calls.filter(([t]) => t === "online"),
        ).toHaveLength(1);

        addSpy.mockRestore();
        removeSpy.mockRestore();
    });

    it("revokes unheld cached avatar URLs on session teardown", async () => {
        const revokeSpy = vi.fn();
        URL.revokeObjectURL = revokeSpy;
        const { retry, stop } = (() => {
            let r!: MediaRetry;
            const s = $effect.root(() => {
                r = createMediaRetry(
                    () => MEDIA + "teardown-avatar",
                    undefined,
                    avatarBlobs,
                );
            });
            flushSync();
            return { retry: r, stop: s };
        })();
        await settle();
        flushSync();
        const url = retry.src;
        expect(url).toMatch(/^blob:retry-/);
        // Unmount so the entry is cached but unheld.
        stop();
        expect(avatarBlobs.peek(MEDIA + "teardown-avatar")).toBe(url);

        runSessionTeardown();
        expect(avatarBlobs.peek(MEDIA + "teardown-avatar")).toBeUndefined();
        expect(revokeSpy).toHaveBeenCalledWith(url);
    });

    it("reuses an SVG's blob when its row is mounted again", async () => {
        const mount = () => {
            let r!: MediaRetry;
            const stop = $effect.root(() => {
                r = createMediaRetry(
                    () => MEDIA + "remounted-svg",
                    () => "image/svg+xml",
                );
            });
            flushSync();
            return { retry: r, stop };
        };
        fetchMock.mockClear();
        const first = mount();
        await vi.waitFor(() => expect(first.retry.src).toMatch(/^blob:/));
        const url = first.retry.src;
        first.stop();

        // At once, with no second download.
        const second = mount();
        expect(second.retry.src).toBe(url);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        second.stop();
    });
});

describe("accountMediaBlobUrl", () => {
    const other = {
        userId: "@me:other.example",
        accessToken: "other-tok",
        homeserverUrl: "https://other.example",
    };
    const OTHER_MEDIA =
        "https://other.example/_matrix/client/v1/media/thumbnail/other.example/a";

    beforeAll(() => {
        vi.stubGlobal("fetch", fetchMock);
        URL.createObjectURL = () => `blob:acct-${++blobN}`;
    });
    beforeEach(() => fetchMock.mockClear());

    it("fetches another account's avatar with that account's own token", async () => {
        const url = await accountMediaBlobUrl(OTHER_MEDIA, other);
        expect(url).toMatch(/^blob:acct-/);
        expect(fetchMock.mock.calls[0]).toEqual([
            OTHER_MEDIA,
            { headers: { Authorization: "Bearer other-tok" }, priority: "low" },
        ]);
    });

    it("never sends the token to a different origin or a non-media path", async () => {
        expect(
            await accountMediaBlobUrl(
                "https://evil.example/_matrix/client/v1/media/download/x/y",
                other,
            ),
        ).toBeNull();
        expect(
            await accountMediaBlobUrl(
                "https://other.example/_matrix/client/v3/account/whoami",
                other,
            ),
        ).toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("falls back to download URL when thumbnail returns 404", async () => {
        fetchMock
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 404,
                blob: async () => new Blob(),
            }))
            .mockImplementationOnce(async () => ({
                ok: true,
                status: 200,
                blob: async () => new Blob(["avif"], { type: "image/avif" }),
            }));
        const url = await accountMediaBlobUrl(
            OTHER_MEDIA + "?width=64&height=64&method=crop",
            other,
        );
        expect(url).toMatch(/^blob:acct-/);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(fetchMock).toHaveBeenNthCalledWith(
            2,
            "https://other.example/_matrix/client/v1/media/download/other.example/a",
            expect.any(Object),
        );
    });
});

describe("thumbnail to download fallback", () => {
    const THUMB =
        "https://hs.example/_matrix/client/v1/media/thumbnail/hs.example/abc?width=800&height=600&method=scale&animated=true";
    const DOWNLOAD =
        "https://hs.example/_matrix/client/v1/media/download/hs.example/abc";

    beforeAll(() => {
        vi.stubGlobal("fetch", fetchMock);
        URL.createObjectURL = () => `blob:fallback-${++blobN}`;
        URL.revokeObjectURL = () => {};
    });

    beforeEach(() => {
        fetchMock.mockClear();
    });

    it("downloadUrlForThumbnail converts thumbnail URLs and ignores non-thumbnail URLs", () => {
        expect(downloadUrlForThumbnail(THUMB)).toBe(DOWNLOAD);
        expect(
            downloadUrlForThumbnail(
                "https://hs.example/_matrix/client/v1/media/thumbnail/hs.example/abc#frag",
            ),
        ).toBe(DOWNLOAD);
        expect(downloadUrlForThumbnail(DOWNLOAD)).toBeNull();
        expect(
            downloadUrlForThumbnail(
                "https://hs.example/_matrix/client/v1/media/thumbnail/",
            ),
        ).toBeNull();
    });

    it.each([404, 500])(
        "falls back from thumbnail %i to download 200 image/avif",
        async (status) => {
            fetchMock
                .mockImplementationOnce(async () => ({
                    ok: false,
                    status,
                    blob: async () => new Blob(),
                }))
                .mockImplementationOnce(async () => ({
                    ok: true,
                    status: 200,
                    blob: async () =>
                        new Blob(["avif-bytes"], { type: "image/avif" }),
                }));
            const r = await authedMediaBlobResult(THUMB);
            expect(r.url).toMatch(/^blob:fallback-/);
            expect(fetchMock).toHaveBeenCalledTimes(2);
            expect(fetchMock).toHaveBeenNthCalledWith(
                1,
                THUMB,
                expect.any(Object),
            );
            expect(fetchMock).toHaveBeenNthCalledWith(
                2,
                DOWNLOAD,
                expect.any(Object),
            );
        },
    );

    it("createMediaRetry loads AVIF via download fallback on thumbnail error", async () => {
        fetchMock
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 404,
                blob: async () => new Blob(),
            }))
            .mockImplementationOnce(async () => ({
                ok: true,
                status: 200,
                blob: async () =>
                    new Blob(["avif-bytes"], { type: "image/avif" }),
            }));
        let retry!: MediaRetry;
        const stop = $effect.root(() => {
            retry = createMediaRetry(() => THUMB);
        });
        flushSync();
        void retry.onError();
        await flush();
        flushSync();
        expect(retry.failed).toBe(false);
        expect(retry.pending).toBe(false);
        expect(retry.src).toMatch(/^blob:fallback-/);
        stop();
    });

    it("returns permanent failure without retrying when both thumbnail and download return 404", async () => {
        fetchMock
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 404,
                blob: async () => new Blob(),
            }))
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 404,
                blob: async () => new Blob(),
            }));
        const r = await authedMediaBlobResult(THUMB);
        expect(r).toEqual({ url: null, transient: false });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it.each([401, 403, 408, 429])(
        "does not fall back on HTTP %i",
        async (status) => {
            fetchMock.mockImplementationOnce(async () => ({
                ok: false,
                status,
                blob: async () => new Blob(),
            }));
            const r = await authedMediaBlobResult(THUMB);
            expect(r.url).toBeNull();
            expect(fetchMock).toHaveBeenCalledTimes(1);
        },
    );

    it("refuses video/mp4 fallback responses", async () => {
        fetchMock
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 404,
                blob: async () => new Blob(),
            }))
            .mockImplementationOnce(async () => ({
                ok: true,
                status: 200,
                blob: async () => new Blob(["mp4"], { type: "video/mp4" }),
            }));
        const r = await authedMediaBlobResult(THUMB);
        expect(r).toEqual({ url: null, transient: false });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});

describe("cachedAccountMediaBlobUrl & prefetchAuthedAvatar", () => {
    const alice = {
        userId: "@alice:other.example",
        accessToken: "alice-tok",
        homeserverUrl: "https://other.example",
    };
    const bob = {
        userId: "@bob:other.example",
        accessToken: "bob-tok",
        homeserverUrl: "https://other.example",
    };
    const OTHER_MEDIA =
        "https://other.example/_matrix/client/v1/media/thumbnail/other.example/av";
    let revoked: string[] = [];

    beforeAll(() => {
        vi.stubGlobal("fetch", fetchMock);
        URL.createObjectURL = () => `blob:cached-${++blobN}`;
        URL.revokeObjectURL = (u: string) => {
            revoked.push(u);
        };
    });

    beforeEach(() => {
        fetchMock.mockClear();
        revoked = [];
        runSessionTeardown();
    });

    it("caches per (userId, url) and exposes synchronous peek hits", async () => {
        expect(
            peekAccountMediaBlobUrl(OTHER_MEDIA, alice.userId),
        ).toBeUndefined();
        const first = await cachedAccountMediaBlobUrl(OTHER_MEDIA, alice);
        expect(first).toMatch(/^blob:cached-/);
        expect(peekAccountMediaBlobUrl(OTHER_MEDIA, alice.userId)).toBe(first);
        expect(
            peekAccountMediaBlobUrl(OTHER_MEDIA, bob.userId),
        ).toBeUndefined();

        const second = await cachedAccountMediaBlobUrl(OTHER_MEDIA, alice);
        expect(second).toBe(first);
        expect(fetchMock).toHaveBeenCalledTimes(1);

        const third = await cachedAccountMediaBlobUrl(OTHER_MEDIA, bob);
        expect(third).toMatch(/^blob:cached-/);
        expect(third).not.toBe(first);
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("does not cache failed fetches so subsequent attempts retry", async () => {
        fetchMock
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 401,
                blob: async () => new Blob(),
            }))
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 401,
                blob: async () => new Blob(),
            }))
            .mockImplementationOnce(async () => ({
                ok: true,
                status: 200,
                blob: async () => new Blob(["ok"], { type: "image/png" }),
            }));

        const failed = await cachedAccountMediaBlobUrl(OTHER_MEDIA, alice);
        expect(failed).toBeNull();
        expect(
            peekAccountMediaBlobUrl(OTHER_MEDIA, alice.userId),
        ).toBeUndefined();

        const retried = await cachedAccountMediaBlobUrl(OTHER_MEDIA, alice);
        expect(retried).toMatch(/^blob:cached-/);
        expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it("defers revoking held URLs across session teardown until released", async () => {
        const url = await cachedAccountMediaBlobUrl(OTHER_MEDIA, alice);
        expect(url).toBeTruthy();
        const release = holdAccountMediaUrl(url);

        runSessionTeardown();
        expect(
            peekAccountMediaBlobUrl(OTHER_MEDIA, alice.userId),
        ).toBeUndefined();
        expect(revoked).not.toContain(url);

        release();
        expect(revoked).toContain(url);
    });

    it("prefetchAuthedAvatar warms avatarBlobs for authed URLs and ignores others", async () => {
        prefetchAuthedAvatar("https://cdn.example/public.png");
        expect(fetchMock).not.toHaveBeenCalled();

        const authedUrl = `${MEDIA}prefetch-avatar`;
        prefetchAuthedAvatar(authedUrl);
        await vi.waitFor(() => {
            expect(avatarBlobs.peek(authedUrl)).toMatch(/^blob:cached-/);
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);

        // Already cached: second prefetch is a no-op.
        prefetchAuthedAvatar(authedUrl);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});

describe("rewriteAuthedMediaOrigin & active-account fallback", () => {
    const other = {
        userId: "@other:other.example",
        accessToken: "other-tok",
        homeserverUrl: "https://other.example",
    };
    const OTHER_THUMB =
        "https://other.example/_matrix/client/v1/media/thumbnail/other.example/av?width=64&height=64&method=crop";

    beforeAll(() => {
        vi.stubGlobal("fetch", fetchMock);
        URL.createObjectURL = () => `blob:fallback-${++blobN}`;
        URL.revokeObjectURL = () => {};
    });

    beforeEach(() => {
        fetchMock.mockClear();
        runSessionTeardown();
    });

    it("rewrites only matching-origin authed media paths", () => {
        expect(
            rewriteAuthedMediaOrigin(
                OTHER_THUMB,
                "https://other.example",
                "https://hs.example",
            ),
        ).toBe(
            "https://hs.example/_matrix/client/v1/media/thumbnail/other.example/av?width=64&height=64&method=crop",
        );
        expect(
            rewriteAuthedMediaOrigin(
                "https://evil.example/_matrix/client/v1/media/download/x/y",
                "https://other.example",
                "https://hs.example",
            ),
        ).toBeNull();
        expect(
            rewriteAuthedMediaOrigin(
                "https://other.example/_matrix/client/v3/profile/@a:b",
                "https://other.example",
                "https://hs.example",
            ),
        ).toBeNull();
    });

    it("falls back to the active homeserver and token when the inactive token returns 401", async () => {
        fetchMock
            .mockImplementationOnce(async () => ({
                ok: false,
                status: 401,
                blob: async () => new Blob(),
            }))
            .mockImplementationOnce(async () => ({
                ok: true,
                status: 200,
                blob: async () => new Blob(["png"], { type: "image/png" }),
            }));

        const res = await accountMediaBlobResult(OTHER_THUMB, other);
        expect(res.url).toMatch(/^blob:fallback-/);
        expect(fetchMock).toHaveBeenCalledTimes(2);
        expect(fetchMock.mock.calls[0]).toEqual([
            OTHER_THUMB,
            { headers: { Authorization: "Bearer other-tok" }, priority: "low" },
        ]);
        expect(fetchMock.mock.calls[1]).toEqual([
            "https://hs.example/_matrix/client/v1/media/thumbnail/other.example/av?width=64&height=64&method=crop",
            { headers: { Authorization: "Bearer tok" }, priority: "low" },
        ]);
    });

    it("createAccountMediaRetry reads cache hits synchronously and retries transient failures", async () => {
        const pre = await cachedAccountMediaBlobUrl(OTHER_THUMB, other);
        expect(pre).toMatch(/^blob:fallback-/);
        fetchMock.mockClear();

        let hitRetry!: { readonly src: string | null };
        const stopHit = $effect.root(() => {
            hitRetry = createAccountMediaRetry(
                () => OTHER_THUMB,
                () => other,
            );
        });
        flushSync();
        expect(hitRetry.src).toBe(pre);
        expect(fetchMock).not.toHaveBeenCalled();
        stopHit();

        runSessionTeardown();
        vi.useFakeTimers();
        try {
            fetchMock
                .mockRejectedValueOnce(new TypeError("offline"))
                .mockRejectedValueOnce(new TypeError("offline"))
                .mockImplementation(async () => ({
                    ok: true,
                    status: 200,
                    blob: async () => new Blob(["ok"], { type: "image/png" }),
                }));

            let retry!: { readonly src: string | null };
            const stop = $effect.root(() => {
                retry = createAccountMediaRetry(
                    () => OTHER_THUMB,
                    () => other,
                );
            });
            flushSync();
            await vi.advanceTimersByTimeAsync(0);
            expect(retry.src).toBeNull();
            expect(fetchMock).toHaveBeenCalledTimes(2);

            await vi.advanceTimersByTimeAsync(1_500);
            expect(retry.src).toMatch(/^blob:fallback-/);
            stop();
        } finally {
            vi.useRealTimers();
        }
    });
});
