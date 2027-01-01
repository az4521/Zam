import { describe, it, expect } from "vitest";
import { pickThemePresetName, sameColors } from "./themePresetName";

const noBuiltins = () => false;
const shared = { base: "dark" as const, colors: { accent: "#3366ff" } };
const same = { base: "dark" as const, colors: { accent: "#3366ff" } };
const other = { base: "dark" as const, colors: { accent: "#ff0000" } };

describe("sameColors", () => {
    it("ignores key order and empty values", () => {
        expect(sameColors({ a: "1", b: "2" }, { b: "2", a: "1" })).toBe(true);
        expect(sameColors({ a: "1", b: "" }, { a: "1" })).toBe(true);
        expect(sameColors({ a: "1" }, { a: "2" })).toBe(false);
        expect(sameColors({ a: "1" }, { a: "1", b: "2" })).toBe(false);
    });
});

describe("pickThemePresetName", () => {
    it("uses the base name when it is free", () => {
        expect(pickThemePresetName("Ocean", shared, {}, noBuiltins)).toEqual({
            name: "Ocean",
            reuse: false,
        });
    });

    it("takes 'X 2' when the base name is taken by a different preset", () => {
        const existing = { Ocean: other };
        expect(
            pickThemePresetName("Ocean", shared, existing, noBuiltins),
        ).toEqual({ name: "Ocean 2", reuse: false });
    });

    it("takes 'X 3' when 'X 2' is also taken", () => {
        const existing = { Ocean: other, "Ocean 2": other };
        expect(
            pickThemePresetName("Ocean", shared, existing, noBuiltins),
        ).toEqual({ name: "Ocean 3", reuse: false });
    });

    it("treats a built-in name as taken", () => {
        const isBuiltin = (n: string) => n === "Ocean";
        expect(pickThemePresetName("Ocean", shared, {}, isBuiltin)).toEqual({
            name: "Ocean 2",
            reuse: false,
        });
    });

    it("reuses an identical preset under the base name", () => {
        const existing = { Ocean: same };
        expect(
            pickThemePresetName("Ocean", shared, existing, noBuiltins),
        ).toEqual({ name: "Ocean", reuse: true });
    });

    it("reuses an identical preset under 'X 2' even when the base name differs", () => {
        const existing = { Ocean: other, "Ocean 2": same };
        expect(
            pickThemePresetName("Ocean", shared, existing, noBuiltins),
        ).toEqual({ name: "Ocean 2", reuse: true });
    });

    it("reuses an identical preset past a free slot", () => {
        const existing = { "Ocean 3": same };
        expect(
            pickThemePresetName("Ocean", shared, existing, noBuiltins),
        ).toEqual({ name: "Ocean 3", reuse: true });
    });

    it("does not reuse a preset with the same colors but a different base", () => {
        const existing = {
            Ocean: { base: "light" as const, colors: shared.colors },
        };
        expect(
            pickThemePresetName("Ocean", shared, existing, noBuiltins),
        ).toEqual({ name: "Ocean 2", reuse: false });
    });

    it("names an unnamed shared preset Imported", () => {
        expect(pickThemePresetName("Imported", shared, {}, noBuiltins)).toEqual(
            { name: "Imported", reuse: false },
        );
    });
});

describe("pickThemePresetName with a repo source", () => {
    const repoSource = { repo: "az4521/zam-plugins@main", id: "com.zam.x" };
    const installed = { ...same, source: repoSource };

    it("reuses a preset installed from the same repo theme", () => {
        const existing = { Forest: installed };
        expect(
            pickThemePresetName(
                "Forest",
                { ...shared, source: repoSource },
                existing,
                noBuiltins,
            ),
        ).toEqual({ name: "Forest", reuse: true });
    });

    it("does not take over an identical hand-made preset", () => {
        const existing = { Forest: { ...same } };
        expect(
            pickThemePresetName(
                "Forest",
                { ...shared, source: repoSource },
                existing,
                noBuiltins,
            ),
        ).toEqual({ name: "Forest 2", reuse: false });
    });

    it("does not reuse a preset installed from a different theme id", () => {
        const existing = { Forest: installed };
        expect(
            pickThemePresetName(
                "Forest",
                { ...shared, source: { ...repoSource, id: "com.zam.y" } },
                existing,
                noBuiltins,
            ),
        ).toEqual({ name: "Forest 2", reuse: false });
    });

    it("lets a plain share code reuse a repo-installed preset", () => {
        const existing = { Forest: installed };
        expect(
            pickThemePresetName("Forest", shared, existing, noBuiltins),
        ).toEqual({ name: "Forest", reuse: true });
    });
});
