import { describe, it, expect } from "vitest";
import {
    buildFormattedBody,
    emoticonsFromHtml,
    isRoomLinkEntry,
    mentionsFromHtml,
} from "./messageBody";

const empty = { mentions: new Map<string, string>(), customEmojis: [] };

describe("buildFormattedBody", () => {
    it("applies markdown (bold), no mentions", () => {
        const r = buildFormattedBody("**bold**", empty);
        expect(r.html).toContain("<strong>bold</strong>");
        expect(r.mentionedUserIds).toEqual([]);
    });

    it("applies markdown (italic)", () => {
        const r = buildFormattedBody("*italic*", empty);
        expect(r.html).toContain("<em>italic</em>");
    });

    it("returns null html when nothing is applied", () => {
        const r = buildFormattedBody("hello", empty);
        expect(r.html).toBeNull();
        expect(r.mentionedUserIds).toEqual([]);
    });

    it("sends custom emoji whose name has a dash", () => {
        const customEmojis = [{ shortcode: "my-cat", mxcUrl: "mxc://hs/cat" }];
        const { html } = buildFormattedBody("hi :my-cat:", {
            ...empty,
            customEmojis,
        });
        expect(html).toContain('src="mxc://hs/cat" alt="my-cat"');
        expect(emoticonsFromHtml(html)).toEqual(customEmojis);
    });

    it("sends a custom emoji right after an unfinished name", () => {
        const { html } = buildFormattedBody(":sm:cat:", {
            ...empty,
            customEmojis: [{ shortcode: "cat", mxcUrl: "mxc://hs/cat" }],
        });
        expect(html).toMatch(/^:sm<img [^>]*alt="cat"[^>]*>$/);
    });

    it("sends the emoji the message box shows when two share a colon", () => {
        const { html } = buildFormattedBody(":cat:cat: :sm:cat/pack:", {
            ...empty,
            customEmojis: [
                { shortcode: "cat", mxcUrl: "mxc://hs/cat" },
                { shortcode: "sm", mxcUrl: "mxc://hs/sm" },
                { shortcode: "cat", token: "cat/pack", mxcUrl: "mxc://hs/c2" },
            ],
        });
        expect(html?.replace(/<img [^>]*src="([^"]*)"[^>]*>/g, "[$1]")).toBe(
            ":cat[mxc://hs/cat] :sm[mxc://hs/c2]",
        );
    });

    it("substitutes a mention token present in the text", () => {
        const r = buildFormattedBody("hi @alice", {
            mentions: new Map([["@alice", "@alice:hs"]]),
            customEmojis: [],
        });
        expect(r.html).toContain(
            '<a href="https://matrix.to/#/%40alice%3Ahs">@alice</a>',
        );
        expect(r.mentionedUserIds).toEqual(["@alice:hs"]);
    });

    it("does not substitute a mapped token absent from the text", () => {
        const r = buildFormattedBody("hello world", {
            mentions: new Map([["@alice", "@alice:hs"]]),
            customEmojis: [],
        });
        expect(r.html).toBeNull();
        expect(r.mentionedUserIds).toEqual([]);
    });

    it("respects token boundaries (@alicia / @alice:hs do not match @alice)", () => {
        const mentions = new Map([["@alice", "@alice:hs"]]);
        const a = buildFormattedBody("@alicia", { mentions, customEmojis: [] });
        expect(a.html ?? "").not.toContain("matrix.to");
        expect(a.mentionedUserIds).toEqual([]);
        const b = buildFormattedBody("@alice:hs", {
            mentions,
            customEmojis: [],
        });
        expect(b.html ?? "").not.toContain("matrix.to");
        expect(b.mentionedUserIds).toEqual([]);
    });

    it("dedupes a userId referenced by two tokens", () => {
        const r = buildFormattedBody("@alice @bob", {
            mentions: new Map([
                ["@alice", "@same:hs"],
                ["@bob", "@same:hs"],
            ]),
            customEmojis: [],
        });
        expect(r.mentionedUserIds).toEqual(["@same:hs"]);
    });

    it("substitutes a known custom-emoji shortcode", () => {
        const r = buildFormattedBody(":party:", {
            mentions: new Map(),
            customEmojis: [{ shortcode: "party", mxcUrl: "mxc://h/x" }],
        });
        expect(r.html).toContain('<img data-mx-emoticon src="mxc://h/x"');
    });

    it("leaves an unknown shortcode as literal text (no img)", () => {
        const r = buildFormattedBody(":party:", {
            mentions: new Map(),
            customEmojis: [],
        });
        expect(r.html ?? "").not.toContain("<img");
    });

    it("applies markdown + mention + emoji together, links intact", () => {
        const r = buildFormattedBody("**hi** @alice :party:", {
            mentions: new Map([["@alice", "@a:hs"]]),
            customEmojis: [{ shortcode: "party", mxcUrl: "mxc://h/x" }],
        });
        expect(r.html).toContain("<strong>hi</strong>");
        expect(r.html).toContain(
            '<a href="https://matrix.to/#/%40a%3Ahs">@alice</a>',
        );
        expect(r.html).toContain('<img data-mx-emoticon src="mxc://h/x"');
        expect(r.mentionedUserIds).toEqual(["@a:hs"]);
    });
});

describe("buildFormattedBody — typed @user:server mentions (memberIds)", () => {
    it("notifies and links a typed MXID that is a room member", () => {
        const r = buildFormattedBody("ping @_ooye_mystravil:matrix.hs hi", {
            mentions: new Map(),
            customEmojis: [],
            memberIds: new Set(["@_ooye_mystravil:matrix.hs"]),
        });
        expect(r.mentionedUserIds).toEqual(["@_ooye_mystravil:matrix.hs"]);
        expect(r.html).toContain(
            '<a href="https://matrix.to/#/%40_ooye_mystravil%3Amatrix.hs">@_ooye_mystravil:matrix.hs</a>',
        );
    });

    it("ignores a typed MXID that is NOT a member (no accidental pings)", () => {
        const r = buildFormattedBody("mailing @nobody:elsewhere.hs", {
            mentions: new Map(),
            customEmojis: [],
            memberIds: new Set(["@someone:matrix.hs"]),
        });
        expect(r.mentionedUserIds).toEqual([]);
        expect(r.html ?? "").not.toContain("matrix.to");
    });

    it("leaves typed MXIDs alone when no memberIds are supplied (legacy)", () => {
        const r = buildFormattedBody("@alice:hs", {
            mentions: new Map(),
            customEmojis: [],
        });
        expect(r.mentionedUserIds).toEqual([]);
        expect(r.html ?? "").not.toContain("matrix.to");
    });

    it("peels trailing sentence punctuation off the MXID", () => {
        const r = buildFormattedBody("cc @alice:hs.tld, thanks", {
            mentions: new Map(),
            customEmojis: [],
            memberIds: new Set(["@alice:hs.tld"]),
        });
        expect(r.mentionedUserIds).toEqual(["@alice:hs.tld"]);
        expect(r.html).toContain(
            '<a href="https://matrix.to/#/%40alice%3Ahs.tld">@alice:hs.tld</a>,',
        );
    });

    it("dedupes when the same user is both a pill and a typed MXID", () => {
        const r = buildFormattedBody("hi @alice and @alice:hs", {
            mentions: new Map([["@alice", "@alice:hs"]]),
            customEmojis: [],
            memberIds: new Set(["@alice:hs"]),
        });
        expect(r.mentionedUserIds).toEqual(["@alice:hs"]);
    });

    it("notifies both a pill mention and a separate typed member", () => {
        const r = buildFormattedBody("@alice ping @bob:hs", {
            mentions: new Map([["@alice", "@alice:hs"]]),
            customEmojis: [],
            memberIds: new Set(["@bob:hs"]),
        });
        expect(new Set(r.mentionedUserIds)).toEqual(
            new Set(["@alice:hs", "@bob:hs"]),
        );
    });
});

describe("emoticonsFromHtml", () => {
    it("recovers emotes with or without colons in alt", () => {
        expect(
            emoticonsFromHtml(
                'hi <img data-mx-emoticon src="mxc://hs/a" alt="blob" height="32" /> ' +
                    '<img src="mxc://hs/b" alt=":cat:" data-mx-emoticon>',
            ),
        ).toEqual([
            { shortcode: "blob", mxcUrl: "mxc://hs/a" },
            { shortcode: "cat", mxcUrl: "mxc://hs/b" },
        ]);
    });

    it("sends the description as alt and the shortcode as title", () => {
        const emote = {
            shortcode: "cat-wave",
            mxcUrl: "mxc://h/x",
            body: 'a "cat": $& :dog: @alice #1',
        };
        const dog = { shortcode: "dog", mxcUrl: "mxc://h/d" };
        const { html } = buildFormattedBody(":cat-wave: :dog: @alice", {
            mentions: new Map([["@alice", "@alice:hs"]]),
            customEmojis: [emote, dog],
        });
        expect(html?.match(/<img/g)).toHaveLength(2);
        expect(html?.match(/<a /g)).toHaveLength(1);
        expect(html).toContain('title="cat-wave" height="32"');
        expect(emoticonsFromHtml(html)).toEqual([emote, dog]);
    });

    it("tells emotes with the same shortcode apart by pack", () => {
        const { html } = buildFormattedBody(":cat_a: :cat_a/my_pack:", {
            mentions: new Map(),
            customEmojis: [
                { shortcode: "cat_a", mxcUrl: "mxc://h/1" },
                {
                    shortcode: "cat_a",
                    mxcUrl: "mxc://h/2",
                    token: "cat_a/my_pack",
                },
            ],
        });
        expect(emoticonsFromHtml(html)).toEqual([
            { shortcode: "cat_a", mxcUrl: "mxc://h/1" },
            { shortcode: "cat_a", mxcUrl: "mxc://h/2" },
        ]);
    });

    it("ignores ordinary images, non-mxc sources and empty input", () => {
        expect(emoticonsFromHtml('<img src="mxc://hs/a" alt="pic">')).toEqual(
            [],
        );
        expect(
            emoticonsFromHtml(
                '<img data-mx-emoticon src="https://x/a.png" alt="x">',
            ),
        ).toEqual([]);
        expect(emoticonsFromHtml(undefined)).toEqual([]);
    });

    it("lets an edit keep an emote whose pack is no longer available", () => {
        const original =
            '<img data-mx-emoticon src="mxc://hs/a" alt=":blob:" height="32" />';
        const { html } = buildFormattedBody("still :blob:", {
            mentions: new Map(),
            customEmojis: emoticonsFromHtml(original),
        });
        expect(html).toContain('src="mxc://hs/a"');
        expect(html).not.toContain(":blob:");
    });
});

describe("mentionsFromHtml", () => {
    it("reads a plain pill into token → userId", () => {
        expect(
            mentionsFromHtml(
                'hi <a href="https://matrix.to/#/%40alice%3Ahs">@Alice</a>',
            ),
        ).toEqual(new Map([["@Alice", "@alice:hs"]]));
    });

    it("decodes an encoded @ in the id", () => {
        expect(
            mentionsFromHtml(
                '<a href="https://matrix.to/#/%40bob:hs.org">@Bob</a>',
            ),
        ).toEqual(new Map([["@Bob", "@bob:hs.org"]]));
    });

    it("cuts the id at a query string or path suffix", () => {
        expect(
            mentionsFromHtml(
                '<a href="https://matrix.to/#/@carol:hs?via=hs.org">@Carol</a>' +
                    '<a href="https://matrix.to/#/@dan:hs/extra">@Dan</a>',
            ),
        ).toEqual(
            new Map([
                ["@Carol", "@carol:hs"],
                ["@Dan", "@dan:hs"],
            ]),
        );
    });

    it("decodes entities in the display name", () => {
        expect(
            mentionsFromHtml(
                '<a href="https://matrix.to/#/@e:hs">@Tom &amp; Jerry &lt;3 &quot;x&quot; &#39;y&#39;</a>',
            ),
        ).toEqual(new Map([["@Tom & Jerry <3 \"x\" 'y'", "@e:hs"]]));
    });

    it("ignores event, non-user and non-# room links", () => {
        expect(
            mentionsFromHtml(
                '<a href="https://matrix.to/#/!room:hs">room</a>' +
                    '<a href="https://matrix.to/#/!room:hs/$evt">evt</a>' +
                    '<a href="https://example.com/#/@x:hs">@X</a>',
            ),
        ).toEqual(new Map());
    });

    it("skips empty link text and handles absent html", () => {
        expect(
            mentionsFromHtml('<a href="https://matrix.to/#/%40a%3Ahs"> </a>'),
        ).toEqual(new Map());
        expect(mentionsFromHtml(undefined)).toEqual(new Map());
        expect(mentionsFromHtml(null)).toEqual(new Map());
    });
});

describe("room links from the # autocomplete", () => {
    const link = "https://matrix.to/#/%23general%3Ahs.tld";
    const uri = "matrix:roomid/abc:hs.tld?via=hs.tld";

    it("links a #Room token without pinging anyone", () => {
        const r = buildFormattedBody("see #general now", {
            mentions: new Map([["#general", link]]),
            customEmojis: [],
        });
        expect(r.html).toBe(`see <a href="${link}">#general</a> now`);
        expect(r.mentionedUserIds).toEqual([]);
    });

    it("escapes free-text room names and supports matrix: URIs", () => {
        const r = buildFormattedBody("go to #Q&A room", {
            mentions: new Map([["#Q&A room", uri]]),
            customEmojis: [],
        });
        expect(r.html).toBe(`go to <a href="${uri}">#Q&amp;A room</a>`);
    });

    it("does not link a longer name that starts with the token", () => {
        const r = buildFormattedBody("#general-chat", {
            mentions: new Map([["#general", link]]),
            customEmojis: [],
        });
        expect(r.html).toBeNull();
    });

    it("ignores entries whose value is not a room link", () => {
        expect(isRoomLinkEntry("#general", "@alice:hs")).toBe(false);
        expect(isRoomLinkEntry("#general", `${link}/%24ev`)).toBe(false);
        expect(isRoomLinkEntry("general", link)).toBe(false);
        expect(isRoomLinkEntry("#general", uri)).toBe(true);
    });

    it("round-trips room links through mentionsFromHtml for edits", () => {
        const html = `<a href="${link}">#general</a> and <a href="${uri.replace("&", "&amp;")}">#Q&amp;A</a> and <a href="https://matrix.to/#/%40a%3Ahs">@a</a>`;
        const map = mentionsFromHtml(html);
        expect(map.get("#general")).toBe(link);
        expect(map.get("#Q&A")).toBe(uri);
        expect(map.get("@a")).toBe("@a:hs");
    });
});

describe("buildFormattedBody — escaping of links and emoji", () => {
    it("percent-encodes the user id in a mention matrix.to href", () => {
        const r = buildFormattedBody("hi @alice", {
            mentions: new Map([["@alice", "@alice:example.org"]]),
            customEmojis: [],
        });
        expect(r.html).toContain(
            '<a href="https://matrix.to/#/%40alice%3Aexample.org">@alice</a>',
        );
    });

    it("escapes a quote in a custom emoji mxc url", () => {
        const r = buildFormattedBody(":party:", {
            mentions: new Map(),
            customEmojis: [
                { shortcode: "party", mxcUrl: 'mxc://h/x" onerror="x' },
            ],
        });
        expect(r.html).not.toContain('onerror="x"');
        expect(r.html).toContain("mxc://h/x&quot; onerror=&quot;x");
    });

    it("encodes a quote in a mentioned user id so it cannot break the href", () => {
        const r = buildFormattedBody("hi @evil", {
            mentions: new Map([["@evil", '@e"x:hs']]),
            customEmojis: [],
        });
        expect(r.html).toContain('href="https://matrix.to/#/%40e%22x%3Ahs"');
        expect(r.html).not.toContain('@e"x:hs"');
    });
});
