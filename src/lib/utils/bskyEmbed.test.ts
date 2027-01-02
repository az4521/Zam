import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
    BSKY_API,
    bskyPostApiUrl,
    bskySegments,
    parseBskyThreadResponse,
} from "./bskyEmbed";
import type { TweetEmbed } from "./tweetEmbed";

// Real answers of the public API for posts of the bsky.app account, trimmed.
const DIR = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "__fixtures__/bsky-",
);

/** The parts of an answer that the tests change. */
interface RawPost {
    uri: string;
    author: { handle: string };
    record: { text: string; facets?: unknown };
    embed: {
        external: { title: string };
        record: RawPost & { embeds: unknown[] };
    };
}

function fixture(name: string): { thread: { post: RawPost } } {
    return JSON.parse(readFileSync(`${DIR}${name}.json`, "utf-8"));
}

/** The fixture with its post changed. */
function changed(name: string, change: (post: RawPost) => void) {
    const body = fixture(name);
    change(body.thread.post);
    return body;
}

const DID = "did:plc:z72i7hdynmk6r22z27h6tvur";
const VIDEO = `https://video.bsky.app/watch/did%3Aplc%3Az72i7hdynmk6r22z27h6tvur/bafkreihebihyhaivkhrvdkqrkpdvqsbjw5z5slso4mgrmxbihgnzby463m`;

describe("bskyPostApiUrl", () => {
    const api = (who: string, rkey: string) =>
        `${BSKY_API}?depth=0&parentHeight=1&uri=${encodeURIComponent(`at://${who}/app.bsky.feed.post/${rkey}`)}`;

    it("takes a post link with a handle or a DID", () => {
        expect(
            bskyPostApiUrl("https://bsky.app/profile/bsky.app/post/3n4pw"),
        ).toBe(api("bsky.app", "3n4pw"));
        expect(
            bskyPostApiUrl(`https://bsky.app/profile/${DID}/post/3n4pw`),
        ).toBe(api(DID, "3n4pw"));
        expect(
            bskyPostApiUrl(
                "https://bsky.app/profile/did:web:example.com/post/3n4pw",
            ),
        ).toBe(api("did:web:example.com", "3n4pw"));
    });

    it("takes www, http, the mirrors and anything after the post", () => {
        for (const url of [
            "https://www.bsky.app/profile/bsky.app/post/3n4pw",
            "http://bsky.app/profile/bsky.app/post/3n4pw",
            "https://fxbsky.app/profile/bsky.app/post/3n4pw",
            "https://vxbsky.app/profile/bsky.app/post/3n4pw",
            "https://bskyx.app/profile/bsky.app/post/3n4pw",
            "https://bsky.app/profile/bsky.app/post/3n4pw?ref=x",
            "https://bsky.app/profile/bsky.app/post/3n4pw/liked-by",
        ])
            expect(bskyPostApiUrl(url), url).toBe(api("bsky.app", "3n4pw"));
    });

    it("refuses everything that is no post link", () => {
        for (const url of [
            "https://bsky.app/profile/bsky.app",
            "https://bsky.app/profile/bsky.app/feed/whats-hot",
            "https://bsky.app.evil.com/profile/bsky.app/post/3n4pw",
            "https://evil.com/profile/bsky.app/post/3n4pw",
            "https://bsky.app/profile/did:key:abc/post/3n4pw",
            "https://bsky.app/profile/a%20b/post/3n4pw",
            "ftp://bsky.app/profile/bsky.app/post/3n4pw",
            "not a url",
        ])
            expect(bskyPostApiUrl(url), url).toBeNull();
    });
});

describe("bskySegments", () => {
    const link = (byteStart: unknown, byteEnd: unknown, uri = "https://a.b") =>
        feature(byteStart, byteEnd, {
            $type: "app.bsky.richtext.facet#link",
            uri,
        });
    const feature = (byteStart: unknown, byteEnd: unknown, f: unknown) => ({
        index: { byteStart, byteEnd },
        features: [f],
    });
    const TEXT = "héllo 🦋 link";

    it("counts a facet's range in UTF-8 bytes", () => {
        expect(bskySegments(TEXT, [link(12, 16)])).toEqual([
            { kind: "text", text: "héllo 🦋 " },
            { kind: "link", text: "link", href: "https://a.b" },
        ]);
    });

    it("leaves the text alone when a range cuts a character", () => {
        const plain = [{ kind: "text", text: TEXT }];
        expect(bskySegments(TEXT, [link(8, 16)])).toEqual(plain);
        expect(bskySegments(TEXT, [link(7, 9)])).toEqual(plain);
    });

    it("links mentions and tags", () => {
        expect(
            bskySegments("@me #c++", [
                feature(0, 3, {
                    $type: "app.bsky.richtext.facet#mention",
                    did: DID,
                }),
                feature(4, 8, {
                    $type: "app.bsky.richtext.facet#tag",
                    tag: "c++",
                }),
            ]),
        ).toEqual([
            {
                kind: "link",
                text: "@me",
                href: `https://bsky.app/profile/${DID}`,
            },
            { kind: "text", text: " " },
            {
                kind: "link",
                text: "#c++",
                href: "https://bsky.app/hashtag/c%2B%2B",
            },
        ]);
    });

    it("sorts facets and skips one that overlaps", () => {
        expect(
            bskySegments("one two", [
                link(4, 7, "https://two"),
                link(0, 3, "https://one"),
                link(2, 5, "https://no"),
            ]),
        ).toEqual([
            { kind: "link", text: "one", href: "https://one" },
            { kind: "text", text: " " },
            { kind: "link", text: "two", href: "https://two" },
        ]);
    });

    it("skips facets that are out of range or have no usable target", () => {
        const plain = [{ kind: "text", text: "one two" }];
        for (const facet of [
            link(0, 99),
            link(-1, 3),
            link(3, 3),
            link(0.5, 3),
            link("0", 3),
            link(0, 3, "javascript:alert(1)"),
            feature(0, 3, {
                $type: "app.bsky.richtext.facet#mention",
                did: "x/../y",
            }),
            feature(0, 3, { $type: "app.bsky.richtext.facet#other" }),
            { index: { byteStart: 0, byteEnd: 3 } },
            null,
            "x",
        ])
            expect(bskySegments("one two", [facet])).toEqual(plain);
        expect(bskySegments("one two", { 0: link(0, 3) })).toEqual(plain);
        expect(bskySegments("", [])).toEqual([]);
    });
});

describe("parseBskyThreadResponse", () => {
    it("reads a video post", () => {
        const embed = parseBskyThreadResponse(fixture("video"))!;
        expect(embed).toMatchObject({
            source: "bluesky",
            url: "https://bsky.app/profile/bsky.app/post/3n4pwhcnzok2b",
            authorName: "Bluesky",
            authorHandle: "bsky.app",
            authorUrl: "https://bsky.app/profile/bsky.app",
            replyingTo: null,
            quote: null,
            poll: null,
            communityNote: null,
            translation: null,
            replies: 1022,
            reposts: 3660,
            likes: 12217,
            createdAt: Date.parse("2026-12-15T17:01:04.314Z"),
        });
        expect(embed.avatarUrl).toContain("https://cdn.bsky.app/img/avatar/");
        expect(embed.text).toContain("Post editing is here in beta!");
        expect(embed.sensitive).toBeUndefined();
        expect(embed.media).toEqual([
            {
                kind: "video",
                url: `${VIDEO}/playlist.m3u8`,
                thumbnail: `${VIDEO}/thumbnail.jpg`,
                width: 1080,
                height: 1620,
                alt: expect.stringContaining("edit button"),
            },
        ]);
    });

    it("scales a size that is only a ratio", () => {
        const body = changed("video", (p) => {
            Object.assign(p.embed, {
                aspectRatio: { width: 9, height: 16 },
            });
        });
        expect(parseBskyThreadResponse(body)!.media[0]).toMatchObject({
            width: 720,
            height: 1280,
        });
        const none = changed("video", (p) => {
            Object.assign(p.embed, {
                aspectRatio: { width: 0, height: "16" },
            });
        });
        const item = parseBskyThreadResponse(none)!.media[0];
        expect(item.width).toBeUndefined();
        expect(item.height).toBeUndefined();
    });

    it("reads pictures, with the small one as the thumbnail", () => {
        const embed = parseBskyThreadResponse(fixture("images"))!;
        expect(embed.media).toHaveLength(1);
        expect(embed.media[0]).toMatchObject({
            kind: "photo",
            width: 2400,
            height: 2400,
            alt: expect.stringContaining("Germ DM button"),
        });
        expect(embed.media[0].url).toContain("/feed_fullsize/");
        expect(embed.media[0].thumbnail).toContain("/feed_thumbnail/");
        expect(embed.segments.at(-1)).toEqual({
            kind: "link",
            text: "@germnetwork.com",
            href: "https://bsky.app/profile/did:plc:4yvwfwxfz5sney4twepuzdu7",
        });
    });

    it("keeps the size of a small picture", () => {
        const body = changed("images", (p) => {
            const [image] = (p.embed as unknown as { images: object[] }).images;
            Object.assign(image, { aspectRatio: { width: 600, height: 400 } });
        });
        expect(parseBskyThreadResponse(body)!.media[0]).toMatchObject({
            width: 600,
            height: 400,
        });
    });

    it("reads a gallery", () => {
        const { media } = parseBskyThreadResponse(fixture("gallery"))!;
        expect(media.length).toBeGreaterThan(4);
        for (const item of media) {
            expect(item.kind).toBe("photo");
            expect(item.url).toContain("/feed_fullsize/");
            expect(item.thumbnail).toContain("/feed_thumbnail/");
        }
    });

    it("links to the DID of an author whose handle is broken", () => {
        const body = changed("reply", (p) => {
            p.author.handle = "handle.invalid";
        });
        expect(parseBskyThreadResponse(body)).toMatchObject({
            authorHandle: "handle.invalid",
            authorUrl: `https://bsky.app/profile/${DID}`,
            url: `https://bsky.app/profile/${DID}/post/3n4va3utq242r`,
        });
    });

    it("shows a link's picture as the card", () => {
        const embed = parseBskyThreadResponse(fixture("external"))!;
        expect(embed.media).toEqual([]);
        expect(embed.card).toMatchObject({
            title: "Atmochi",
            url: "https://atmochi.pet",
            external: true,
            image: expect.stringContaining("/feed_thumbnail/"),
        });
    });

    it("adds a link without a picture to the text", () => {
        const embed = parseBskyThreadResponse(fixture("external-no-thumb"))!;
        expect(embed.card).toBeUndefined();
        expect(embed.text.endsWith("@status.bsky.app.\nBluesky")).toBe(true);
        expect(embed.segments.slice(-2)).toEqual([
            { kind: "text", text: ".\n" },
            { kind: "link", text: "Bluesky", href: "https://status.bsky.app" },
        ]);
        const bare = changed("external-no-thumb", (p) => {
            p.record.text = "";
            delete p.record.facets;
            p.embed.external.title = " ";
        });
        expect(parseBskyThreadResponse(bare)!.segments).toEqual([
            {
                kind: "link",
                text: "https://status.bsky.app",
                href: "https://status.bsky.app",
            },
        ]);
    });

    it("reads a quoted post with its media, but not what that one quotes", () => {
        const body = changed("quote", (p) => {
            p.embed.record.embeds = [
                {
                    $type: "app.bsky.embed.recordWithMedia#view",
                    media: p.embed.record.embeds[0],
                    record: { record: structuredClone(p.embed.record) },
                },
            ];
        });
        for (const b of [fixture("quote"), body]) {
            const quote = parseBskyThreadResponse(b)!.quote as TweetEmbed;
            expect(quote).toMatchObject({
                url: "https://bsky.app/profile/bsky.app/post/3n4pwhcnzok2b",
                likes: 12217,
                quote: null,
            });
            expect(quote.text).toContain("Post editing is here in beta!");
            expect(quote.media[0].url).toBe(`${VIDEO}/playlist.m3u8`);
        }
    });

    it("reads a post with both media and a quote", () => {
        const body = changed("images", (p) => {
            Object.assign(p, {
                embed: {
                    $type: "app.bsky.embed.recordWithMedia#view",
                    media: p.embed,
                    record: fixture("quote").thread.post.embed,
                },
            });
        });
        const embed = parseBskyThreadResponse(body)!;
        expect(embed.media[0].kind).toBe("photo");
        expect((embed.quote as TweetEmbed).authorHandle).toBe("bsky.app");
    });

    it("says that a quoted post is not available", () => {
        for (const kind of ["viewNotFound", "viewBlocked", "viewDetached"]) {
            const body = changed("quote", (p) => {
                Object.assign(p.embed, {
                    record: {
                        $type: `app.bsky.embed.record#${kind}`,
                        uri: p.embed.record.uri,
                    },
                });
            });
            expect(parseBskyThreadResponse(body)!.quote).toEqual({
                tombstone: "",
            });
        }
        const feed = changed("quote", (p) => {
            Object.assign(p.embed, {
                record: { $type: "app.bsky.feed.defs#generatorView" },
            });
        });
        expect(parseBskyThreadResponse(feed)!.quote).toBeNull();
    });

    it("names who a reply answers", () => {
        expect(parseBskyThreadResponse(fixture("reply"))!.replyingTo).toEqual({
            handle: "bsky.app",
            url: "https://bsky.app/profile/bsky.app",
        });
    });

    it("does not show a post that is not for logged-out people", () => {
        for (const val of ["!no-unauthenticated", "!hide"]) {
            const labels = [{ val }];
            for (const on of ["post", "author"]) {
                const own = changed("quote", (p) => {
                    Object.assign(on === "post" ? p : p.author, { labels });
                });
                expect(parseBskyThreadResponse(own)).toBeNull();
                const quoted = changed("quote", (p) => {
                    const q = p.embed.record;
                    Object.assign(on === "post" ? q : q.author, { labels });
                });
                expect(parseBskyThreadResponse(quoted)!.quote).toEqual({
                    tombstone: "",
                });
            }
        }
    });

    it("marks adult and graphic media, unless the label was taken back", () => {
        for (const val of [
            "porn",
            "sexual",
            "nudity",
            "sexual-figurative",
            "graphic-media",
            "gore",
            "self-harm",
        ]) {
            const sensitive = (label: object) =>
                parseBskyThreadResponse(
                    changed("video", (p) => {
                        Object.assign(p, { labels: [label] });
                    }),
                )!.sensitive;
            expect(sensitive({ val })).toBe(true);
            expect(sensitive({ val, neg: true })).toBeUndefined();
        }
    });

    it("takes nothing unsafe and never throws", () => {
        const bad = changed("video", (p) => {
            Object.assign(p.embed, { playlist: "javascript:alert(1)" });
        });
        expect(parseBskyThreadResponse(bad)!.media).toEqual([]);
        const images = changed("images", (p) => {
            Object.assign(p.embed, {
                images: [null, "x", { fullsize: "http://a/b" }],
            });
        });
        expect(parseBskyThreadResponse(images)!.media).toEqual([]);
        for (const body of [
            changed("video", (p) => Object.assign(p, { author: undefined })),
            changed("video", (p) => (p.author.handle = "a/../b")),
            changed("video", (p) => (p.uri = "at://x")),
            { thread: { $type: "app.bsky.feed.defs#notFoundPost" } },
            { error: "NotFound" },
            "body",
            null,
            [],
        ])
            expect(parseBskyThreadResponse(body)).toBeNull();
        const odd = changed("video", (p) => {
            Object.assign(p, {
                record: "x",
                embed: [],
                labels: { val: "porn" },
                likeCount: -1,
            });
        });
        expect(parseBskyThreadResponse(odd)).toMatchObject({
            text: "",
            segments: [],
            media: [],
            likes: null,
            createdAt: null,
        });
    });
});
