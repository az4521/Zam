import { describe, it, expect, afterEach } from "vitest";
import {
    ACCEPTED_FONT_MIMETYPES,
    loadFontFace,
    setFontLoadTimeoutForTests,
    THEME_FONT_MAX_BYTES,
    bytesToBase64,
    fontDataUrlSource,
    fontFormatHint,
    themeFontFailureReason,
    THEME_FONT_NAME_MAX,
    cleanThemeFontName,
    droppedThemeFonts,
    presetFontMxcs,
    sanitizeThemeFont,
    sniffFontMimetype,
    themeFontFamily,
    themeFontFileCheck,
    themeFontIdentity,
    validMxc,
} from "./themeFont";
import { decodeThemePreset, encodeThemePreset } from "./themeShare";
import { sanitizeCustomPreset } from "./themePreset";
import { pickThemePresetName } from "./themePresetName";

const MXC = "mxc://example.org/AbCdEf123_-";
const OTHER = "mxc://other.example/ZZZ999";

describe("validMxc", () => {
    it("accepts spec-grammar mxc URIs", () => {
        expect(validMxc(MXC)).toBe(MXC);
        expect(validMxc("mxc://[::1]:8448/abc")).toBe("mxc://[::1]:8448/abc");
    });
    it("rejects traversal, extra segments, queries and non-strings", () => {
        expect(validMxc("mxc://a.b/../x")).toBeNull();
        expect(validMxc("mxc://a.b/x/y")).toBeNull();
        expect(validMxc("mxc://a.b/x?y=1")).toBeNull();
        expect(validMxc("https://a.b/x")).toBeNull();
        expect(validMxc(42)).toBeNull();
        expect(validMxc("mxc://a.b/" + "x".repeat(300))).toBeNull();
    });
});

describe("cleanThemeFontName", () => {
    it("trims and strips control characters and angle brackets", () => {
        expect(cleanThemeFontName("  My <b>Font</b>\u0007 ")).toBe(
            "My bFont/b",
        );
    });
    it("caps the length in code points", () => {
        const out = cleanThemeFontName("😀".repeat(200));
        expect(Array.from(out ?? "").length).toBe(THEME_FONT_NAME_MAX);
    });
    it("returns null when nothing is left", () => {
        expect(cleanThemeFontName("   ")).toBeNull();
        expect(cleanThemeFontName(7)).toBeNull();
    });
});

describe("sanitizeThemeFont", () => {
    it("keeps a valid font with an accepted mimetype", () => {
        expect(
            sanitizeThemeFont({
                mxc: MXC,
                name: "Fira",
                mimetype: "font/woff2",
            }),
        ).toEqual({ mxc: MXC, name: "Fira", mimetype: "font/woff2" });
    });
    it("drops an unknown mimetype but keeps the font", () => {
        expect(
            sanitizeThemeFont({
                mxc: MXC,
                name: "Fira",
                mimetype: "text/html",
            }),
        ).toEqual({ mxc: MXC, name: "Fira" });
    });
    it("drops the whole font when the mxc or name is unusable", () => {
        expect(
            sanitizeThemeFont({ mxc: "http://x/y", name: "A" }),
        ).toBeUndefined();
        expect(sanitizeThemeFont({ mxc: MXC, name: "  " })).toBeUndefined();
        expect(sanitizeThemeFont("font")).toBeUndefined();
        expect(sanitizeThemeFont(null)).toBeUndefined();
    });
    it("keeps sourceMxc only when allowed (saved presets, not share codes)", () => {
        const raw = { mxc: MXC, name: "A", sourceMxc: OTHER };
        expect(sanitizeThemeFont(raw)).toEqual({ mxc: MXC, name: "A" });
        expect(sanitizeThemeFont(raw, { allowSource: true })).toEqual({
            mxc: MXC,
            name: "A",
            sourceMxc: OTHER,
        });
    });
    it("only lists accepted mimetypes that are font types", () => {
        for (const m of ACCEPTED_FONT_MIMETYPES) expect(m).toMatch(/font/);
    });
});

describe("themeFontFileCheck", () => {
    it("accepts the four formats and derives the mimetype", () => {
        expect(
            themeFontFileCheck({ name: "Sans.WOFF2", size: 10, type: "" }),
        ).toEqual({ ok: true, mimetype: "font/woff2", displayName: "Sans" });
        expect(
            themeFontFileCheck({ name: "a.ttf", size: 10, type: "font/ttf" }),
        ).toMatchObject({ ok: true, mimetype: "font/ttf" });
        expect(
            themeFontFileCheck({
                name: "a.otf",
                size: 10,
                type: "application/octet-stream",
            }),
        ).toMatchObject({ ok: true, mimetype: "font/otf" });
    });
    it("refuses other extensions and conflicting types", () => {
        expect(themeFontFileCheck({ name: "a.png", size: 1 })).toEqual({
            ok: false,
            problem: "type",
        });
        expect(
            themeFontFileCheck({ name: "a.woff", size: 1, type: "image/png" }),
        ).toEqual({ ok: false, problem: "type" });
    });
    it("refuses empty and oversized files", () => {
        expect(themeFontFileCheck({ name: "a.ttf", size: 0 })).toEqual({
            ok: false,
            problem: "empty",
        });
        expect(
            themeFontFileCheck({
                name: "a.ttf",
                size: THEME_FONT_MAX_BYTES + 1,
            }),
        ).toEqual({ ok: false, problem: "large" });
        expect(
            themeFontFileCheck({ name: "a.ttf", size: THEME_FONT_MAX_BYTES }),
        ).toMatchObject({ ok: true });
    });
});

describe("sniffFontMimetype", () => {
    const bytes = (...b: number[]) => Uint8Array.from(b).buffer;
    it("recognises the container magic numbers", () => {
        expect(sniffFontMimetype(bytes(0x77, 0x4f, 0x46, 0x32))).toBe(
            "font/woff2",
        );
        expect(sniffFontMimetype(bytes(0x77, 0x4f, 0x46, 0x46))).toBe(
            "font/woff",
        );
        expect(sniffFontMimetype(bytes(0x4f, 0x54, 0x54, 0x4f))).toBe(
            "font/otf",
        );
        expect(sniffFontMimetype(bytes(0, 1, 0, 0))).toBe("font/ttf");
    });
    it("returns null for anything else", () => {
        expect(sniffFontMimetype(bytes(0x89, 0x50, 0x4e, 0x47))).toBeNull();
        expect(sniffFontMimetype(bytes(1, 2))).toBeNull();
    });
});

describe("fontFormatHint", () => {
    it("maps each accepted mimetype to its CSS format keyword", () => {
        expect(fontFormatHint("font/woff2")).toBe("woff2");
        expect(fontFormatHint("font/woff")).toBe("woff");
        expect(fontFormatHint("font/ttf")).toBe("truetype");
        expect(fontFormatHint("font/otf")).toBe("opentype");
        expect(fontFormatHint("application/x-font-ttf")).toBe("truetype");
    });

    it("returns null for anything else", () => {
        expect(fontFormatHint("image/png")).toBeNull();
        expect(fontFormatHint("")).toBeNull();
    });
});

describe("bytesToBase64", () => {
    it("matches the standard encoding for short input", () => {
        const bytes = Uint8Array.from([0x77, 0x4f, 0x46, 0x32, 0xff]).buffer;
        expect(bytesToBase64(bytes)).toBe(btoa("wOF2\xff"));
    });

    it("stays correct across chunk boundaries in a large buffer", () => {
        const size = 0x2000 * 3 + 17;
        const data = new Uint8Array(size);
        for (let i = 0; i < size; i++) data[i] = (i * 131) & 0xff;
        let binary = "";
        for (const b of data) binary += String.fromCharCode(b);
        expect(bytesToBase64(data.buffer)).toBe(btoa(binary));
    });

    it("encodes an empty buffer to an empty string", () => {
        expect(bytesToBase64(new ArrayBuffer(0))).toBe("");
    });
});

describe("fontDataUrlSource", () => {
    const bytes = (...b: number[]) => Uint8Array.from(b).buffer;

    it("builds a data: URL source with the sniffed mimetype and format", () => {
        const src = fontDataUrlSource(bytes(0x77, 0x4f, 0x46, 0x32));
        expect(src).toBe(
            `url(data:font/woff2;base64,${btoa("wOF2")}) format("woff2")`,
        );
    });

    it("uses the truetype format for a TTF header", () => {
        const src = fontDataUrlSource(bytes(0, 1, 0, 0));
        expect(src).toContain("data:font/ttf;base64,");
        expect(src).toMatch(/format\("truetype"\)$/);
    });

    it("returns null for bytes that are not a font", () => {
        expect(fontDataUrlSource(bytes(0x89, 0x50, 0x4e, 0x47))).toBeNull();
    });
});

describe("themeFontFailureReason", () => {
    it("uses the error message and strips markup characters", () => {
        expect(themeFontFailureReason(new Error("bad <b>font</b>"))).toBe(
            "bad bfont/b",
        );
    });

    it("falls back for empty or non-error values", () => {
        expect(themeFontFailureReason(new Error(""))).toBe("unknown error");
        expect(themeFontFailureReason("oops")).toBe("oops");
    });

    it("caps the length", () => {
        expect(themeFontFailureReason(new Error("x".repeat(500))).length).toBe(
            160,
        );
    });
});

describe("themeFontFamily and identity", () => {
    it("is stable per mxc, distinct across mxcs, and alphanumeric", () => {
        expect(themeFontFamily(MXC)).toBe(themeFontFamily(MXC));
        expect(themeFontFamily(MXC)).not.toBe(themeFontFamily(OTHER));
        expect(themeFontFamily(MXC)).toMatch(/^[A-Za-z0-9]+$/);
    });
    it("matches a copy to its original through sourceMxc", () => {
        expect(themeFontIdentity(undefined)).toBeNull();
        expect(themeFontIdentity({ mxc: MXC, name: "A" })).toBe(MXC);
        expect(
            themeFontIdentity({ mxc: OTHER, name: "A", sourceMxc: MXC }),
        ).toBe(MXC);
    });
});

describe("share codes with a font", () => {
    const colors = { accent: "#ff8800" };

    it("round-trips the font and drops sourceMxc", () => {
        const code = encodeThemePreset({
            name: "Sun",
            base: "dark",
            colors,
            font: {
                mxc: MXC,
                name: "Fira",
                mimetype: "font/woff2",
                sourceMxc: OTHER,
            },
        });
        expect(decodeThemePreset(code)).toEqual({
            name: "Sun",
            base: "dark",
            colors: { accent: "#ff8800" },
            font: { mxc: MXC, name: "Fira", mimetype: "font/woff2" },
        });
    });

    it("keeps old codes (no font) decoding exactly as before", () => {
        const legacy =
            "zam-theme:" +
            btoa(JSON.stringify({ v: 1, base: "light", colors }));
        expect(decodeThemePreset(legacy)).toEqual({
            base: "light",
            colors: { accent: "#ff8800" },
        });
    });

    it("keeps the colours when the font is malformed", () => {
        const bad =
            "zam-theme:" +
            btoa(
                JSON.stringify({
                    v: 1,
                    base: "dark",
                    colors,
                    font: { mxc: "https://evil/x", name: "A" },
                }),
            );
        expect(decodeThemePreset(bad)).toEqual({
            base: "dark",
            colors: { accent: "#ff8800" },
        });
    });

    it("keeps the colours readable when a font is present", () => {
        const code = encodeThemePreset({
            base: "dark",
            colors,
            font: { mxc: MXC, name: "A" },
        });
        const decoded = decodeThemePreset(code);
        expect(decoded?.colors).toEqual(colors);
        expect(decoded?.font).toEqual({ mxc: MXC, name: "A" });
    });
});

describe("saved presets with a font", () => {
    it("sanitizeCustomPreset keeps a valid font and drops a bad one", () => {
        expect(
            sanitizeCustomPreset({
                base: "dark",
                colors: {},
                font: { mxc: MXC, name: "A", sourceMxc: OTHER },
            }),
        ).toEqual({
            base: "dark",
            colors: {},
            font: { mxc: MXC, name: "A", sourceMxc: OTHER },
        });
        expect(
            sanitizeCustomPreset({
                base: "dark",
                colors: {},
                font: { mxc: "nope", name: "A" },
            }),
        ).toEqual({ base: "dark", colors: {} });
    });

    it("matches an identical preset by font identity, reusing a copy", () => {
        const existing = {
            Sun: {
                base: "dark" as const,
                colors: { accent: "#ff8800" },
                font: { mxc: MXC, name: "Fira", sourceMxc: OTHER },
            },
        };
        const choice = pickThemePresetName(
            "Sun",
            {
                base: "dark",
                colors: { accent: "#ff8800" },
                font: { mxc: OTHER, name: "Fira" },
            },
            existing,
            () => false,
        );
        expect(choice).toEqual({ name: "Sun", reuse: true });
    });

    it("does not reuse a preset whose font differs", () => {
        const existing = {
            Sun: {
                base: "dark" as const,
                colors: { accent: "#ff8800" },
                font: { mxc: MXC, name: "Fira" },
            },
        };
        const choice = pickThemePresetName(
            "Sun",
            {
                base: "dark",
                colors: { accent: "#ff8800" },
                font: { mxc: OTHER, name: "X" },
            },
            existing,
            () => false,
        );
        expect(choice).toEqual({ name: "Sun 2", reuse: false });
    });

    it("does not reuse a font-less preset for a shared font", () => {
        const existing = {
            Sun: { base: "dark" as const, colors: { accent: "#ff8800" } },
        };
        const choice = pickThemePresetName(
            "Sun",
            {
                base: "dark",
                colors: { accent: "#ff8800" },
                font: { mxc: MXC, name: "A" },
            },
            existing,
            () => false,
        );
        expect(choice.reuse).toBe(false);
    });
});

describe("presetFontMxcs / droppedThemeFonts", () => {
    const THIRD = "mxc://example.org/Third";
    const font = (mxc: string) => ({ font: { mxc, name: "F" } });

    it("collects each preset font once and skips presets without one", () => {
        const set = presetFontMxcs([font(MXC), {}, font(MXC), undefined]);
        expect([...set]).toEqual([MXC]);
    });

    it("drops a font only when no remaining preset uses it", () => {
        const before = presetFontMxcs([font(MXC), font(OTHER), font(OTHER)]);
        // One of the two OTHER presets was deleted, and the MXC one.
        const after = presetFontMxcs([font(OTHER)]);
        expect(droppedThemeFonts(before, after)).toEqual([MXC]);
    });

    it("treats a replaced font as dropped", () => {
        const before = presetFontMxcs([font(MXC)]);
        const after = presetFontMxcs([font(THIRD)]);
        expect(droppedThemeFonts(before, after)).toEqual([MXC]);
    });

    it("keeps a font another account still uses", () => {
        const before = presetFontMxcs([font(MXC)]);
        expect(droppedThemeFonts(before, new Set(), new Set([MXC]))).toEqual(
            [],
        );
    });

    it("never drops a font that only `after` carries", () => {
        expect(droppedThemeFonts(new Set(), new Set([MXC]))).toEqual([]);
    });
});

describe("loadFontFace timeouts", () => {
    type Behaviour = "never" | "loaded" | "error";
    const created: { source: unknown; face: FakeFace }[] = [];
    const realFontFace = (globalThis as { FontFace?: unknown }).FontFace;

    class FakeFace {
        status = "unloaded";
        constructor(
            public family: string,
            public source: unknown,
        ) {
            created.push({ source: this.source, face: this });
        }
        behaviour: Behaviour = "never";
        load(): Promise<FakeFace> {
            if (this.behaviour === "never") {
                this.status = "loading";
                return new Promise(() => {});
            }
            if (this.behaviour === "error") {
                this.status = "error";
                return Promise.resolve(this);
            }
            this.status = "loaded";
            return Promise.resolve(this);
        }
    }

    /** Behaviour per source kind: ArrayBuffer first, data: URL second. */
    function setup(buffer: Behaviour, dataUrl: Behaviour) {
        created.length = 0;
        (globalThis as { FontFace?: unknown }).FontFace = class extends (
            FakeFace
        ) {
            constructor(family: string, source: unknown) {
                super(family, source);
                this.behaviour = typeof source === "string" ? dataUrl : buffer;
            }
        };
        setFontLoadTimeoutForTests(10);
    }

    const WOFF = () =>
        new Uint8Array([0x77, 0x4f, 0x46, 0x46, 1, 2, 3, 4]).buffer;

    afterEach(() => {
        setFontLoadTimeoutForTests(null);
        (globalThis as { FontFace?: unknown }).FontFace = realFontFace;
    });

    it("falls back to the data: URL when the ArrayBuffer load never settles", async () => {
        setup("never", "loaded");
        const face = await loadFontFace("ZamTest", WOFF());
        expect(face.status).toBe("loaded");
        expect(created).toHaveLength(2);
        expect(typeof created[1].source).toBe("string");
        expect(String(created[1].source)).toContain("data:font/woff;base64,");
    });

    it("rejects with the timeout message when neither load settles", async () => {
        setup("never", "never");
        await expect(loadFontFace("ZamTest", WOFF())).rejects.toThrow(
            /never finished loading.*status: loading\)/,
        );
    });

    it("treats a load that resolves without status loaded as a failure", async () => {
        setup("error", "error");
        await expect(loadFontFace("ZamTest", WOFF())).rejects.toThrow(
            "font status error",
        );
    });

    it("uses the data: URL when the ArrayBuffer load ends in error", async () => {
        setup("error", "loaded");
        const face = await loadFontFace("ZamTest", WOFF());
        expect(face.status).toBe("loaded");
    });
});
