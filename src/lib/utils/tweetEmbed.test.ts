import { describe, expect, it } from "vitest";
import {
    compactCount,
    fxStatusApiUrl,
    isQuoteTombstone,
    MAX_TWEET_MEDIA,
    normalizeTweetHost,
    parseFxStatusResponse,
    tweetPhotoThumb,
    tweetSegments,
} from "./tweetEmbed";

const author = {
    screen_name: "someone",
    name: "Some One",
    url: "https://x.com/someone",
    avatar_url: "https://pbs.twimg.com/profile_images/1/a_200x200.jpg",
};

function status(extra: Record<string, unknown> = {}) {
    return {
        type: "status",
        url: "https://x.com/someone/status/123",
        id: "123",
        text: "hello",
        author,
        replies: 1,
        reposts: 2,
        likes: 3,
        created_timestamp: 1700000000,
        media: {},
        replying_to: null,
        community_note: null,
        ...extra,
    };
}

describe("fxStatusApiUrl", () => {
    it("maps status links on X and its mirrors", () => {
        for (const u of [
            "https://x.com/someone/status/123",
            "https://twitter.com/someone/status/123?s=20",
            "https://www.twitter.com/someone/status/123/photo/1",
            "https://mobile.twitter.com/someone/statuses/123",
            "https://fxtwitter.com/someone/status/123",
            "https://fixupx.com/i/status/123",
            "https://x.com/i/web/status/123",
        ]) {
            expect(fxStatusApiUrl(u)).toBe(
                "https://api.fxtwitter.com/2/status/123",
            );
        }
    });

    it("maps links on hosts a plugin added", () => {
        const url = "https://www.mirror.example/someone/status/123#m";
        expect(fxStatusApiUrl(url)).toBeNull();
        expect(fxStatusApiUrl(url, ["mirror.example"])).toBe(
            "https://api.fxtwitter.com/2/status/123",
        );
        expect(
            fxStatusApiUrl("https://mirror.example/about", ["mirror.example"]),
        ).toBeNull();
    });

    it("normalizes a host or a pasted URL", () => {
        expect(normalizeTweetHost(" WWW.Mirror.Example ")).toBe(
            "mirror.example",
        );
        expect(normalizeTweetHost("https://mirror.example/a/status/1")).toBe(
            "mirror.example",
        );
        for (const bad of ["", "not a host", null, 3])
            expect(normalizeTweetHost(bad)).toBeNull();
    });

    it("asks for a translation when the link ends in a language", () => {
        const api = "https://api.fxtwitter.com/2/status/123?lang=";
        expect(fxStatusApiUrl("https://fxtwitter.com/a/status/123/en")).toBe(
            `${api}en`,
        );
        expect(fxStatusApiUrl("https://fixupx.com/a/status/123/pt-BR/")).toBe(
            `${api}pt-br`,
        );
        expect(fxStatusApiUrl("https://x.com/a/status/123/photo/1/ja")).toBe(
            `${api}ja`,
        );
        expect(fxStatusApiUrl("https://x.com/a/status/123/photo/1")).toBe(
            "https://api.fxtwitter.com/2/status/123",
        );
    });

    it("ignores other links", () => {
        expect(fxStatusApiUrl("https://x.com/someone")).toBeNull();
        expect(fxStatusApiUrl("https://x.com.evil.example/a/status/1")).toBe(
            null,
        );
        expect(fxStatusApiUrl("not a url")).toBeNull();
    });
});

describe("tweetSegments", () => {
    it("keeps newlines in plain text", () => {
        expect(tweetSegments("a\n\nb")).toEqual([
            { kind: "text", text: "a\n\nb" },
        ]);
    });

    it("links URLs, mentions and hashtags", () => {
        const segs = tweetSegments(
            "hi @jack see https://example.com/x. #Tag",
            new Map([["https://example.com/x", "example.com/x"]]),
        );
        expect(segs).toEqual([
            { kind: "text", text: "hi " },
            { kind: "link", text: "@jack", href: "https://x.com/jack" },
            { kind: "text", text: " see " },
            {
                kind: "link",
                text: "example.com/x",
                href: "https://example.com/x",
            },
            { kind: "text", text: ". " },
            {
                kind: "link",
                text: "#Tag",
                href: "https://x.com/hashtag/Tag",
            },
        ]);
    });

    it("does not link emails, URL fragments or number hashtags", () => {
        const segs = tweetSegments("mail a@b.com #1 x&#39;s");
        expect(segs).toEqual([
            { kind: "text", text: "mail a@b.com #1 x&#39;s" },
        ]);
    });

    it("keeps a balanced closing paren in a URL", () => {
        const segs = tweetSegments("(see https://en.wikipedia.org/wiki/A_(b))");
        expect(segs[1]).toEqual({
            kind: "link",
            text: "https://en.wikipedia.org/wiki/A_(b)",
            href: "https://en.wikipedia.org/wiki/A_(b)",
        });
        expect(segs[2]).toEqual({ kind: "text", text: ")" });
    });

    it("links non-Latin hashtags", () => {
        const segs = tweetSegments("#日本語");
        expect(segs[0]).toMatchObject({ kind: "link", text: "#日本語" });
    });
});

describe("parseFxStatusResponse", () => {
    it("parses a plain tweet", () => {
        const t = parseFxStatusResponse({ code: 200, status: status() })!;
        expect(t.authorName).toBe("Some One");
        expect(t.authorHandle).toBe("someone");
        expect(t.text).toBe("hello");
        expect(t.likes).toBe(3);
        expect(t.createdAt).toBe(1700000000000);
        expect(t.quote).toBeNull();
    });

    it("parses media in posted order, GIFs as video", () => {
        const t = parseFxStatusResponse({
            status: status({
                media: {
                    all: [
                        {
                            type: "photo",
                            url: "https://pbs.twimg.com/media/a.jpg?name=orig",
                            width: 10,
                            height: 20,
                            altText: "alt",
                        },
                        {
                            type: "gif",
                            url: "https://video.twimg.com/tweet_video/b.mp4",
                            thumbnail_url: "https://pbs.twimg.com/b.jpg",
                            duration: 1,
                        },
                        {
                            type: "video",
                            url: "javascript:alert(1)",
                        },
                    ],
                },
            }),
        })!;
        expect(t.media).toEqual([
            {
                kind: "photo",
                url: "https://pbs.twimg.com/media/a.jpg?name=orig",
                width: 10,
                height: 20,
                thumbnail: undefined,
                alt: "alt",
            },
            {
                kind: "gif",
                url: "https://video.twimg.com/tweet_video/b.mp4",
                width: undefined,
                height: undefined,
                thumbnail: "https://pbs.twimg.com/b.jpg",
                alt: undefined,
            },
        ]);
    });

    it("nests a quote one level deep", () => {
        const t = parseFxStatusResponse({
            status: status({
                quote: status({
                    url: "https://x.com/other/status/9",
                    text: "quoted\nline",
                    quote: status({ text: "too deep" }),
                }),
            }),
        })!;
        expect(t.quote && !isQuoteTombstone(t.quote)).toBe(true);
        const q = t.quote as Exclude<typeof t.quote, null>;
        if (isQuoteTombstone(q)) throw new Error("tombstone");
        expect(q.text).toBe("quoted\nline");
        expect(q.quote).toBeNull();
    });

    it("keeps an unavailable quote as a tombstone", () => {
        const t = parseFxStatusResponse({
            status: status({
                quote: {
                    type: "tombstone",
                    message: "This post is unavailable.",
                },
            }),
        })!;
        expect(t.quote).toEqual({
            tombstone: "This post is unavailable.",
            url: undefined,
        });
    });

    it("parses replies, polls and community notes", () => {
        const t = parseFxStatusResponse({
            status: status({
                replying_to: {
                    screen_name: "parent",
                    url: "https://x.com/parent/status/1",
                },
                poll: {
                    choices: [
                        { label: "Yes", count: 3, percentage: 75 },
                        { label: "No", count: 1, percentage: 250 },
                    ],
                    total_votes: 4,
                    ends_at: "2020-01-01T00:00:00Z",
                },
                community_note: {
                    text: "context https://example.com",
                    facets: [],
                },
            }),
        })!;
        expect(t.replyingTo).toEqual({
            handle: "parent",
            url: "https://x.com/parent/status/1",
        });
        expect(t.poll).toEqual({
            choices: [
                { label: "Yes", percentage: 75 },
                { label: "No", percentage: 100 },
            ],
            totalVotes: 4,
            endsAt: Date.parse("2020-01-01T00:00:00Z"),
        });
        expect(t.communityNote?.[1]).toEqual({
            kind: "link",
            text: "https://example.com",
            href: "https://example.com",
        });
    });

    describe("hidden reply mentions", () => {
        const text = "@parent pay to play\ngo to @OpenRouter";
        const reply = (extra: Record<string, unknown> = {}) =>
            status({
                text,
                raw_text: { text, display_text_range: [8, 38], facets: [] },
                replying_to: { screen_name: "parent" },
                ...extra,
            });

        it("drops them from a reply, quoted or not", () => {
            const shown = "pay to play\ngo to @OpenRouter";
            const t = parseFxStatusResponse({
                status: reply({ quote: reply() }),
            })!;
            expect(t.text).toBe(shown);
            expect(t.segments[0]).toEqual({
                kind: "text",
                text: "pay to play\ngo to ",
            });
            if (!t.quote || isQuoteTombstone(t.quote)) throw new Error("quote");
            expect(t.quote.text).toBe(shown);
        });

        it("drops them from the translation", () => {
            const t = parseFxStatusResponse({
                status: reply({
                    translation: {
                        text: "@parent hola",
                        source_lang: "en",
                        target_lang: "es",
                    },
                }),
            })!;
            expect(t.translation?.text).toBe("hola");
        });

        it("leaves nothing when the reply is only media", () => {
            const t = parseFxStatusResponse({
                status: reply({
                    text: "@parent",
                    raw_text: {
                        text: "@parent https://t.co/abc",
                        display_text_range: [8, 8],
                    },
                }),
            })!;
            expect(t.text).toBe("");
            expect(t.segments).toEqual([]);
        });

        it("keeps a mention the author typed", () => {
            const typed = reply({
                raw_text: { text, display_text_range: [0, 38] },
            });
            expect(parseFxStatusResponse({ status: typed })!.text).toBe(text);
        });

        it("keeps them when the card has no reply line", () => {
            const orphan = reply({ replying_to: null });
            expect(parseFxStatusResponse({ status: orphan })!.text).toBe(text);
        });
    });

    it("parses a translation", () => {
        const t = parseFxStatusResponse({
            status: status({
                text: "こんにちは",
                translation: {
                    text: "hello @jack",
                    source_lang: "ja",
                    target_lang: "en",
                    source_lang_en: "Japanese",
                },
            }),
        })!;
        expect(t.translation).toEqual({
            sourceLang: "ja",
            sourceLangName: "Japanese",
            text: "hello @jack",
            segments: [
                { kind: "text", text: "hello " },
                { kind: "link", text: "@jack", href: "https://x.com/jack" },
            ],
        });
        expect(parseFxStatusResponse({ status: status() })!.translation).toBe(
            null,
        );
        // Already in the target language.
        expect(
            parseFxStatusResponse({
                status: status({
                    translation: {
                        text: "hello",
                        source_lang: "en",
                        target_lang: "en",
                    },
                }),
            })!.translation,
        ).toBeNull();
    });

    it("refuses malformed or non-https statuses", () => {
        expect(parseFxStatusResponse(null)).toBeNull();
        expect(parseFxStatusResponse({ code: 404 })).toBeNull();
        expect(
            parseFxStatusResponse({
                status: status({ url: "javascript:alert(1)" }),
            }),
        ).toBeNull();
        expect(
            parseFxStatusResponse({ status: status({ author: {} }) }),
        ).toBeNull();
    });
});

describe("helpers", () => {
    it("asks pbs.twimg.com for a medium photo", () => {
        expect(
            tweetPhotoThumb("https://pbs.twimg.com/media/a.jpg?name=orig"),
        ).toBe("https://pbs.twimg.com/media/a.jpg?name=medium");
        expect(tweetPhotoThumb("https://example.com/a.jpg")).toBe(
            "https://example.com/a.jpg",
        );
    });

    it("compacts counts", () => {
        expect(compactCount(1234, "en")).toBe("1.2K");
        expect(compactCount(12, "en")).toBe("12");
    });
});
describe("card images", () => {
    const img =
        "https://pbs.twimg.com/card_img/2122691233717817344/W04J7qqN?format=jpg&name=800x419";

    it("takes a link card's image with its dims, title and target", () => {
        const t = parseFxStatusResponse({
            status: status({
                card: {
                    url: "https://on.example/wq319j",
                    title: "2026: Pictures of the Year",
                    description: "d",
                    domain: "example.com",
                    image: { width: 800, height: 419, url: img, alt: "alt" },
                },
            }),
        })!;
        expect(t.card).toEqual({
            image: img,
            width: 800,
            height: 419,
            title: "2026: Pictures of the Year",
            url: "https://on.example/wq319j",
        });
        expect(t.card?.external).toBeUndefined();
    });

    it("leaves title and target out when the card has none", () => {
        const t = parseFxStatusResponse({
            status: status({
                card: { image: { width: 10, height: 5, url: img } },
            }),
        })!;
        expect(t.card?.image).toBe(img);
        expect(t.card?.title).toBeUndefined();
        expect(t.card?.url).toBeUndefined();
    });

    it("takes a video thumbnail from media.external, linking to it", () => {
        const t = parseFxStatusResponse({
            status: status({
                media: {
                    external: {
                        type: "video",
                        url: "https://www.youtube.com/embed/YeA17Ex3lcE",
                        width: 1280,
                        height: 720,
                        thumbnail_url:
                            "https://img.youtube.com/vi/YeA17Ex3lcE/maxresdefault.jpg",
                    },
                },
            }),
        })!;
        expect(t.card).toEqual({
            image: "https://img.youtube.com/vi/YeA17Ex3lcE/maxresdefault.jpg",
            width: 1280,
            height: 720,
            url: "https://www.youtube.com/embed/YeA17Ex3lcE",
            external: true,
        });
    });

    it("prefers a link card over media.external", () => {
        const t = parseFxStatusResponse({
            status: status({
                card: { image: { url: img } },
                media: {
                    external: {
                        url: "https://www.youtube.com/embed/x",
                        thumbnail_url: "https://img.youtube.com/vi/x/0.jpg",
                    },
                },
            }),
        })!;
        expect(t.card?.image).toBe(img);
    });

    it("takes an article cover when there is no card", () => {
        const t = parseFxStatusResponse({
            status: status({
                article: {
                    title: "Elections Portal",
                    cover_media: {
                        media_info: {
                            original_img_url:
                                "https://pbs.twimg.com/media/cover.jpg",
                            original_img_width: 1200,
                            original_img_height: 630,
                        },
                    },
                },
            }),
        })!;
        expect(t.card).toEqual({
            image: "https://pbs.twimg.com/media/cover.jpg",
            width: 1200,
            height: 630,
            title: "Elections Portal",
        });
    });

    it("drops a card with an empty cover or no picture", () => {
        expect(
            parseFxStatusResponse({
                status: status({
                    article: { title: "t", cover_media: {} },
                }),
            })!.card,
        ).toBeUndefined();
        expect(
            parseFxStatusResponse({ status: status({ card: { title: "x" } }) })!
                .card,
        ).toBeUndefined();
    });

    it("drops malformed or non-https card images", () => {
        const bad = [
            "http://pbs.twimg.com/card_img/1/a.jpg",
            "javascript:alert(1)",
            "not a url",
            42,
        ];
        for (const url of bad) {
            expect(
                parseFxStatusResponse({
                    status: status({ card: { image: { url } } }),
                })!.card,
            ).toBeUndefined();
        }
        expect(
            parseFxStatusResponse({
                status: status({
                    media: {
                        external: {
                            url: "https://www.youtube.com/embed/x",
                            thumbnail_url: "http://img.youtube.com/a.jpg",
                        },
                    },
                }),
            })!.card,
        ).toBeUndefined();
    });

    it("drops a non-https card link but keeps the image", () => {
        const t = parseFxStatusResponse({
            status: status({
                card: { url: "javascript:alert(1)", image: { url: img } },
            }),
        })!;
        expect(t.card?.image).toBe(img);
        expect(t.card?.url).toBeUndefined();
    });
});

describe("media count", () => {
    function photos(n: number) {
        return Array.from({ length: n }, (_, i) => ({
            type: "photo",
            url: `https://pbs.twimg.com/media/p${i}.jpg`,
            width: 1000,
            height: 800,
        }));
    }

    it("keeps all twenty images of a post, in posted order", () => {
        const t = parseFxStatusResponse({
            status: status({ media: { all: photos(20) } }),
        })!;
        expect(t.media).toHaveLength(20);
        expect(t.media[0].url).toBe("https://pbs.twimg.com/media/p0.jpg");
        expect(t.media[19].url).toBe("https://pbs.twimg.com/media/p19.jpg");
    });

    it("caps a post at MAX_TWEET_MEDIA items", () => {
        const t = parseFxStatusResponse({
            status: status({ media: { all: photos(MAX_TWEET_MEDIA + 5) } }),
        })!;
        expect(t.media).toHaveLength(MAX_TWEET_MEDIA);
        expect(MAX_TWEET_MEDIA).toBe(20);
    });
});
