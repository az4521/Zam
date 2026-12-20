import { describe, it, expect } from "vitest";
import { t } from "$lib/i18n";
import { encodeThemePreset } from "./themeShare";
import { themeCodeChipsHtml } from "./themeCodes";
import {
    THEME_CODES_KEY,
    hideThemeCodes,
    readThemeCodeEntries,
    restoreThemeCodesHtml,
} from "./themeCodeMessages";

const ocean = encodeThemePreset({
    name: "Ocean",
    base: "dark",
    colors: { accent: "#3366ff" } as never,
});
const bare = encodeThemePreset({
    base: "light",
    colors: { accent: "#3366ff" } as never,
});
const oceanText = t("themeCode.placeholder", { name: "Ocean" });
const bareText = t("themeCode.placeholderUnnamed");
const label = (p: { name?: string }) => p.name ?? "Apply theme";

describe("hideThemeCodes", () => {
    it("returns the same object when there is no code", () => {
        const content = { msgtype: "m.text", body: "hello there" };
        expect(hideThemeCodes(content)).toBe(content);
    });

    it("replaces a code in the body with the placeholder", () => {
        const out = hideThemeCodes({
            msgtype: "m.text",
            body: `try ${ocean} please`,
        });
        expect(out.body).toBe(`try ${oceanText} please`);
        expect(out[THEME_CODES_KEY]).toEqual([
            { code: ocean, text: oceanText },
        ]);
    });

    it("uses the unnamed placeholder when the theme has no name", () => {
        const out = hideThemeCodes({ body: bare });
        expect(out.body).toBe(bareText);
        expect(out[THEME_CODES_KEY]).toEqual([{ code: bare, text: bareText }]);
    });

    it("hides codes inside formatted_body text nodes and keeps the markup", () => {
        const formatted = `<p>try <strong>this</strong> <code>x</code> ${ocean}</p>`;
        const out = hideThemeCodes({
            msgtype: "m.text",
            body: `try this x ${ocean}`,
            format: "org.matrix.custom.html",
            formatted_body: formatted,
        });
        expect(out.formatted_body).toBe(
            `<p>try <strong>this</strong> <code>x</code> ${oceanText}</p>`,
        );
        expect(out.body).toBe(`try this x ${oceanText}`);
        expect(out[THEME_CODES_KEY]).toEqual([
            { code: ocean, text: oceanText },
        ]);
    });

    it("does not change a code that only appears in an attribute", () => {
        const formatted = `<p><a href="https://example.org/?c=${ocean}">link</a></p>`;
        const out = hideThemeCodes({ body: "link", formatted_body: formatted });
        expect(out).toEqual({ body: "link", formatted_body: formatted });
    });

    it("hides several codes in order", () => {
        const out = hideThemeCodes({
            body: `${ocean} and ${bare}`,
            formatted_body: `<p>${ocean}</p><p>${bare}</p>`,
        });
        expect(out.body).toBe(`${oceanText} and ${bareText}`);
        expect(out.formatted_body).toBe(
            `<p>${oceanText}</p><p>${bareText}</p>`,
        );
        expect(out[THEME_CODES_KEY]).toEqual([
            { code: ocean, text: oceanText },
            { code: bare, text: bareText },
        ]);
    });

    it("keeps at most ten codes and leaves the rest as they are", () => {
        const many = Array.from({ length: 12 }, () => ocean).join(" ");
        const out = hideThemeCodes({ body: many });
        const entries = out[THEME_CODES_KEY] as unknown[];
        expect(entries).toHaveLength(10);
        expect((out.body as string).split(ocean)).toHaveLength(3);
    });

    it("hides an edit's replacement content and its top level alike", () => {
        const newContent = hideThemeCodes({
            msgtype: "m.text",
            body: `now ${ocean}`,
        });
        const top = hideThemeCodes({
            body: `* now ${ocean}`,
            "m.new_content": newContent,
            "m.relates_to": { rel_type: "m.replace", event_id: "$x" },
        });
        expect(top.body).toBe(`* now ${oceanText}`);
        expect(newContent.body).toBe(`now ${oceanText}`);
        expect(newContent[THEME_CODES_KEY]).toEqual([
            { code: ocean, text: oceanText },
        ]);
        expect(top[THEME_CODES_KEY]).toEqual([
            { code: ocean, text: oceanText },
        ]);
    });
});

describe("readThemeCodeEntries", () => {
    const good = { code: ocean, text: oceanText };

    it("reads a valid list", () => {
        expect(readThemeCodeEntries({ [THEME_CODES_KEY]: [good] })).toEqual([
            good,
        ]);
    });

    it("returns nothing when the field is absent or not an array", () => {
        expect(readThemeCodeEntries({})).toEqual([]);
        expect(readThemeCodeEntries(null)).toEqual([]);
        expect(readThemeCodeEntries("x")).toEqual([]);
        expect(
            readThemeCodeEntries({ [THEME_CODES_KEY]: { code: ocean } }),
        ).toEqual([]);
    });

    it("returns nothing for more than ten entries", () => {
        const list = Array.from({ length: 11 }, () => good);
        expect(readThemeCodeEntries({ [THEME_CODES_KEY]: list })).toEqual([]);
    });

    it("skips malformed entries and keeps the valid ones", () => {
        const raw = [
            null,
            "text",
            { code: 5, text: oceanText },
            { code: ocean, text: 7 },
            { code: ocean, text: "" },
            { code: ocean, text: "x".repeat(301) },
            { code: "x".repeat(70001), text: oceanText },
            { code: "", text: oceanText },
            good,
        ];
        expect(readThemeCodeEntries({ [THEME_CODES_KEY]: raw })).toEqual([
            good,
        ]);
    });

    it("accepts the length limits exactly", () => {
        const text = "x".repeat(300);
        const entries = readThemeCodeEntries({
            [THEME_CODES_KEY]: [{ code: "z".repeat(70000), text }],
        });
        expect(entries).toHaveLength(1);
    });
});

describe("restoreThemeCodesHtml", () => {
    it("puts the code back in place of its placeholder, ready for chips", () => {
        const html = `<p>try ${oceanText} please</p>`;
        const restored = restoreThemeCodesHtml(html, [
            { code: ocean, text: oceanText },
        ]);
        expect(restored).toContain(ocean);
        const chipped = themeCodeChipsHtml(restored, label);
        expect(chipped).toContain("data-zam-theme-code");
        expect(chipped).not.toContain(oceanText);
    });

    it("is a no-op when the placeholder is not found", () => {
        const html = "<p>nothing here</p>";
        expect(
            restoreThemeCodesHtml(html, [{ code: ocean, text: oceanText }]),
        ).toBe(html);
    });

    it("is a no-op with no entries", () => {
        const html = `<p>${oceanText}</p>`;
        expect(restoreThemeCodesHtml(html, [])).toBe(html);
    });

    it("restores in order, one occurrence per entry", () => {
        const html = `<p>${oceanText} ${oceanText}</p>`;
        const restored = restoreThemeCodesHtml(html, [
            { code: ocean, text: oceanText },
            { code: bare, text: oceanText },
        ]);
        expect(restored.indexOf(ocean)).toBeLessThan(restored.indexOf(bare));
        expect(restored).not.toContain(oceanText);
    });

    it("does not restore a code that does not decode", () => {
        const html = `<p>${oceanText}</p>`;
        const broken = "zam-theme:!!!not-a-theme!!!";
        expect(
            restoreThemeCodesHtml(html, [{ code: broken, text: oceanText }]),
        ).toBe(html);
    });

    it("leaves placeholders inside links alone", () => {
        const html = `<a href="https://example.org/">${oceanText}</a>`;
        expect(
            restoreThemeCodesHtml(html, [{ code: ocean, text: oceanText }]),
        ).toBe(html);
    });

    it("does not treat markup in the text as a code position", () => {
        const html = `<p>&lt;b&gt; ${oceanText}</p>`;
        const restored = restoreThemeCodesHtml(html, [
            { code: ocean, text: oceanText },
        ]);
        expect(restored).toContain("&lt;b&gt;");
        expect(restored).toContain(ocean);
    });

    it("round-trips with hideThemeCodes", () => {
        const sent = hideThemeCodes({
            body: `x ${ocean}`,
            formatted_body: `<p>x ${ocean}</p>`,
        });
        const entries = readThemeCodeEntries(sent);
        const restored = restoreThemeCodesHtml(
            sent.formatted_body as string,
            entries,
        );
        expect(restored).toBe(`<p>x ${ocean}</p>`);
    });
});
