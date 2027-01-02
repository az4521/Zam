import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { mount, unmount, flushSync } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import TweetCard from "./TweetCard.svelte";
import { t } from "$lib/i18n";
import type { TweetEmbed, TweetMedia } from "$lib/utils/tweetEmbed";

let instance: Record<string, unknown> | null = null;
let host: HTMLElement;

// Everything is near the viewport.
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

function tweet(over: Partial<TweetEmbed>): TweetEmbed {
    return {
        url: "https://x.com/a/status/123",
        authorName: "A",
        authorHandle: "a",
        authorUrl: "https://x.com/a",
        text: "",
        segments: [],
        media: [],
        replyingTo: null,
        poll: null,
        quote: null,
        communityNote: null,
        translation: null,
        replies: null,
        reposts: null,
        likes: null,
        createdAt: null,
        ...over,
    };
}

const media = (kind: TweetMedia["kind"]): TweetMedia => ({
    kind,
    url: "https://video.example/v.mp4",
    width: 1280,
    height: 720,
});

function render(data: TweetEmbed) {
    instance = mount(TweetCard, { target: host, props: { tweet: data } });
    flushSync();
}

/** The elements around the card's one video that clip it to rounded corners. */
function roundedClips(): string[] {
    const videos = host.querySelectorAll("video");
    expect(videos).toHaveLength(1);
    const found: string[] = [];
    for (
        let el = videos[0].parentElement;
        el && el !== host;
        el = el.parentElement
    ) {
        const classes = [...el.classList];
        if (
            classes.includes("overflow-hidden") &&
            classes.some((c) => c.startsWith("rounded"))
        ) {
            found.push(el.className);
        }
    }
    return found;
}

// Windows gives a video no hardware overlay when a second rounded clip lies
// around it, and the video is rounded itself.
describe("TweetCard", () => {
    beforeEach(() => {
        vi.stubGlobal("IntersectionObserver", FakeObserver);
        host = document.createElement("div");
        document.body.appendChild(host);
    });
    afterEach(() => {
        if (instance) unmount(instance);
        instance = null;
        host.remove();
        vi.unstubAllGlobals();
    });

    it("puts no rounded clip around a GIF", () => {
        render(tweet({ media: [media("gif")] }));
        expect(roundedClips()).toEqual([]);
    });

    it("puts no rounded clip around a played video", () => {
        render(tweet({ media: [media("video")] }));
        host.querySelector<HTMLButtonElement>(
            `button[aria-label="${t("linkPreview.playVideo")}"]`,
        )!.click();
        flushSync();
        expect(roundedClips()).toEqual([]);
    });

    it("puts no rounded clip around a quoted post's GIF", () => {
        render(tweet({ quote: tweet({ media: [media("gif")] }) }));
        expect(roundedClips()).toEqual([]);
    });

    describe("sensitive media", () => {
        const avatarUrl = "https://a.example/avatar.jpg";
        const images = () =>
            [...host.querySelectorAll("img, video")].map(
                (el) => el.getAttribute("src") ?? el.getAttribute("poster"),
            );
        const show = () =>
            host.querySelector<HTMLButtonElement>(
                `button[aria-label="${t("mediaPreview.show")}"]`,
            );

        it("loads only when asked", () => {
            render(
                tweet({
                    avatarUrl,
                    sensitive: true,
                    media: [
                        { ...media("video"), thumbnail: "https://a.example/p" },
                        {
                            kind: "photo",
                            url: "https://a.example/large",
                            thumbnail: "https://a.example/small",
                        },
                        {
                            ...media("gif"),
                            thumbnail: "https://a.example/gif",
                        },
                    ],
                }),
            );
            expect(images()).toEqual([avatarUrl]);
            show()!.click();
            flushSync();
            expect(show()).toBeNull();
            expect(images()).toContain("https://a.example/p");
            expect(images()).toContain("https://a.example/small");
            expect(images()).toHaveLength(4);
        });

        it("holds a link's picture back, but not its title", () => {
            render(
                tweet({
                    sensitive: true,
                    card: {
                        image: "https://a.example/card",
                        title: "A link",
                        url: "https://b.example",
                        external: true,
                    },
                }),
            );
            expect(images()).toEqual([]);
            expect(host.textContent).toContain("A link");
            show()!.click();
            flushSync();
            expect(images()).toEqual(["https://a.example/card"]);
        });

        it("asks again for another post in the same card", () => {
            const post = tweet({ sensitive: true, media: [media("video")] });
            const shown = new SvelteMap([["tweet", post]]);
            instance = mount(TweetCard, {
                target: host,
                props: {
                    get tweet() {
                        return shown.get("tweet")!;
                    },
                },
            });
            flushSync();
            show()!.click();
            flushSync();
            expect(show()).toBeNull();
            shown.set("tweet", { ...post, url: "https://x.com/a/status/2" });
            flushSync();
            expect(show()).not.toBeNull();
        });

        it("has nothing to hold back in a post without media", () => {
            render(tweet({ sensitive: true }));
            expect(show()).toBeNull();
        });
    });
});
