import { describe, it, expect } from "vitest";
import {
    foldEditHits,
    type SearchHitInput,
    buildSnippetSegments,
    hasHtmlLink,
    hasPlainLink,
    isQueryEmpty,
    isSearchUnsupportedError,
    normalizeForSearch,
    parseDateBound,
    parseSearchQuery,
    buildServerSearchFilter,
    matchesParsedQuery,
    parsedQueryNeedsClientRefine,
    searchHighlightTerms,
    isFullMxid,
    type SearchEventMeta,
} from "./messageSearch";

describe("buildSnippetSegments — split a body into highlightable segments", () => {
    it("returns the whole body as one plain segment when there are no highlights", () => {
        expect(buildSnippetSegments("hello world", [])).toEqual([
            { text: "hello world", highlight: false },
        ]);
    });

    it("returns an empty list for an empty body", () => {
        expect(buildSnippetSegments("", ["term"])).toEqual([]);
    });

    it("marks a matching term as a highlighted segment", () => {
        expect(buildSnippetSegments("say hello there", ["hello"])).toEqual([
            { text: "say ", highlight: false },
            { text: "hello", highlight: true },
            { text: " there", highlight: false },
        ]);
    });

    it("matches case-insensitively but preserves the original casing", () => {
        expect(buildSnippetSegments("Say HELLO there", ["hello"])).toEqual([
            { text: "Say ", highlight: false },
            { text: "HELLO", highlight: true },
            { text: " there", highlight: false },
        ]);
    });

    it("highlights every occurrence of the term", () => {
        expect(buildSnippetSegments("ha ha", ["ha"])).toEqual([
            { text: "ha", highlight: true },
            { text: " ", highlight: false },
            { text: "ha", highlight: true },
        ]);
    });

    it("highlights multiple distinct terms", () => {
        expect(buildSnippetSegments("foo and bar", ["foo", "bar"])).toEqual([
            { text: "foo", highlight: true },
            { text: " and ", highlight: false },
            { text: "bar", highlight: true },
        ]);
    });

    it("treats regex metacharacters in terms literally", () => {
        expect(buildSnippetSegments("i know c++ (well)", ["c++"])).toEqual([
            { text: "i know ", highlight: false },
            { text: "c++", highlight: true },
            { text: " (well)", highlight: false },
        ]);
    });

    it("ignores empty highlight terms", () => {
        expect(buildSnippetSegments("hello", ["", "hello"])).toEqual([
            { text: "hello", highlight: true },
        ]);
    });

    it("keeps HTML in the body as literal text, never markup", () => {
        const segments = buildSnippetSegments('<b onmouseover="x()">bold</b>', [
            "bold",
        ]);
        expect(segments).toEqual([
            { text: '<b onmouseover="x()">', highlight: false },
            { text: "bold", highlight: true },
            { text: "</b>", highlight: false },
        ]);
        // Reassembling the segments must reproduce the raw body verbatim —
        // proof that nothing was interpreted, stripped, or entity-decoded.
        expect(segments.map((s) => s.text).join("")).toBe(
            '<b onmouseover="x()">bold</b>',
        );
    });

    it("clips a long body around the first match, marking both cut ends", () => {
        const body = "a".repeat(300) + " needle " + "b".repeat(300);
        const segments = buildSnippetSegments(body, ["needle"], 100);
        const text = segments.map((s) => s.text).join("");
        expect(text.startsWith("…")).toBe(true);
        expect(text.endsWith("…")).toBe(true);
        expect(text.length).toBeLessThanOrEqual(102); // window + 2 ellipses
        expect(segments).toContainEqual({ text: "needle", highlight: true });
    });

    it("clips a long body with no match from the start only", () => {
        const body = "x".repeat(300);
        const segments = buildSnippetSegments(body, ["needle"], 100);
        const text = segments.map((s) => s.text).join("");
        expect(text.startsWith("x")).toBe(true);
        expect(text.endsWith("…")).toBe(true);
        expect(text.length).toBeLessThanOrEqual(101);
        expect(segments.every((s) => !s.highlight)).toBe(true);
    });

    it("leaves a short body unclipped", () => {
        expect(buildSnippetSegments("short", ["nope"], 100)).toEqual([
            { text: "short", highlight: false },
        ]);
    });
});

describe("isSearchUnsupportedError — detect servers without /search", () => {
    it("recognizes M_UNRECOGNIZED", () => {
        expect(isSearchUnsupportedError({ errcode: "M_UNRECOGNIZED" })).toBe(
            true,
        );
    });

    it("rejects other Matrix errcodes", () => {
        expect(isSearchUnsupportedError({ errcode: "M_FORBIDDEN" })).toBe(
            false,
        );
    });

    it("rejects non-error junk", () => {
        expect(isSearchUnsupportedError(null)).toBe(false);
        expect(isSearchUnsupportedError(undefined)).toBe(false);
        expect(isSearchUnsupportedError("M_UNRECOGNIZED")).toBe(false);
        expect(isSearchUnsupportedError({})).toBe(false);
    });
});

const meta = (o: Partial<SearchEventMeta>): SearchEventMeta => ({
    sender: "@a:x",
    msgtype: "m.text",
    body: "",
    isVoice: false,
    ...o,
});

describe("parseSearchQuery", () => {
    it("returns all-free-text for a plain query", () => {
        expect(parseSearchQuery("hello world")).toEqual({
            term: "hello world",
            words: ["hello", "world"],
            phrases: [],
            exclude: [],
            senders: [],
            has: [],
            rooms: [],
        });
    });
    it("extracts from: and has: and keeps free text", () => {
        expect(parseSearchQuery("from:@bob:x has:image lunch")).toEqual({
            term: "lunch",
            words: ["lunch"],
            phrases: [],
            exclude: [],
            senders: ["@bob:x"],
            has: ["image"],
            rooms: [],
        });
    });
    it("does NOT treat a URL as an operator", () => {
        const p = parseSearchQuery("look https://example.com/a:b");
        expect(p.senders).toEqual([]);
        expect(p.has).toEqual([]);
        expect(p.term).toBe("look https://example.com/a:b");
    });
    it("keeps an invalid has: value as free text", () => {
        const p = parseSearchQuery("has:sticker cat");
        expect(p.has).toEqual([]);
        expect(p.term).toBe("has:sticker cat");
    });
    it("drops an empty from: and empty has: from free text", () => {
        const p = parseSearchQuery("from: has: hi");
        expect(p).toEqual({
            term: "hi",
            words: ["hi"],
            phrases: [],
            exclude: [],
            senders: [],
            has: [],
            rooms: [],
        });
    });
    it("dedupes repeated operators, preserves order", () => {
        const p = parseSearchQuery("from:@a:x from:@a:x has:image has:image");
        expect(p.senders).toEqual(["@a:x"]);
        expect(p.has).toEqual(["image"]);
    });
    it("collects multiple distinct senders and has values", () => {
        const p = parseSearchQuery("from:@a:x from:@b:y has:image has:video");
        expect(p.senders).toEqual(["@a:x", "@b:y"]);
        expect(p.has).toEqual(["image", "video"]);
    });
    it("is case-insensitive on the operator key and has value", () => {
        const p = parseSearchQuery("FROM:@a:x HAS:Image");
        expect(p.senders).toEqual(["@a:x"]);
        expect(p.has).toEqual(["image"]);
    });
    it("collapses to empty term when only operators are present", () => {
        expect(parseSearchQuery("from:@a:x has:link").term).toBe("");
    });
    it('parses quoted phrases, -exclusions, and -"phrase" exclusions', () => {
        const p = parseSearchQuery('hello "exact phrase" -spam -"bad idea" -');
        expect(p.words).toEqual(["hello", "-"]);
        expect(p.phrases).toEqual(["exact phrase"]);
        expect(p.exclude).toEqual(["spam", "bad idea"]);
        expect(p.term).toBe("hello - exact phrase");
    });
    it("parses before:, after:, and in: operators with tightest date bounds", () => {
        const p = parseSearchQuery(
            "after:2026-01 after:2026-01-15 before:2026-03 before:2026-02-28 in:#general:x",
        );
        expect(p.afterTs).toBe(new Date(2026, 0, 15).getTime());
        expect(p.beforeTs).toBe(new Date(2026, 1, 28).getTime());
        expect(p.rooms).toEqual(["#general:x"]);
        expect(p.term).toBe("");
    });
    it("keeps invalid dates as free text", () => {
        const p = parseSearchQuery("before:2026-02-31 after:nope");
        expect(p.beforeTs).toBeUndefined();
        expect(p.afterTs).toBeUndefined();
        expect(p.words).toEqual(["before:2026-02-31", "after:nope"]);
    });
});

describe("parseDateBound / HTML link / query helpers", () => {
    it("parses YYYY, YYYY-MM, and YYYY-MM-DD at local midnight", () => {
        expect(parseDateBound("2025")).toBe(new Date(2025, 0, 1).getTime());
        expect(parseDateBound("2025-07")).toBe(new Date(2025, 6, 1).getTime());
        expect(parseDateBound("2025-07-04")).toBe(
            new Date(2025, 6, 4).getTime(),
        );
        expect(parseDateBound("2025-02-29")).toBeNull();
    });
    it("detects links in plain body and HTML formatted_body", () => {
        expect(hasPlainLink("visit https://example.com")).toBe(true);
        expect(hasPlainLink("no link")).toBe(false);
        expect(
            hasHtmlLink('<a href="https://example.com">click here</a>'),
        ).toBe(true);
        expect(hasHtmlLink('<a href="mailto:a@b.c">mail</a>')).toBe(false);
        expect(hasHtmlLink(undefined)).toBe(false);
    });
    it("reports empty queries and highlight terms accurately", () => {
        expect(isQueryEmpty(parseSearchQuery("   "))).toBe(true);
        expect(isQueryEmpty(parseSearchQuery("-spam"))).toBe(false);
        expect(isQueryEmpty(parseSearchQuery("after:2025"))).toBe(false);
        expect(
            searchHighlightTerms(parseSearchQuery('foo "bar baz" -nope foo')),
        ).toEqual(["bar baz", "foo"]);
        expect(normalizeForSearch("Café")).toBe("cafe");
    });
});

describe("isFullMxid", () => {
    it("accepts a full mxid", () =>
        expect(isFullMxid("@bob:example.com")).toBe(true));
    it("rejects a partial", () => expect(isFullMxid("bob")).toBe(false));
    it("rejects @user with no server", () =>
        expect(isFullMxid("@bob")).toBe(false));
});

describe("buildServerSearchFilter", () => {
    it("always scopes to the room", () => {
        expect(buildServerSearchFilter("!r:x", parseSearchQuery("hi"))).toEqual(
            {
                rooms: ["!r:x"],
            },
        );
    });
    it("sends full-mxid senders but not partials", () => {
        const f = buildServerSearchFilter(
            "!r:x",
            parseSearchQuery("from:@a:x from:bob"),
        );
        expect(f.senders).toEqual(["@a:x"]);
    });
    it("omits senders when none are full mxids", () => {
        const f = buildServerSearchFilter("!r:x", parseSearchQuery("from:bob"));
        expect(f.senders).toBeUndefined();
    });
    it("supports null roomScope for global server search and array scope", () => {
        expect(buildServerSearchFilter(null, parseSearchQuery("hi"))).toEqual(
            {},
        );
        expect(
            buildServerSearchFilter(["!a:x", "!b:x"], parseSearchQuery("hi")),
        ).toEqual({ rooms: ["!a:x", "!b:x"] });
    });
});

describe("matchesParsedQuery", () => {
    const p = parseSearchQuery.bind(null);
    it("matches image msgtype for has:image, rejects video", () => {
        expect(
            matchesParsedQuery(meta({ msgtype: "m.image" }), p("has:image")),
        ).toBe(true);
        expect(
            matchesParsedQuery(meta({ msgtype: "m.video" }), p("has:image")),
        ).toBe(false);
    });
    it("distinguishes audio from voice", () => {
        expect(
            matchesParsedQuery(
                meta({ msgtype: "m.audio", isVoice: false }),
                p("has:audio"),
            ),
        ).toBe(true);
        expect(
            matchesParsedQuery(
                meta({ msgtype: "m.audio", isVoice: true }),
                p("has:audio"),
            ),
        ).toBe(false);
        expect(
            matchesParsedQuery(
                meta({ msgtype: "m.audio", isVoice: true }),
                p("has:voice"),
            ),
        ).toBe(true);
    });
    it("matches a link in the body or HTML formatted_body (hasLink)", () => {
        expect(
            matchesParsedQuery(
                meta({ body: "see http://x.io" }),
                p("has:link"),
            ),
        ).toBe(true);
        expect(
            matchesParsedQuery(
                meta({ body: "click here", hasLink: true }),
                p("has:link"),
            ),
        ).toBe(true);
        expect(
            matchesParsedQuery(meta({ body: "no links here" }), p("has:link")),
        ).toBe(false);
    });
    it("enforces afterTs inclusive and beforeTs exclusive, plus phrases and exclusions", () => {
        const after = new Date(2026, 0, 10).getTime();
        const before = new Date(2026, 0, 20).getTime();
        const q = p(
            'after:2026-01-10 before:2026-01-20 "exact match" -banned -"bad thing"',
        );
        expect(
            matchesParsedQuery(
                meta({ body: "this is an Exact Match!", ts: after }),
                q,
            ),
        ).toBe(true);
        expect(
            matchesParsedQuery(meta({ body: "exact match", ts: after - 1 }), q),
        ).toBe(false);
        expect(
            matchesParsedQuery(meta({ body: "exact match", ts: before }), q),
        ).toBe(false);
        expect(
            matchesParsedQuery(
                meta({ body: "exact match spam banned", ts: after }),
                q,
            ),
        ).toBe(false);
        expect(
            matchesParsedQuery(
                meta({ body: "exact match bad thing", ts: after }),
                q,
            ),
        ).toBe(false);
    });
    it("full-mxid sender is exact; partial is substring", () => {
        expect(
            matchesParsedQuery(meta({ sender: "@bob:x" }), p("from:@bob:x")),
        ).toBe(true);
        expect(
            matchesParsedQuery(meta({ sender: "@bobby:x" }), p("from:@bob:x")),
        ).toBe(false);
        expect(
            matchesParsedQuery(meta({ sender: "@bobby:x" }), p("from:bob")),
        ).toBe(true);
    });
    it("ANDs across operators, ORs within", () => {
        const q = p("from:@a:x from:@b:x has:image has:video");
        expect(
            matchesParsedQuery(meta({ sender: "@a:x", msgtype: "m.image" }), q),
        ).toBe(true);
        expect(
            matchesParsedQuery(meta({ sender: "@c:x", msgtype: "m.image" }), q),
        ).toBe(false); // sender fails
        expect(
            matchesParsedQuery(meta({ sender: "@a:x", msgtype: "m.file" }), q),
        ).toBe(false); // has fails
    });
    it("empty parsed query matches anything", () => {
        expect(matchesParsedQuery(meta({}), p("hi"))).toBe(true);
    });
});

describe("parsedQueryNeedsClientRefine", () => {
    it("true for any has:", () =>
        expect(
            parsedQueryNeedsClientRefine(parseSearchQuery("has:image")),
        ).toBe(true));
    it("true for a partial sender", () =>
        expect(parsedQueryNeedsClientRefine(parseSearchQuery("from:bob"))).toBe(
            true,
        ));
    it("false for full-mxid-only from:", () =>
        expect(
            parsedQueryNeedsClientRefine(parseSearchQuery("from:@a:x")),
        ).toBe(false));
    it("true for phrases, exclusions, and date bounds", () => {
        expect(
            parsedQueryNeedsClientRefine(parseSearchQuery('"exact phrase"')),
        ).toBe(true);
        expect(parsedQueryNeedsClientRefine(parseSearchQuery("-spam"))).toBe(
            true,
        );
        expect(
            parsedQueryNeedsClientRefine(parseSearchQuery("after:2026-01-01")),
        ).toBe(true);
        expect(
            parsedQueryNeedsClientRefine(parseSearchQuery("before:2026-01-01")),
        ).toBe(true);
    });
    it("false for plain text", () =>
        expect(parsedQueryNeedsClientRefine(parseSearchQuery("hi"))).toBe(
            false,
        ));
});

describe("matchesParsedQuery — gallery item types", () => {
    const gallery = (
        itemtypes: string[],
        isVoice = false,
    ): SearchEventMeta => ({
        sender: "@alice:example.org",
        msgtype: "dm.filament.gallery",
        body: "our trip",
        isVoice,
        itemtypes,
    });

    it("has:image matches a gallery with an image item", () => {
        expect(
            matchesParsedQuery(
                gallery(["m.video", "m.image"]),
                parseSearchQuery("has:image"),
            ),
        ).toBe(true);
    });

    it("has:video and has:file match a gallery holding that item type", () => {
        expect(
            matchesParsedQuery(
                gallery(["m.video"]),
                parseSearchQuery("has:video"),
            ),
        ).toBe(true);
        expect(
            matchesParsedQuery(
                gallery(["m.file"]),
                parseSearchQuery("has:file"),
            ),
        ).toBe(true);
    });

    it("has:audio matches a gallery audio item unless the event is voice", () => {
        expect(
            matchesParsedQuery(
                gallery(["m.audio"]),
                parseSearchQuery("has:audio"),
            ),
        ).toBe(true);
        expect(
            matchesParsedQuery(
                gallery(["m.audio"], true),
                parseSearchQuery("has:audio"),
            ),
        ).toBe(false);
    });

    it("does not match a gallery whose items lack the requested type", () => {
        expect(
            matchesParsedQuery(
                gallery(["m.file"]),
                parseSearchQuery("has:image"),
            ),
        ).toBe(false);
        expect(
            matchesParsedQuery(gallery([]), parseSearchQuery("has:image")),
        ).toBe(false);
    });

    it("leaves has:voice to the event itself, not the items", () => {
        expect(
            matchesParsedQuery(
                gallery(["m.audio"]),
                parseSearchQuery("has:voice"),
            ),
        ).toBe(false);
    });

    it("still matches single media by msgtype when itemtypes is absent", () => {
        const single: SearchEventMeta = {
            sender: "@a:x",
            msgtype: "m.image",
            body: "",
            isVoice: false,
        };
        expect(matchesParsedQuery(single, parseSearchQuery("has:image"))).toBe(
            true,
        );
    });
});

const msg = (id: string, body: string): SearchHitInput => ({
    id,
    roomId: "!r",
    content: { msgtype: "m.text", body },
});
const edit = (id: string, target: string, body: string): SearchHitInput => ({
    id,
    roomId: "!r",
    content: {
        msgtype: "m.text",
        body: `* ${body}`,
        "m.new_content": { msgtype: "m.text", body },
    },
    relatesTo: { rel_type: "m.replace", event_id: target },
});

describe("foldEditHits", () => {
    it("shows an edit as the message it changed, with its new text", () => {
        expect(foldEditHits([edit("$e", "$m", "new text")])).toEqual([
            { index: 0, jumpId: "$m", body: "new text" },
        ]);
    });

    it("shows a message once when it and its edits all match", () => {
        const rows = foldEditHits([
            edit("$e2", "$m", "third"),
            edit("$e1", "$m", "second"),
            msg("$m", "third"),
            msg("$other", "other"),
        ]);
        expect(rows).toEqual([
            { index: 0, jumpId: "$m", body: "third" },
            { index: 3, jumpId: "$other", body: "other" },
        ]);
    });

    it("falls back to the body without its star when new content is missing", () => {
        const hit = edit("$e", "$m", "x");
        delete hit.content["m.new_content"];
        hit.content.body = "* fixed typo";
        expect(foldEditHits([hit])[0].body).toBe("fixed typo");
    });

    it("keeps the same id apart in different rooms", () => {
        expect(
            foldEditHits([
                msg("$a", "one"),
                { ...msg("$a", "two"), roomId: "!s" },
            ]),
        ).toHaveLength(2);
    });

    it("drops hits without a string body", () => {
        expect(foldEditHits([{ id: "$x", roomId: "!r", content: {} }])).toEqual(
            [],
        );
    });

    it("leaves replies and other relations as themselves", () => {
        const hit = {
            ...msg("$t", "in thread"),
            relatesTo: { rel_type: "m.thread", event_id: "$root" },
        };
        expect(foldEditHits([hit])[0].jumpId).toBe("$t");
    });
});
