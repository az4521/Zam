import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { mount, unmount, flushSync } from "svelte";
import LinkPreview from "./LinkPreview.svelte";
import { settingsState } from "$lib/stores/settings.svelte";

let instance: Record<string, unknown> | null = null;
let host: HTMLElement | null = null;
// The observer watching the YouTube player (parkYoutubeOffscreen's viewport
// observer): reports the player in or out of view.
let fireAway: (isIntersecting: boolean) => void = () => {};

class FakeObserver {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) {
        if (el.tagName === "IFRAME") {
            fireAway = (isIntersecting) =>
                this.cb(
                    [{ isIntersecting } as IntersectionObserverEntry],
                    this as unknown as IntersectionObserver,
                );
            return;
        }
        // Everything else is near the viewport: a LinkPreview holds its
        // requests until its row is near, and in these tests it is.
        this.cb(
            [{ isIntersecting: true, target: el } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
        );
    }
    unobserve() {}
    disconnect() {}
}

describe("LinkPreview embeds", () => {
    beforeEach(() => {
        vi.stubGlobal("IntersectionObserver", FakeObserver);
        // oEmbed lookups: no network in tests, and a failed lookup shows no title.
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({ ok: false, json: async () => ({}) })),
        );
        settingsState.linkPreviewMedia = "all";
    });
    afterEach(() => {
        if (instance) unmount(instance);
        host?.remove();
        instance = host = null;
        delete (window as { desktop?: unknown }).desktop;
        vi.unstubAllGlobals();
    });

    it("shows the thumbnail until played, and goes back to it when parked", () => {
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(LinkPreview, {
            target: host,
            props: { url: "https://www.youtube.com/watch?v=jNQXAC9IVRw" },
        });
        flushSync();
        expect(host.querySelector("iframe")).toBeNull();
        expect(host.querySelector("img")?.getAttribute("src")).toBe(
            "https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg",
        );

        host.querySelector("button")!.click();
        flushSync();
        const frame = host.querySelector("iframe")!;
        const src = new URL(frame.src);
        expect(src.pathname).toBe("/embed/jNQXAC9IVRw");
        expect(src.searchParams.get("enablejsapi")).toBe("1");
        expect(src.searchParams.get("autoplay")).toBe("1");

        window.dispatchEvent(
            new MessageEvent("message", {
                data: JSON.stringify({
                    event: "infoDelivery",
                    info: { playerState: 2, currentTime: 13.1 },
                }),
                origin: "https://www.youtube.com",
                source: frame.contentWindow,
            }),
        );
        fireAway(false);
        flushSync();
        expect(host.querySelector("iframe")).toBeNull();

        host.querySelector("button")!.click();
        flushSync();
        expect(
            new URL(host.querySelector("iframe")!.src).searchParams.get(
                "start",
            ),
        ).toBe("13");
    });

    it("shows the oEmbed title and starts a played link at its offset", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                ok: true,
                json: async () => ({
                    title: "Big Buck Bunny",
                    author_name: "Blender",
                }),
            })),
        );
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(LinkPreview, {
            target: host,
            props: { url: "https://youtu.be/aqz-KE-bpKQ?t=1m30s" },
        });
        await vi.waitFor(() => {
            flushSync();
            expect(host!.textContent).toContain("Big Buck Bunny");
        });
        expect(host.textContent).toContain("Blender");
        const link = host.querySelector<HTMLAnchorElement>("a")!;
        expect(link.getAttribute("href")).toBe(
            "https://youtu.be/aqz-KE-bpKQ?t=1m30s",
        );
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("rel")).toBe("noopener noreferrer");

        host.querySelector<HTMLButtonElement>("button")!.click();
        flushSync();
        const frame = host.querySelector("iframe")!;
        expect(frame.title).toBe("Big Buck Bunny");
        expect(new URL(frame.src).searchParams.get("start")).toBe("90");
    });

    it("mounts a tweet video only once played", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                json: async () => ({
                    status: {
                        type: "status",
                        url: "https://x.com/a/status/123",
                        author: { name: "A", screen_name: "a" },
                        text: "hi",
                        media: {
                            videos: [
                                {
                                    type: "video",
                                    url: "https://video.example/v.mp4",
                                    thumbnail_url:
                                        "https://pbs.example/thumb.jpg",
                                    width: 1280,
                                    height: 720,
                                },
                            ],
                        },
                    },
                }),
            })),
        );
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(LinkPreview, {
            target: host,
            props: { url: "https://x.com/a/status/123" },
        });
        await vi.waitFor(() => {
            flushSync();
            expect(host!.querySelector('img[src*="thumb.jpg"]')).not.toBeNull();
        });
        expect(host.querySelector("video")).toBeNull();
        host.querySelector<HTMLButtonElement>("button[aria-label]")!.click();
        flushSync();
        expect(host.querySelector("video")?.getAttribute("src")).toBe(
            "https://video.example/v.mp4",
        );
    });

    it("shows bundled title immediately and keeps it when oEmbed returns 401", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                ok: false,
                status: 401,
                json: async () => ({}),
            })),
        );
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(LinkPreview, {
            target: host,
            props: {
                url: "https://www.youtube.com/watch?v=ytBundled01",
                bundled: { title: "Bundled Video Title - YouTube" },
            },
        });
        flushSync();
        expect(host.textContent).toContain("Bundled Video Title");

        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalledTimes(1);
        });
        flushSync();
        expect(host.textContent).toContain("Bundled Video Title");
    });

    it("recovers title and author on online event after transient oEmbed failure", async () => {
        let attempt = 0;
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => {
                attempt++;
                if (attempt === 1) {
                    throw new Error("offline");
                }
                return {
                    ok: true,
                    status: 200,
                    json: async () => ({
                        title: "Online Again",
                        author_name: "Channel A",
                    }),
                };
            }),
        );
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(LinkPreview, {
            target: host,
            props: { url: "https://www.youtube.com/watch?v=ytOnline002" },
        });
        await vi.waitFor(() => {
            expect(fetch).toHaveBeenCalledTimes(1);
        });
        flushSync();
        expect(host.textContent).not.toContain("Online Again");

        window.dispatchEvent(new Event("online"));
        await vi.waitFor(() => {
            flushSync();
            expect(host!.textContent).toContain("Online Again");
        });
        expect(host.textContent).toContain("Channel A");
    });

    it("uses desktop linkPage fallback when oEmbed returns 401", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                ok: false,
                status: 401,
                json: async () => ({}),
            })),
        );
        (
            window as unknown as {
                desktop?: {
                    linkPage?: {
                        fetch: (
                            url: string,
                            mode: "page" | "image",
                        ) => Promise<unknown>;
                    };
                };
            }
        ).desktop = {
            linkPage: {
                fetch: vi.fn(async () => ({
                    kind: "html",
                    finalUrl: "https://www.youtube.com/watch?v=ytDesktop03",
                    html: `<html><head><meta property="og:title" content="Desktop Fallback Title"><span itemprop="author"><link itemprop="name" content="Desktop Channel"></span></head></html>`,
                })),
            },
        };
        host = document.createElement("div");
        document.body.appendChild(host);
        instance = mount(LinkPreview, {
            target: host,
            props: { url: "https://www.youtube.com/watch?v=ytDesktop03" },
        });
        await vi.waitFor(() => {
            flushSync();
            expect(host!.textContent).toContain("Desktop Fallback Title");
        });
        expect(host.textContent).toContain("Desktop Channel");
    });
});
