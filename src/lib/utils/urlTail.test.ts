import { describe, expect, it } from "vitest";
import { findUrls, hrefOf, trimUrlTail } from "./urlTail";
import { linkifyPlainText } from "./matrixLinks";
import { parseMarkdown } from "./markdown";
import { previewableBodyUrls } from "./urlPreviews";
import { decorateComposerText } from "./composerDecorate";

const WIKI = "https://en.wikipedia.org/wiki/Matrix_(protocol)";

/** What received plain text goes through before linkifying (MessageItem). */
function escapePlain(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

const sent = (text: string) => parseMarkdown(text).formattedBody;
const hrefs = (html: string) =>
    [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => m[1]);
const received = (text: string) => hrefs(linkifyPlainText(escapePlain(text)));
const composerLinks = (text: string) =>
    [
        ...decorateComposerText(text, { emojiSrc: () => null }).matchAll(
            /class="composer-link">([^<]*)</g,
        ),
    ].map((m) => m[1]);

describe("trimUrlTail", () => {
    it("keeps a balanced closing paren", () => {
        expect(trimUrlTail(WIKI)).toBe(WIKI);
    });
    it("drops an unbalanced closing paren", () => {
        expect(trimUrlTail("https://x.org/a)")).toBe("https://x.org/a");
    });
    it("drops trailing punctuation, then the outer paren", () => {
        expect(trimUrlTail(`${WIKI}).`)).toBe(WIKI);
        expect(trimUrlTail("https://x.org/a.")).toBe("https://x.org/a");
        expect(trimUrlTail("https://x.org/a;")).toBe("https://x.org/a");
    });
    it("keeps inner dots", () => {
        expect(trimUrlTail("https://x.org/a.png")).toBe("https://x.org/a.png");
    });
    it("balances square and curly brackets like parens", () => {
        expect(trimUrlTail("https://x.org/a]")).toBe("https://x.org/a");
        expect(trimUrlTail("https://x.org/a}")).toBe("https://x.org/a");
        expect(trimUrlTail("http://[::1]:8080/p")).toBe("http://[::1]:8080/p");
    });
    it("drops a marker run that also opens before the URL", () => {
        expect(trimUrlTail("https://x.org/a**", "see **")).toBe(
            "https://x.org/a",
        );
        expect(trimUrlTail("https://x.org/a***.", "***")).toBe(
            "https://x.org/a",
        );
        expect(trimUrlTail("https://x.org/a_b_", "see ")).toBe(
            "https://x.org/a_b_",
        );
    });
    it("drops a whole trailing entity in escaped text", () => {
        expect(trimUrlTail("https://x.org/a?b=1&amp;", "", true)).toBe(
            "https://x.org/a?b=1",
        );
    });
});

describe("1: links wrapped in formatting", () => {
    it.each([
        ["**", "strong"],
        ["*", "em"],
        ["_", "em"],
        ["__", "u"],
        ["~~", "del"],
    ])("%s link %s sends as a formatted link", (marker, tag) => {
        expect(sent(`${marker}https://x.org/a${marker}`)).toBe(
            `<${tag}><a href="https://x.org/a">https://x.org/a</a></${tag}>`,
        );
    });
    it("spoilered link", () => {
        expect(sent("||https://x.org/a||")).toBe(
            '<span data-mx-spoiler=""><a href="https://x.org/a">https://x.org/a</a></span>',
        );
    });
    it("received plain text and previews leave the markers out", () => {
        expect(received("**https://x.org/a**")).toEqual(["https://x.org/a"]);
        expect(previewableBodyUrls("~~https://x.org/a~~")).toEqual([
            "https://x.org/a",
        ]);
    });
    it("an underscore that ends the URL stays without an opener", () => {
        expect(received("see https://x.org/a_b_ now")).toEqual([
            "https://x.org/a_b_",
        ]);
    });
});

describe("2: apostrophes", () => {
    const URL = "https://en.wikipedia.org/wiki/The_Hitchhiker's_Guide";
    it("keeps one inside the URL everywhere", () => {
        expect(hrefs(sent(URL))).toEqual([URL]);
        expect(received(URL)).toEqual([URL]);
        expect(composerLinks(URL)).toEqual([URL]);
        expect(previewableBodyUrls(URL)).toEqual([URL]);
    });
    it("drops a closing quote", () => {
        expect(received("'https://x.org/a'")).toEqual(["https://x.org/a"]);
    });
});

describe("3: CJK punctuation", () => {
    it.each([
        "https://x.org/a。次",
        "（https://x.org/a）",
        "「https://x.org/a」",
        "https://x.org/a、b",
        "【https://x.org/a】",
    ])("%s", (text) => {
        expect(hrefs(sent(text))).toEqual(["https://x.org/a"]);
        expect(received(text)).toEqual(["https://x.org/a"]);
        expect(composerLinks(text)).toEqual(["https://x.org/a"]);
        expect(previewableBodyUrls(text)).toEqual(["https://x.org/a"]);
    });
});

describe("4: square brackets", () => {
    it("a bracketed URL leaves the bracket out", () => {
        expect(hrefs(sent("[https://x.org/a]"))).toEqual(["https://x.org/a"]);
        expect(received("[https://x.org/a]")).toEqual(["https://x.org/a"]);
        expect(composerLinks("[https://x.org/a]")).toEqual(["https://x.org/a"]);
    });
    it("an IPv6 host is kept whole, previews included", () => {
        const url = "http://[::1]:8080/path";
        expect(previewableBodyUrls(url)).toEqual([url]);
        expect(received(url)).toEqual([url]);
    });
});

describe("5: <url> in received plain text", () => {
    it("does not take the escaped bracket", () => {
        expect(received("<https://x.org/a>")).toEqual(["https://x.org/a"]);
        expect(received("see <https://x.org/a>.")).toEqual(["https://x.org/a"]);
    });
});

describe("6: capitalised scheme", () => {
    it("links Https:// and HTTPS:// with a lower-case target", () => {
        expect(sent("Https://x.org/a")).toBe(
            '<a href="https://x.org/a">Https://x.org/a</a>',
        );
        expect(received("HTTPS://X.ORG/a")).toEqual(["https://X.ORG/a"]);
        expect(composerLinks("Https://x.org/a")).toEqual(["Https://x.org/a"]);
        expect(previewableBodyUrls("Https://x.org/a")).toEqual([
            "Https://x.org/a",
        ]);
        expect(hrefOf("HTTP://x")).toBe("http://x");
    });
});

describe("also", () => {
    it("stops at a zero-width space", () => {
        expect(findUrls("https://x.org/a​next")).toEqual(["https://x.org/a"]);
    });
    it("Wikipedia paren in all four", () => {
        expect(received(`see (${WIKI}).`)).toEqual([WIKI]);
        expect(sent(`(${WIKI})`)).toContain(`(<a href="${WIKI}">${WIKI}</a>)`);
        expect(composerLinks(`(${WIKI}).`)).toEqual([WIKI]);
        expect(
            previewableBodyUrls(`look ${WIKI}, and (https://x.org)`),
        ).toEqual([WIKI, "https://x.org"]);
    });
});
