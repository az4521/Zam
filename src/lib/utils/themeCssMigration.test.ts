import { describe, it, expect } from "vitest";
import { planThemeCssMigration } from "./themeCssMigration";
import { THEME_CSS_MAX } from "./themeCss";
import type { CustomPreset } from "./themePreset";

const base = {
    activePreset: "Default Dark",
    presets: {} as Record<string, CustomPreset>,
    newThemeName: "My theme",
};

const custom = {
    activePreset: "Ocean",
    presets: {
        Ocean: {
            base: "light",
            colors: { accent: "#0af" },
            css: ".a{color:red}",
        },
    } as Record<string, CustomPreset>,
    newThemeName: "My theme",
};

describe("planThemeCssMigration: nothing to move", () => {
    it("does nothing when the old CSS was never set", () => {
        expect(
            planThemeCssMigration({ ...base, oldCss: null, enabled: true }),
        ).toEqual({ kind: "none" });
    });

    it("does nothing for blank old CSS", () => {
        expect(
            planThemeCssMigration({ ...base, oldCss: " \n\t", enabled: true }),
        ).toEqual({ kind: "none" });
    });

    it("does nothing when the old switch was off", () => {
        expect(
            planThemeCssMigration({
                ...base,
                oldCss: ".a{color:red}",
                enabled: false,
            }),
        ).toEqual({ kind: "none" });
    });
});

describe("planThemeCssMigration: built-in active", () => {
    it("creates a preset on the built-in base and activates it", () => {
        expect(
            planThemeCssMigration({
                ...base,
                activePreset: "Default Light",
                oldCss: ".a{color:red}",
                enabled: true,
            }),
        ).toEqual({
            kind: "create",
            name: "My theme",
            base: "light",
            css: ".a{color:red}",
            reuse: false,
            partly: false,
        });
    });

    it("dedupes the name against existing presets", () => {
        const presets = {
            "My theme": { base: "dark", colors: {} } as CustomPreset,
        };
        const plan = planThemeCssMigration({
            ...base,
            presets,
            oldCss: ".a{color:red}",
            enabled: true,
        });
        expect(plan).toMatchObject({ kind: "create", name: "My theme 2" });
    });

    it("reuses an identical preset instead of duplicating it", () => {
        const presets = {
            "My theme": {
                base: "dark",
                colors: {},
                css: ".a{color:red}",
            } as CustomPreset,
        };
        const plan = planThemeCssMigration({
            ...base,
            presets,
            oldCss: ".a{color:red}",
            enabled: true,
        });
        expect(plan).toMatchObject({
            kind: "create",
            name: "My theme",
            reuse: true,
        });
    });

    it("treats an unknown active name as Default Dark", () => {
        expect(
            planThemeCssMigration({
                ...base,
                activePreset: "",
                oldCss: ".a{color:red}",
                enabled: true,
            }),
        ).toMatchObject({ kind: "create", base: "dark" });
    });
});

describe("planThemeCssMigration: custom preset active", () => {
    it("appends to the active preset's existing CSS", () => {
        const plan = planThemeCssMigration({
            ...custom,
            oldCss: ".b{color:blue}",
            enabled: true,
        });
        expect(plan).toEqual({
            kind: "update",
            name: "Ocean",
            css: ".a{color:red}\n\n.b{color:blue}",
            partly: false,
        });
    });

    it("keeps the old CSS alone when the preset had none", () => {
        const presets = {
            Ocean: { base: "light", colors: {} } as CustomPreset,
        };
        expect(
            planThemeCssMigration({
                activePreset: "Ocean",
                presets,
                newThemeName: "My theme",
                oldCss: ".b{color:blue}",
                enabled: true,
            }),
        ).toEqual({
            kind: "update",
            name: "Ocean",
            css: ".b{color:blue}",
            partly: false,
        });
    });

    it("reports partly when rules were removed from the old CSS", () => {
        const plan = planThemeCssMigration({
            ...custom,
            oldCss: ".b{background:url(https://x.test/a.png)}\n.c{color:blue}",
            enabled: true,
        });
        expect(plan).toMatchObject({ kind: "update", partly: true });
        expect(plan.kind === "update" && plan.css).not.toMatch(/https/);
        expect(plan.kind === "update" && plan.css).toContain(".c{color:blue}");
    });
});

describe("planThemeCssMigration: dropped and too large", () => {
    it("drops old CSS that only loaded external resources", () => {
        expect(
            planThemeCssMigration({
                ...base,
                oldCss: "@import url(https://x.test/a.css);",
                enabled: true,
            }),
        ).toEqual({ kind: "dropped" });
    });

    it("drops malformed old CSS that sanitises to nothing", () => {
        expect(
            planThemeCssMigration({
                ...base,
                oldCss: "a{color:red",
                enabled: true,
            }),
        ).toEqual({ kind: "dropped" });
    });

    it("is too large when the old CSS is over the limit", () => {
        expect(
            planThemeCssMigration({
                ...base,
                oldCss: ".a{color:red}" + " ".repeat(THEME_CSS_MAX),
                enabled: true,
            }),
        ).toEqual({ kind: "tooLarge" });
    });

    it("is too large when appending would exceed the limit", () => {
        const big = `.z{color:red}${" ".repeat(THEME_CSS_MAX - 200)}`;
        const presets = {
            Ocean: { base: "light", colors: {}, css: big } as CustomPreset,
        };
        expect(
            planThemeCssMigration({
                activePreset: "Ocean",
                presets,
                newThemeName: "My theme",
                oldCss: ".b{color:blue}".repeat(40),
                enabled: true,
            }),
        ).toEqual({ kind: "tooLarge" });
    });
});
