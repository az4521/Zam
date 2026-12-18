import { describe, expect, it } from "vitest";
import {
    WIDGET_BUILTIN_VARIABLES,
    substituteWidgetVariables,
    widgetDataVariables,
    widgetUrlWithDataVariables,
} from "./widgetVariables";

describe("widgetDataVariables", () => {
    it("keeps only string, number and boolean values, as $name", () => {
        const vars = widgetDataVariables(
            { s: "a", n: 3, b: false, o: { x: 1 }, a: [1], z: null },
            [],
        );
        expect([...vars.entries()]).toEqual([
            ["$s", "a"],
            ["$n", "3"],
            ["$b", "false"],
        ]);
    });

    it("skips a name that collides with a built-in", () => {
        const vars = widgetDataVariables(
            { matrix_user_id: "spoof", host: "h" },
            WIDGET_BUILTIN_VARIABLES,
        );
        expect([...vars.keys()]).toEqual(["$host"]);
    });
});

describe("substituteWidgetVariables", () => {
    it("tries the longest name first so a short name never matches inside it", () => {
        const vars = new Map([
            ["$a", "SHORT"],
            ["$ab", "LONG"],
        ]);
        expect(substituteWidgetVariables("x/$ab/$a", vars)).toBe(
            "x/LONG/SHORT",
        );
    });

    it("does not rescan replaced text", () => {
        const vars = new Map([
            ["$a", "$b"],
            ["$b", "NO"],
        ]);
        expect(substituteWidgetVariables("$a", vars)).toBe("$b");
    });

    it("returns the url unchanged with no variables", () => {
        expect(substituteWidgetVariables("https://x/?y=$z", new Map())).toBe(
            "https://x/?y=$z",
        );
    });
});

describe("widgetUrlWithDataVariables", () => {
    it("fills only data variables and encodes the values", () => {
        expect(
            widgetUrlWithDataVariables("https://x/?h=$host&u=$matrix_user_id", {
                host: "a b&c",
            }),
        ).toBe("https://x/?h=a%20b%26c&u=$matrix_user_id");
    });

    it("returns the url unchanged when there are no data variables", () => {
        expect(widgetUrlWithDataVariables("https://x/?h=$host", {})).toBe(
            "https://x/?h=$host",
        );
    });
});
