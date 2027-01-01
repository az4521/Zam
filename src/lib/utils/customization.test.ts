import { describe, it, expect } from "vitest";
import {
    buildCustomizationContent,
    canonicalJson,
    sanitizeCustomization,
} from "./customization";

describe("sanitizeCustomization", () => {
    it("keeps known keys with the right primitive type", () => {
        expect(
            sanitizeCustomization({
                theme: "light",
                alwaysAbsolute: true,
            }),
        ).toEqual({
            theme: "light",
            alwaysAbsolute: true,
        });
    });

    it("drops unknown keys and wrongly-typed values", () => {
        expect(
            sanitizeCustomization({
                theme: 42,
                alwaysAbsolute: "yes",
                somethingElse: "hi",
            }),
        ).toEqual({});
    });

    it("omits absent keys rather than emitting undefined", () => {
        const out = sanitizeCustomization({ theme: "dark" });
        expect(Object.keys(out)).toEqual(["theme"]);
    });

    it("survives junk input", () => {
        expect(sanitizeCustomization(null)).toEqual({});
        expect(sanitizeCustomization("nope")).toEqual({});
        expect(sanitizeCustomization(undefined)).toEqual({});
    });

    it("round-trips a full payload unchanged, so the echo guard can compare by value", () => {
        const full = {
            theme: "dark",
            timeClock: "24h",
            dateStyle: "iso",
            customDatePattern: "yyyy-MM-dd",
            alwaysAbsolute: false,
            gifDefaultTab: "favourites",
            keepSidebarOpen: true,
        };
        expect(JSON.stringify(sanitizeCustomization(full))).toBe(
            JSON.stringify(full),
        );
    });

    it("sanitizes themePresets with {base,colors}: keeps valid presets", () => {
        expect(
            sanitizeCustomization({
                themePresets: {
                    Mine: { base: "dark", colors: { accent: "#FFF" } },
                },
                activePreset: "Mine",
            }),
        ).toEqual({
            themePresets: {
                Mine: { base: "dark", colors: { accent: "#ffffff" } },
            },
            activePreset: "Mine",
        });
    });

    it("sanitizes themePresets: drops presets with invalid base", () => {
        expect(
            sanitizeCustomization({
                themePresets: {
                    Valid: { base: "light", colors: { accent: "#123456" } },
                    BadBase: { base: "purple", colors: { accent: "#abcdef" } },
                },
            }),
        ).toEqual({
            themePresets: {
                Valid: { base: "light", colors: { accent: "#123456" } },
            },
        });
    });

    it("sanitizes themePresets: drops non-object preset values", () => {
        expect(
            sanitizeCustomization({
                themePresets: {
                    Valid: { base: "amoled", colors: {} },
                    NotObject: "not an object",
                    AlsoNot: null,
                },
            }),
        ).toEqual({
            themePresets: { Valid: { base: "amoled", colors: {} } },
        });
    });

    it("sanitizes themePresets: cleans colors within each preset", () => {
        expect(
            sanitizeCustomization({
                themePresets: {
                    A: {
                        base: "dark",
                        colors: { accent: "#abc", bogus: "nope" },
                    },
                },
            }),
        ).toEqual({
            themePresets: {
                A: { base: "dark", colors: { accent: "#aabbcc" } },
            },
        });
    });

    it("drops themePresets and activePreset when absent", () => {
        const out = sanitizeCustomization({ theme: "dark" });
        expect(Object.keys(out)).toEqual(["theme"]);
    });

    it("returns empty themePresets object when result is empty after sanitization", () => {
        expect(
            sanitizeCustomization({ themePresets: { Empty: { bad: "x" } } }),
        ).toEqual({ themePresets: {} });
    });

    it("does not trim themePresets at 50: the merge enforces the 200 limit by age", () => {
        const many: Record<string, unknown> = {};
        for (let i = 0; i < 260; i++) {
            many[`preset${i}`] = {
                base: "dark",
                colors: { accent: "#010203" },
            };
        }
        const result = sanitizeCustomization({ themePresets: many });
        expect(Object.keys(result.themePresets ?? {}).length).toBe(260);
    });

    it("keeps updatedAt on a preset and drops a non-numeric one", () => {
        const result = sanitizeCustomization({
            themePresets: {
                a: { base: "dark", colors: {}, updatedAt: 1234.7 },
                b: { base: "dark", colors: {}, updatedAt: "soon" },
            },
        });
        expect(result.themePresets?.a.updatedAt).toBe(1234);
        expect(result.themePresets?.b).not.toHaveProperty("updatedAt");
    });

    it("keeps valid tombstones and drops invalid ones", () => {
        const result = sanitizeCustomization({
            themePresetTombstones: { gone: 500, bad: "x", neg: -1 },
        });
        expect(result.themePresetTombstones).toEqual({ gone: 500 });
    });

    it("rejects non-object themePresets", () => {
        expect(
            sanitizeCustomization({ themePresets: "not an object" }),
        ).toEqual({});
        expect(sanitizeCustomization({ themePresets: null })).toEqual({});
        expect(sanitizeCustomization({ themePresets: [] })).toEqual({});
    });
});

describe("buildCustomizationContent", () => {
    it("keeps unknown top-level keys from the remote content", () => {
        const out = buildCustomizationContent(
            { futureField: { a: 1 }, theme: "dark" },
            { theme: "light" },
        );
        expect(out).toEqual({ futureField: { a: 1 }, theme: "light" });
    });

    it("removes an owned key that is absent from the owned value", () => {
        const out = buildCustomizationContent({ activePreset: "X" }, {});
        expect(out).toEqual({});
    });

    it("works with no remote content", () => {
        expect(buildCustomizationContent(null, { theme: "dark" })).toEqual({
            theme: "dark",
        });
    });

    it("does not mutate the remote object", () => {
        const remote = { theme: "dark", extra: 1 };
        buildCustomizationContent(remote, { theme: "light" });
        expect(remote).toEqual({ theme: "dark", extra: 1 });
    });
});

describe("canonicalJson", () => {
    it("is the same for objects with keys in a different order", () => {
        expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(
            canonicalJson({ a: { c: 3, d: 2 }, b: 1 }),
        );
    });

    it("skips undefined values", () => {
        expect(canonicalJson({ a: 1, b: undefined })).toBe(
            canonicalJson({ a: 1 }),
        );
    });

    it("keeps array order", () => {
        expect(canonicalJson([2, 1])).not.toBe(canonicalJson([1, 2]));
    });
});

describe("sanitizeCustomization showMatrixIds", () => {
    it("keeps a boolean showMatrixIds", () => {
        expect(sanitizeCustomization({ showMatrixIds: true })).toEqual({
            showMatrixIds: true,
        });
        expect(sanitizeCustomization({ showMatrixIds: false })).toEqual({
            showMatrixIds: false,
        });
    });
    it("drops a non-boolean showMatrixIds", () => {
        expect(sanitizeCustomization({ showMatrixIds: "yes" })).toEqual({});
    });
});

describe("sanitizeCustomization shareCallStatus", () => {
    it("keeps a boolean and drops anything else", () => {
        expect(sanitizeCustomization({ shareCallStatus: false })).toEqual({
            shareCallStatus: false,
        });
        expect(sanitizeCustomization({ shareCallStatus: 1 })).toEqual({});
    });
});

describe("sanitizeCustomization showNameColours", () => {
    it("keeps a boolean and drops anything else", () => {
        expect(sanitizeCustomization({ showNameColours: false })).toEqual({
            showNameColours: false,
        });
        expect(sanitizeCustomization({ showNameColours: "no" })).toEqual({});
    });
});

describe("sanitizeCustomization highlightMentions", () => {
    it("keeps a boolean and drops anything else", () => {
        expect(sanitizeCustomization({ highlightMentions: false })).toEqual({
            highlightMentions: false,
        });
        expect(sanitizeCustomization({ highlightMentions: "no" })).toEqual({});
    });
});

describe("sanitizeCustomization rightAlignOwnBubbles", () => {
    it("keeps a boolean rightAlignOwnBubbles", () => {
        expect(sanitizeCustomization({ rightAlignOwnBubbles: true })).toEqual({
            rightAlignOwnBubbles: true,
        });
        expect(sanitizeCustomization({ rightAlignOwnBubbles: false })).toEqual({
            rightAlignOwnBubbles: false,
        });
    });
    it("drops a non-boolean rightAlignOwnBubbles", () => {
        expect(sanitizeCustomization({ rightAlignOwnBubbles: "yes" })).toEqual(
            {},
        );
    });
});
