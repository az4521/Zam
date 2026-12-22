import { afterEach, describe, expect, it } from "vitest";
import { parseDeploymentTheme } from "./deploymentTheme";
import { encodeThemePreset } from "./themeShare";
import {
    defaultActivePresetName,
    isBuiltinPreset,
    orderedPresetNames,
    resolveActivePreset,
    setDefaultPreset,
} from "./themePreset";

afterEach(() => setDefaultPreset(null));

const code = (name?: string) =>
    encodeThemePreset({ name, base: "light", colors: { accent: "#123456" } });

describe("parseDeploymentTheme", () => {
    it("accepts the built-in themes by base or name", () => {
        expect(parseDeploymentTheme("light")?.name).toBe("Default Light");
        expect(parseDeploymentTheme("Default AMOLED")?.base).toBe("amoled");
    });

    it("accepts a theme code, and names it", () => {
        expect(parseDeploymentTheme(code("Acme"))).toEqual({
            name: "Default Acme",
            base: "light",
            colors: { accent: "#123456" },
        });
        expect(parseDeploymentTheme(code())?.name).toBe("Default Theme");
        // Never shadows a real built-in.
        expect(parseDeploymentTheme(code("Default Dark"))?.name).toBe(
            "Default Dark (Custom)",
        );
    });

    it("rejects anything else", () => {
        expect(parseDeploymentTheme(undefined)).toBeNull();
        expect(parseDeploymentTheme("blue")).toBeNull();
        expect(parseDeploymentTheme("zam-theme:nonsense")).toBeNull();
    });
});

describe("a deployment's theme as the default preset", () => {
    it("is used until the user picks one, and is listed read-only", () => {
        setDefaultPreset(parseDeploymentTheme(code("Acme")));
        const look = { base: "light", colors: { accent: "#123456" } };
        expect(defaultActivePresetName()).toBe("Default Acme");
        expect(resolveActivePreset("", {})).toEqual(look);
        expect(resolveActivePreset("Default Acme", {})).toEqual(look);
        expect(resolveActivePreset("Default Dark", {}).base).toBe("dark");
        expect(isBuiltinPreset("Default Acme")).toBe(true);
        expect(orderedPresetNames({})).toEqual([
            "Default Acme",
            "Default Dark",
            "Default Light",
            "Default AMOLED",
        ]);
    });
});
