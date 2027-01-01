import { describe, it, expect } from "vitest";
import { encodeThemePreset, decodeThemePreset } from "./themeShare";
import { sanitizeThemeCss } from "./themeCss";
import { deflateSync } from "fflate";

describe("theme share round-trip", () => {
    it("encodes with the zam-theme: prefix", () => {
        expect(
            encodeThemePreset({
                name: "Sunset",
                base: "dark",
                colors: { accent: "#ff8800" },
            }),
        ).toMatch(/^zam-theme:/);
    });
    it("round-trips name + colors", () => {
        const code = encodeThemePreset({
            name: "Sun 🌅",
            base: "dark",
            colors: { accent: "#ff8800", background: "#101010" },
        });
        expect(decodeThemePreset(code)).toEqual({
            name: "Sun 🌅",
            base: "dark",
            colors: { accent: "#ff8800", background: "#101010" },
        });
    });
    it("round-trips base (dark/light/amoled)", () => {
        const darkCode = encodeThemePreset({
            base: "dark",
            colors: { accent: "#111" },
        });
        expect(decodeThemePreset(darkCode)).toEqual({
            base: "dark",
            colors: { accent: "#111111" },
        });

        const lightCode = encodeThemePreset({
            base: "light",
            colors: { accent: "#fff" },
        });
        expect(decodeThemePreset(lightCode)).toEqual({
            base: "light",
            colors: { accent: "#ffffff" },
        });

        const amoledCode = encodeThemePreset({
            base: "amoled",
            colors: { background: "#000" },
        });
        expect(decodeThemePreset(amoledCode)).toEqual({
            base: "amoled",
            colors: { background: "#000000" },
        });
    });
    it("defaults missing base to dark", () => {
        const code =
            "zam-theme:" +
            btoa(JSON.stringify({ v: 1, colors: { accent: "#abcdef" } }));
        expect(decodeThemePreset(code)).toEqual({
            base: "dark",
            colors: { accent: "#abcdef" },
        });
    });
    it("defaults invalid base to dark", () => {
        const code =
            "zam-theme:" +
            btoa(
                JSON.stringify({
                    v: 1,
                    base: "invalid",
                    colors: { accent: "#123456" },
                }),
            );
        expect(decodeThemePreset(code)).toEqual({
            base: "dark",
            colors: { accent: "#123456" },
        });
    });
    it("sanitizes decoded colors (drops junk keys/values)", () => {
        const code =
            "zam-theme:" +
            btoa(
                JSON.stringify({
                    v: 1,
                    colors: { accent: "#FFF", bogus: "#fff", danger: "x" },
                }),
            );
        expect(decodeThemePreset(code)).toEqual({
            base: "dark",
            colors: { accent: "#ffffff" },
        });
    });
    it("returns null on a missing/wrong prefix", () => {
        expect(decodeThemePreset("nope")).toBeNull();
        expect(decodeThemePreset(btoa("{}"))).toBeNull();
    });
    it("returns null on malformed base64/JSON", () => {
        expect(decodeThemePreset("zam-theme:!!!not-base64!!!")).toBeNull();
        expect(decodeThemePreset("zam-theme:" + btoa("not json"))).toBeNull();
    });
    it("returns null when no valid colors remain", () => {
        expect(
            decodeThemePreset(
                "zam-theme:" +
                    btoa(JSON.stringify({ v: 1, colors: { bogus: "#fff" } })),
            ),
        ).toBeNull();
    });
    it("decodes a theme that changes no colours", () => {
        const baseOnly = encodeThemePreset({
            name: "Plain light",
            base: "light",
            colors: {},
        });
        expect(decodeThemePreset(baseOnly)).toEqual({
            name: "Plain light",
            base: "light",
            colors: {},
        });
        const fontOnly =
            "zam-theme:" +
            btoa(
                JSON.stringify({
                    v: 1,
                    colors: {},
                    font: { mxc: "mxc://example.org/abc", name: "F" },
                }),
            );
        expect(decodeThemePreset(fontOnly)?.font?.mxc).toBe(
            "mxc://example.org/abc",
        );
    });
    it("returns null for a payload that is not an object", () => {
        expect(decodeThemePreset("zam-theme:" + btoa("[]"))).toBeNull();
        expect(decodeThemePreset("zam-theme:" + btoa("1"))).toBeNull();
    });
    it("round-trips per-theme CSS", () => {
        const css = ".message { letter-spacing: 0.1em; }";
        const code = encodeThemePreset({
            name: "Neon",
            base: "dark",
            colors: { accent: "#ff8800" },
            css,
        });
        expect(decodeThemePreset(code)).toEqual({
            name: "Neon",
            base: "dark",
            colors: { accent: "#ff8800" },
            css: sanitizeThemeCss(css),
        });
        expect(decodeThemePreset(code)?.css).toMatch(
            /letter-spacing:\s*0\.1em/,
        );
    });
    it("leaves css out of the payload when there is none", () => {
        const code = encodeThemePreset({
            base: "dark",
            colors: { accent: "#ff8800" },
            css: "",
        });
        expect(code.startsWith("zam-theme:2.")).toBe(true);
        expect(decodeThemePreset(code)?.css).toBeUndefined();
        expect(decodeThemePreset(code)).toEqual({
            base: "dark",
            colors: { accent: "#ff8800" },
        });
    });
    it("removes external resources from CSS on decode", () => {
        const code =
            "zam-theme:" +
            btoa(
                JSON.stringify({
                    v: 1,
                    base: "dark",
                    colors: { accent: "#123456" },
                    css: "body { background:url(http://x) } .a { color: red; }",
                }),
            );
        const decoded = decodeThemePreset(code);
        expect(decoded?.css ?? "").not.toMatch(/url|http/);
        expect(decoded?.css ?? "").toContain("color: red");
        expect(decoded?.colors).toEqual({ accent: "#123456" });
    });
    it("removes @import on encode as well", () => {
        const code = encodeThemePreset({
            base: "light",
            colors: { accent: "#abcdef" },
            css: "@import url(http://x/y.css); .a { color: red; }",
        });
        const decoded = decodeThemePreset(code);
        expect(decoded?.css ?? "").not.toMatch(/import|http/);
    });
    it("decodes a theme that carries only CSS", () => {
        const code =
            "zam-theme:" +
            btoa(JSON.stringify({ v: 1, css: ".a { color: red; }" }));
        const decoded = decodeThemePreset(code);
        expect(decoded).not.toBeNull();
        expect(decoded?.base).toBe("dark");
        expect(decoded?.colors).toEqual({});
        expect(decoded?.css).toContain("color: red");
    });
    it("drops a CSS-only payload whose CSS is all external", () => {
        const code =
            "zam-theme:" +
            btoa(JSON.stringify({ v: 1, css: "@import url(http://x);" }));
        expect(decodeThemePreset(code)).toBeNull();
    });
    it("trims surrounding whitespace before decoding", () => {
        const code =
            "  " +
            encodeThemePreset({
                base: "light",
                colors: { accent: "#abcdef" },
            }) +
            "\n";
        const decoded = decodeThemePreset(code);
        expect(decoded?.base).toBe("light");
        expect(decoded?.colors).toEqual({ accent: "#abcdef" });
    });
});

/** Unpadded base64url of raw bytes, as a v2 body is written. */
function b64url(bytes: Uint8Array): string {
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The v1 wire format, as written before v2 existed. */
function v1Code(payload: object): string {
    return "zam-theme:" + btoa(JSON.stringify(payload));
}

describe("theme share format v2", () => {
    it("encodes with the zam-theme:2. prefix and base64url only", () => {
        const code = encodeThemePreset({
            name: "Sunset",
            base: "dark",
            colors: { accent: "#ff8800" },
        });
        expect(code).toMatch(/^zam-theme:2\.[A-Za-z0-9_-]+$/);
    });

    it("round-trips every field, including CSS with a data URL", () => {
        const css =
            ".message { background-image: url(data:image/png;base64,iVBORw0KGgo=); color: red; }";
        const decoded = decodeThemePreset(
            encodeThemePreset({
                name: "Everything 🌊",
                base: "amoled",
                colors: { accent: "#ff8800", background: "#000000" },
                font: { mxc: "mxc://example.org/abcDEF", name: "Mono" },
                css,
            }),
        );
        expect(decoded).toEqual({
            name: "Everything 🌊",
            base: "amoled",
            colors: { accent: "#ff8800", background: "#000000" },
            font: { mxc: "mxc://example.org/abcDEF", name: "Mono" },
            css: sanitizeThemeCss(css),
        });
        expect(decoded?.css).toContain("data:image/png;base64,");
    });

    it("never sends a font sourceMxc", () => {
        const code = encodeThemePreset({
            base: "dark",
            colors: {},
            font: {
                mxc: "mxc://example.org/x",
                name: "F",
                sourceMxc: "mxc://other.org/secret",
            } as never,
        });
        expect(decodeThemePreset(code)?.font).toEqual({
            mxc: "mxc://example.org/x",
            name: "F",
        });
        expect(code).not.toContain("secret");
    });

    it("is smaller than v1 for the same colour-only theme", () => {
        const colors = {
            accent: "#ff8800",
            background: "#101010",
            backgroundSecondary: "#181818",
            textPrimary: "#f0f0f0",
            textMuted: "#888888",
        };
        const v2 = encodeThemePreset({ name: "Dusk", base: "dark", colors });
        const v1 = v1Code({ v: 1, name: "Dusk", base: "dark", colors });
        expect(v2.length).toBeLessThan(v1.length);
    });

    it("removes external resources from CSS on encode", () => {
        const code = encodeThemePreset({
            base: "dark",
            colors: { accent: "#123456" },
            css: "@import url(http://x); .a { background: url(http://y/z.png); color: red; }",
        });
        const css = decodeThemePreset(code)?.css ?? "";
        expect(css).not.toMatch(/import|http/);
        expect(css).toContain("color: red");
    });

    it("returns null for a malformed v2 body", () => {
        expect(decodeThemePreset("zam-theme:2.")).toBeNull();
        expect(decodeThemePreset("zam-theme:2.!!!")).toBeNull();
        expect(decodeThemePreset("zam-theme:2.A")).toBeNull();
        expect(decodeThemePreset("zam-theme:2.+/+/")).toBeNull();
        expect(decodeThemePreset("zam-theme:2.AAAA")).toBeNull();
        expect(
            decodeThemePreset("zam-theme:2.not-a-deflate-stream"),
        ).toBeNull();
    });

    it("returns null when the inflated bytes are not a theme object", () => {
        const array = deflateSync(new TextEncoder().encode("[1,2,3]"));
        expect(decodeThemePreset("zam-theme:2." + b64url(array))).toBeNull();
        const notJson = deflateSync(new TextEncoder().encode("nope"));
        expect(decodeThemePreset("zam-theme:2." + b64url(notJson))).toBeNull();
    });

    it("returns null for a zip bomb quickly", () => {
        const bomb = deflateSync(new Uint8Array(10 * 1024 * 1024), {
            level: 9,
        });
        const code = "zam-theme:2." + b64url(bomb);
        const started = Date.now();
        expect(decodeThemePreset(code)).toBeNull();
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("still decodes a v1 code with CSS and a font", () => {
        const decoded = decodeThemePreset(
            v1Code({
                v: 1,
                name: "Old",
                base: "light",
                colors: { accent: "#abcdef" },
                font: { mxc: "mxc://example.org/f", name: "F" },
                css: ".a { color: red; }",
            }),
        );
        expect(decoded).toEqual({
            name: "Old",
            base: "light",
            colors: { accent: "#abcdef" },
            font: { mxc: "mxc://example.org/f", name: "F" },
            css: ".a { color: red; }",
        });
    });
});
