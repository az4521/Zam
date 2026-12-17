import { describe, it, expect } from "vitest";
import {
    BLANK_GIF,
    DEFERRED_SRC_ATTR,
    sanitizeMatrixHtml,
} from "./sanitizeHtml";

describe("sanitizeMatrixHtml — blocks XSS vectors", () => {
    it("strips onerror handlers from img", () => {
        const out = sanitizeMatrixHtml('<img src=x onerror="window.__xss=1">');
        expect(out).not.toMatch(/onerror/i);
    });

    it("strips single-quoted and unquoted event handlers", () => {
        const out = sanitizeMatrixHtml(
            "<img src=x onerror='alert(1)'><a onclick=alert(1)>x</a>",
        );
        expect(out).not.toMatch(/onerror/i);
        expect(out).not.toMatch(/onclick/i);
    });

    it("neutralizes javascript: hrefs", () => {
        const out = sanitizeMatrixHtml('<a href="javascript:alert(1)">x</a>');
        expect(out).not.toMatch(/javascript:/i);
    });

    it("drops data: and vbscript: URIs", () => {
        const out = sanitizeMatrixHtml(
            '<a href="data:text/html,<script>alert(1)</script>">x</a>' +
                '<a href="vbscript:msgbox">y</a>',
        );
        expect(out).not.toMatch(/data:text\/html/i);
        expect(out).not.toMatch(/vbscript:/i);
    });

    it("removes <script>, <iframe>, <svg>, <style>, <form>, <base>", () => {
        const out = sanitizeMatrixHtml(
            "<script>alert(1)</script>" +
                "<iframe src=x></iframe>" +
                "<svg onload=alert(1)></svg>" +
                "<style>body{background:url(x)}</style>" +
                "<form action=x><input></form>" +
                '<base href="http://evil/">',
        );
        expect(out).not.toMatch(/<script/i);
        expect(out).not.toMatch(/<iframe/i);
        expect(out).not.toMatch(/<svg/i);
        expect(out).not.toMatch(/<style/i);
        expect(out).not.toMatch(/<form/i);
        expect(out).not.toMatch(/<base/i);
        expect(out).not.toMatch(/onload/i);
    });

    it("strips inline style attributes", () => {
        const out = sanitizeMatrixHtml(
            '<span style="position:fixed;top:0">x</span>',
        );
        expect(out).not.toMatch(/style=/i);
    });

    it("renders a reaction-key attribute-breakout string inert", () => {
        const hostile = '"><img src=x onerror=alert(1)>';
        const out = sanitizeMatrixHtml(hostile);
        expect(out).not.toMatch(/onerror/i);
    });
});

describe("sanitizeMatrixHtml — preserves legitimate formatting", () => {
    it("keeps basic inline formatting", () => {
        const out = sanitizeMatrixHtml(
            "<strong>bold</strong> <em>italic</em> <code>x</code> <del>gone</del>",
        );
        expect(out).toContain("<strong>bold</strong>");
        expect(out).toContain("<em>italic</em>");
        expect(out).toContain("<code>x</code>");
        expect(out).toContain("<del>gone</del>");
    });

    it("keeps blockquotes, lists, and code blocks with language class", () => {
        const out = sanitizeMatrixHtml(
            "<blockquote>q</blockquote>" +
                "<ul><li>a</li></ul>" +
                '<pre><code class="language-js">1</code></pre>',
        );
        expect(out).toContain("<blockquote>q</blockquote>");
        expect(out).toContain("<li>a</li>");
        expect(out).toContain('class="language-js"');
    });

    it("keeps spoiler spans (data-mx-spoiler)", () => {
        const out = sanitizeMatrixHtml(
            '<span data-mx-spoiler="">secret</span>',
        );
        expect(out).toContain("data-mx-spoiler");
        expect(out).toContain("secret");
    });

    it("keeps https links and forces rel on target=_blank", () => {
        const out = sanitizeMatrixHtml(
            '<a href="https://example.com" target="_blank">x</a>',
        );
        expect(out).toContain('href="https://example.com"');
        expect(out).toMatch(/rel="noopener noreferrer"/);
    });

    it("rewrites mxc:// img src via the injected resolver", () => {
        const out = sanitizeMatrixHtml('<img src="mxc://hs/abc" alt="pic">', {
            resolveMxc: (mxc) =>
                mxc === "mxc://hs/abc" ? "https://hs/media/abc" : null,
        });
        expect(out).toContain('src="https://hs/media/abc"');
        expect(out).toContain('alt="pic"');
    });

    it("drops mxc:// src when the resolver returns null", () => {
        const out = sanitizeMatrixHtml('<img src="mxc://hs/abc">', {
            resolveMxc: () => null,
        });
        expect(out).not.toMatch(/mxc:\/\//);
        expect(out).not.toMatch(/src="mxc/);
    });
});

describe("per-tag enforcement (spec v1.19 HTML subset)", () => {
    const resolveMxc = (mxc: string) => `https://hs/media/${mxc.slice(6)}`;

    it("drops non-mxc img src (http tracking pixel)", () => {
        const out = sanitizeMatrixHtml(
            `<img src="https://evil.example/px.png" alt="x">`,
            { resolveMxc },
        );
        expect(out).not.toContain("evil.example");
    });
    it("keeps and rewrites mxc img src", () => {
        const out = sanitizeMatrixHtml(`<img src="mxc://hs/abc" alt="x">`, {
            resolveMxc,
        });
        expect(out).toContain(`src="https://hs/media/hs/abc"`);
    });
    it("strips class everywhere except code.language-*", () => {
        expect(
            sanitizeMatrixHtml(`<span class="fixed inset-0">x</span>`),
        ).not.toContain("class");
        expect(
            sanitizeMatrixHtml(`<span class="revealed">x</span>`),
        ).not.toContain("revealed");
        expect(
            sanitizeMatrixHtml(`<code class="language-js hljs">x</code>`),
        ).toContain(`class="language-js"`);
        expect(
            sanitizeMatrixHtml(`<code class="notlang">x</code>`),
        ).not.toContain("notlang");
    });
    it("strips unknown data-* but keeps the spec set and data-mx-emoticon", () => {
        expect(
            sanitizeMatrixHtml(`<span data-event-id="$evil">x</span>`),
        ).not.toContain("data-event-id");
        expect(
            sanitizeMatrixHtml(`<span data-spoiler-ready="1">x</span>`),
        ).not.toContain("data-spoiler-ready");
        expect(
            sanitizeMatrixHtml(`<span data-mx-spoiler="reason">x</span>`),
        ).toContain("data-mx-spoiler");
        const emote = sanitizeMatrixHtml(
            `<img data-mx-emoticon src="mxc://hs/e" height="32">`,
            { resolveMxc },
        );
        expect(emote).toContain("data-mx-emoticon");
    });
    it("strips per-tag-inapplicable attrs (width on span, start on p, name anywhere)", () => {
        expect(sanitizeMatrixHtml(`<span width="9999">x</span>`)).not.toContain(
            "width",
        );
        expect(sanitizeMatrixHtml(`<p start="5">x</p>`)).not.toContain("start");
        expect(
            sanitizeMatrixHtml(`<a name="anchor" href="https://a.b">x</a>`),
        ).not.toContain("name=");
        expect(sanitizeMatrixHtml(`<ol start="3"><li>x</li></ol>`)).toContain(
            `start="3"`,
        );
    });
    it("drops relative and unlisted-scheme hrefs, keeps spec schemes + matrix:", () => {
        expect(sanitizeMatrixHtml(`<a href="/local/path">x</a>`)).not.toContain(
            "href",
        );
        expect(sanitizeMatrixHtml(`<a href="https://x.y">x</a>`)).toContain(
            "href",
        );
        expect(sanitizeMatrixHtml(`<a href="matrix:u/me:hs">x</a>`)).toContain(
            "href",
        );
        expect(
            sanitizeMatrixHtml(`<a href="magnet:?xt=urn:x">x</a>`),
        ).toContain("href");
    });
});

describe("emoticonSprite (pack sprite sheets)", () => {
    const style =
        'background-image:url("blob:https://app/abc");background-size:800% 800%;background-position:0% 0%;background-repeat:no-repeat';
    const resolveMxc = () => "https://hs/media/abc";
    const still = () => ({ style, animated: false });
    const animated = () => ({ style, animated: true });
    // Serialized attributes escape quotes, so compare the parsed value.
    const styleOf = (html: string) =>
        new DOMParser()
            .parseFromString(html, "text/html")
            .querySelector("img")
            ?.getAttribute("style");

    it("paints a still emoticon: 1x1 data: src plus the sprite style", () => {
        const out = sanitizeMatrixHtml(
            '<img data-mx-emoticon src="mxc://hs/abc" alt=":a:" height="32">',
            { resolveMxc, emoticonSprite: still },
        );
        expect(out).toContain('src="data:image/gif;base64,');
        expect(out).not.toContain("hs/media");
        expect(out).toContain('alt=":a:"');
        expect(styleOf(out)).toBe(style);
    });

    it("keeps the resolved src and no style when animated", () => {
        const out = sanitizeMatrixHtml(
            '<img data-mx-emoticon src="mxc://hs/abc" alt=":a:">',
            { resolveMxc, emoticonSprite: animated },
        );
        expect(out).toContain('src="https://hs/media/abc"');
        expect(out).not.toContain("data:image/gif");
        expect(out).not.toContain("style=");
    });

    it("leaves an emoticon with no sprite unchanged", () => {
        const plain = sanitizeMatrixHtml(
            '<img data-mx-emoticon src="mxc://hs/abc" alt=":a:">',
            { resolveMxc, emoticonSprite: () => null },
        );
        const none = sanitizeMatrixHtml(
            '<img data-mx-emoticon src="mxc://hs/abc" alt=":a:">',
            { resolveMxc },
        );
        for (const out of [plain, none]) {
            expect(out).toContain('src="https://hs/media/abc"');
            expect(out).not.toContain("style=");
        }
    });

    it("never gives a non-emoticon img a style", () => {
        const out = sanitizeMatrixHtml('<img src="mxc://hs/abc" alt="pic">', {
            resolveMxc,
            emoticonSprite: still,
        });
        expect(out).toContain('src="https://hs/media/abc"');
        expect(out).not.toContain("style=");
    });

    it("gives a wide emoji its real shape with aspect-ratio", () => {
        const tightCss =
            'background-image:url("blob:https://app/abc");background-size:817.0212765957447% 102.12765957446808%;background-position:0.14836795252225518% 0%;background-repeat:no-repeat';
        const wide = () => ({
            style,
            animated: false,
            tight: { style: tightCss, w: 94, h: 31 },
        });
        const out = sanitizeMatrixHtml(
            '<img data-mx-emoticon src="mxc://hs/abc" alt=":w:">',
            { resolveMxc, emoticonSprite: wide },
        );
        expect(out).toContain('src="data:image/gif;base64,');
        expect(styleOf(out)).toBe(`${tightCss};aspect-ratio:94 / 31`);
    });

    it("falls back to the whole-cell style when the tight style is unsafe", () => {
        const out = sanitizeMatrixHtml(
            '<img data-mx-emoticon src="mxc://hs/abc">',
            {
                resolveMxc,
                emoticonSprite: () => ({
                    style,
                    animated: false,
                    tight: {
                        style: 'background-image:url("https://evil.example/x.png");',
                        w: 3,
                        h: 1,
                    },
                }),
            },
        );
        expect(styleOf(out)).toBe(style);
        expect(out).not.toContain("aspect-ratio");
        expect(out).not.toContain("evil.example");
    });

    it("ignores a sprite style that is not a blob: background", () => {
        const out = sanitizeMatrixHtml(
            '<img data-mx-emoticon src="mxc://hs/abc">',
            {
                resolveMxc,
                emoticonSprite: () => ({
                    style: 'background-image:url("https://evil.example/x.png");',
                    animated: false,
                }),
            },
        );
        expect(out).toContain('src="https://hs/media/abc"');
        expect(out).not.toContain("style=");
        expect(out).not.toContain("evil.example");
    });
});

describe("deferSrc (no service worker to add the token)", () => {
    const resolveMxc = (mxc: string) =>
        `https://hs.example/_matrix/client/v1/media/download/${mxc.slice(6)}`;
    function img(html: string): HTMLImageElement {
        const div = document.createElement("div");
        div.innerHTML = html;
        return div.querySelector("img")!;
    }

    it("parks a deferred image's URL behind a blank placeholder", () => {
        const out = img(
            sanitizeMatrixHtml(
                '<img data-mx-emoticon src="mxc://hs/a" alt=":a:">',
                {
                    resolveMxc,
                    deferSrc: () => true,
                },
            ),
        );
        expect(out.getAttribute("src")).toBe(BLANK_GIF);
        expect(out.getAttribute(DEFERRED_SRC_ATTR)).toBe(
            resolveMxc("mxc://hs/a"),
        );
    });

    it("leaves images alone when deferSrc says no", () => {
        const out = img(
            sanitizeMatrixHtml('<img src="mxc://hs/b">', {
                resolveMxc,
                deferSrc: () => false,
            }),
        );
        expect(out.getAttribute("src")).toBe(resolveMxc("mxc://hs/b"));
        expect(out.hasAttribute(DEFERRED_SRC_ATTR)).toBe(false);
    });

    it("never lets remote HTML set the deferred attribute itself", () => {
        const out = img(
            sanitizeMatrixHtml(
                `<img src="mxc://hs/c" ${DEFERRED_SRC_ATTR}="https://evil.example/x">`,
                { resolveMxc },
            ),
        );
        expect(out.hasAttribute(DEFERRED_SRC_ATTR)).toBe(false);
    });
});
