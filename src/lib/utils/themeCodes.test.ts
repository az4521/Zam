import { describe, it, expect } from "vitest";
import { encodeThemePreset } from "./themeShare";
import { findThemeCodeSpans, themeCodeChipsHtml } from "./themeCodes";

const code = encodeThemePreset({
    name: "Ocean",
    base: "dark",
    colors: { accent: "#3366ff" } as never,
});
const bare = encodeThemePreset({
    base: "light",
    colors: { accent: "#3366ff" } as never,
});
const label = (p: { name?: string }) => p.name ?? "Apply theme";

describe("findThemeCodeSpans", () => {
    it("finds a code in a sentence with exact offsets", () => {
        const text = `try this ${code} please`;
        const spans = findThemeCodeSpans(text);
        expect(spans).toHaveLength(1);
        expect(spans[0].code).toBe(code);
        expect(text.slice(spans[0].start, spans[0].end)).toBe(code);
        expect(spans[0].preset.name).toBe("Ocean");
    });

    it("accepts a code followed by punctuation", () => {
        const spans = findThemeCodeSpans(`here: ${bare}.`);
        expect(spans.map((s) => s.code)).toEqual([bare]);
    });

    it("finds several codes in one text", () => {
        const spans = findThemeCodeSpans(`${code} and ${bare}`);
        expect(spans.map((s) => s.code)).toEqual([code, bare]);
    });

    it("ignores a v1 prefix glued to a word or a longer token", () => {
        const v1 =
            "zam-theme:" +
            btoa(
                JSON.stringify({
                    v: 1,
                    base: "dark",
                    colors: { accent: "#3366ff" },
                }),
            );
        expect(findThemeCodeSpans(`x${v1}`)).toEqual([]);
        expect(findThemeCodeSpans(`${v1}abc`)).toEqual([]);
        expect(findThemeCodeSpans(`${v1}-x`)).toEqual([]);
    });

    it("ignores text that is not a decodable theme", () => {
        expect(findThemeCodeSpans("zam-theme:")).toEqual([]);
        expect(findThemeCodeSpans("zam-theme:!!!")).toEqual([]);
        expect(findThemeCodeSpans("zam-theme:" + btoa("not json"))).toEqual([]);
        expect(findThemeCodeSpans("zam-theme:abc")).toEqual([]);
    });

    it("returns nothing for text without the prefix", () => {
        expect(findThemeCodeSpans("hello world")).toEqual([]);
    });
});

describe("themeCodeChipsHtml", () => {
    it("returns the input untouched when there is no code", () => {
        const html = "<p>plain <b>bold</b></p>";
        expect(themeCodeChipsHtml(html, label)).toBe(html);
    });

    it("replaces a code in text with a chip carrying the raw code", () => {
        const out = themeCodeChipsHtml(`<p>try ${code}</p>`, label);
        expect(out).toContain(`data-zam-theme-code="${code}"`);
        expect(out).toContain(`title="${code}"`);
        expect(out).toContain("<span>Ocean</span>");
        expect(out.startsWith("<p>try <button")).toBe(true);
        expect(out.endsWith("</button></p>")).toBe(true);
    });

    it("uses the fallback label for an unnamed theme", () => {
        const out = themeCodeChipsHtml(bare, () => "Apply theme");
        expect(out).toContain("<span>Apply theme</span>");
    });

    it("escapes the theme name", () => {
        const evil = encodeThemePreset({
            name: '<img src=x onerror="alert(1)">',
            base: "dark",
            colors: { accent: "#3366ff" } as never,
        });
        const out = themeCodeChipsHtml(evil, (p) => p.name ?? "");
        expect(out).not.toContain("<img");
        expect(out).toContain("&lt;img src=x onerror=");
    });

    it("escapes a label that contains markup", () => {
        const out = themeCodeChipsHtml(bare, () => "<b>x</b>");
        expect(out).not.toContain("<b>");
        expect(out).toContain("&lt;b&gt;x&lt;/b&gt;");
    });

    it("ignores a code inside an attribute value that contains '>'", () => {
        const html = `<span title="a>b ${code}">x</span>`;
        const out = themeCodeChipsHtml(html, label);
        expect(out).not.toContain("<button");
        expect(out).toContain(code);
        expect(out).toContain("x</span>");
    });

    it("keeps a '>' inside an attribute while chipping the text after it", () => {
        const out = themeCodeChipsHtml(
            `<span title="a>b">${code}</span>`,
            label,
        );
        expect(out).toContain('title="a');
        expect(out).toContain('<button type="button"');
        expect(out).toContain('data-zam-theme-code="' + code + '"');
        expect(out).not.toContain(`<span title="a>b">${code}`);
    });

    it("leaves codes inside anchors alone", () => {
        const html = `<a href="https://example.org">${code}</a>`;
        expect(themeCodeChipsHtml(html, label)).toBe(html);
    });

    it("processes codes inside code blocks", () => {
        const out = themeCodeChipsHtml(
            `<pre><code>${code}</code></pre>`,
            label,
        );
        expect(out).toContain('data-zam-theme-code="');
        expect(out.startsWith("<pre><code><button")).toBe(true);
    });

    it("does not touch attribute values that look like codes", () => {
        const html = `<span data-x="${code}">hi</span>`;
        expect(themeCodeChipsHtml(html, label)).toBe(html);
    });
});

describe("findThemeCodeSpans v2", () => {
    const v2 = encodeThemePreset({
        name: "Dusk",
        base: "dark",
        colors: { accent: "#ff8800" } as never,
        css: ".a { color: red; }",
    });

    it("is a v2 code", () => {
        expect(v2.startsWith("zam-theme:2.")).toBe(true);
    });

    it("finds a v2 code in a sentence with exact offsets", () => {
        const text = `try this ${v2} please`;
        const spans = findThemeCodeSpans(text);
        expect(spans).toHaveLength(1);
        expect(spans[0].code).toBe(v2);
        expect(text.slice(spans[0].start, spans[0].end)).toBe(v2);
        expect(spans[0].preset.name).toBe("Dusk");
        expect(spans[0].preset.css).toContain("color: red");
    });

    it("stops a v2 code at punctuation", () => {
        const spans = findThemeCodeSpans(`here: ${v2}, or ${v2}.`);
        expect(spans.map((s) => s.code)).toEqual([v2, v2]);
    });

    it("skips a v2 code glued to a word before it or to a pad or plus after it", () => {
        expect(findThemeCodeSpans(`x${v2}`)).toEqual([]);
        expect(findThemeCodeSpans(`-${v2}`)).toEqual([]);
        expect(findThemeCodeSpans(`${v2}=`)).toEqual([]);
        expect(findThemeCodeSpans(`${v2}+`)).toEqual([]);
    });

    it("ignores a malformed v2 prefix", () => {
        expect(findThemeCodeSpans("zam-theme:2.")).toEqual([]);
        expect(findThemeCodeSpans("zam-theme:2.!!!")).toEqual([]);
        expect(findThemeCodeSpans("zam-theme:2.AAAA")).toEqual([]);
    });

    it("finds a v2 code next to a v1 code", () => {
        const v1 =
            "zam-theme:" +
            btoa(
                JSON.stringify({
                    v: 1,
                    base: "light",
                    colors: { accent: "#3366ff" },
                }),
            );
        const spans = findThemeCodeSpans(`${v2} then ${v1}`);
        expect(spans.map((s) => s.code)).toEqual([v2, v1]);
    });
});
