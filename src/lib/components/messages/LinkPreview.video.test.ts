import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { mount, unmount, flushSync } from "svelte";
import type { UrlPreview } from "$lib/matrix/client";

const mocks = vi.hoisted(() => ({
    preview: null as UrlPreview | null,
    videoFrameUrl: vi.fn<() => Promise<string | null>>(),
}));
vi.mock("$lib/utils/linkPreviewFetch", async (original) => ({
    ...(await original<typeof import("$lib/utils/linkPreviewFetch")>()),
    fetchLinkPreview: async () => ({
        preview: mocks.preview,
        gifHostHeld: false,
    }),
}));
vi.mock("$lib/stores/mediaAuth.svelte", async (original) => ({
    ...(await original<typeof import("$lib/stores/mediaAuth.svelte")>()),
    videoFrameUrl: mocks.videoFrameUrl,
}));

import LinkPreview from "./LinkPreview.svelte";
import { settingsState } from "$lib/stores/settings.svelte";

const VIDEO = "https://hs.example/_matrix/client/v1/media/download/hs/video";
const THUMB = "https://hs.example/_matrix/client/v1/media/download/hs/thumb";

let instance: Record<string, unknown> | null = null;
let host: HTMLElement;
let links = 0;

/** Every row is near the viewport. */
class FakeObserver {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) {
        this.cb(
            [{ isIntersecting: true, target: el } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
        );
    }
    unobserve() {}
    disconnect() {}
}

const playButton = () =>
    host.querySelector<HTMLButtonElement>('button[aria-label="Play video"]');

/** Mount a link of its own (previews are remembered per link) and wait for
 *  its video card. */
async function show(preview: Partial<UrlPreview>) {
    mocks.preview = { title: "A clip", videoUrl: VIDEO, ...preview };
    instance = mount(LinkPreview, {
        target: host,
        props: { url: `https://clips.example/${++links}` },
    });
    await vi.waitFor(() => {
        flushSync();
        expect(playButton()).not.toBeNull();
    });
    // Let the frame grab's answer arrive.
    await new Promise((r) => setTimeout(r, 0));
    flushSync();
}

describe("LinkPreview with a video", () => {
    beforeEach(() => {
        vi.stubGlobal("IntersectionObserver", FakeObserver);
        settingsState.linkPreviewMedia = "all";
        mocks.videoFrameUrl.mockReset().mockResolvedValue(null);
        host = document.createElement("div");
        document.body.appendChild(host);
    });
    afterEach(() => {
        if (instance) unmount(instance);
        instance = null;
        host.remove();
        vi.unstubAllGlobals();
        delete (navigator as { connection?: unknown }).connection;
    });

    it("shows a plain play card when there is no picture, and loads on play", async () => {
        await show({});
        expect(mocks.videoFrameUrl).toHaveBeenCalledTimes(1);
        expect(host.querySelector("video")).toBeNull();
        expect(host.querySelector("img")).toBeNull();

        playButton()!.click();
        flushSync();
        const videos = host.querySelectorAll("video");
        expect(videos).toHaveLength(1);
        expect(videos[0].getAttribute("src")).toBe(VIDEO);
        expect(videos[0].getAttribute("preload")).toBe("auto");
        expect(videos[0].autoplay).toBe(true);
    });

    it("shows the grabbed picture without mounting the video", async () => {
        mocks.videoFrameUrl.mockResolvedValue("blob:frame");
        await show({});
        expect(playButton()!.querySelector("img")?.getAttribute("src")).toBe(
            "blob:frame",
        );
        expect(host.querySelector("video")).toBeNull();
    });

    it("loads nothing before play on a metered connection", async () => {
        Object.defineProperty(navigator, "connection", {
            configurable: true,
            value: { saveData: true },
        });
        await show({});
        expect(mocks.videoFrameUrl).not.toHaveBeenCalled();
        expect(host.querySelector("video")).toBeNull();
    });

    it("keeps a failed thumbnail that is being fetched again", async () => {
        await show({ videoThumbnailUrl: THUMB });
        const img = playButton()!.querySelector("img")!;
        img.dataset.mediaHealing = "1";
        img.dispatchEvent(new Event("error"));
        flushSync();
        expect(playButton()!.querySelector("img")).toBe(img);
    });

    it("keeps the play button when the thumbnail fails", async () => {
        await show({ videoThumbnailUrl: THUMB });
        playButton()!.querySelector("img")!.dispatchEvent(new Event("error"));
        flushSync();
        expect(host.querySelector("img")).toBeNull();
        expect(playButton()).not.toBeNull();
        expect(host.querySelector("video")).toBeNull();
    });
});
