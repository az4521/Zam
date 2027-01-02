import { describe, expect, it, afterEach, vi } from "vitest";
import { SystemBarsStyle } from "@capacitor/core";
import {
    applyTheme,
    normalizeTheme,
    applyThemeColors,
    applyPreset,
    themeColorsToCssText,
    systemBarsStyle,
} from "./theme";

vi.mock("$lib/launchPicture", () => ({ clearLaunchPicture: vi.fn() }));

describe("theme", () => {
    it("accepts light and defaults every other value to dark", () => {
        expect(normalizeTheme("light")).toBe("light");
        expect(normalizeTheme("dark")).toBe("dark");
        expect(normalizeTheme("system")).toBe("dark");
        expect(normalizeTheme(null)).toBe("dark");
    });

    it("accepts amoled as a valid theme", () => {
        expect(normalizeTheme("amoled")).toBe("amoled");
    });

    it("updates the root theme and browser theme color", () => {
        document.head.innerHTML = '<meta name="theme-color" content="#000">';
        applyTheme("light");
        expect(document.documentElement.dataset.theme).toBe("light");
        expect(
            document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
                ?.content,
        ).toBe("#f2f3f5");
    });

    it("applies amoled theme with correct theme-color", () => {
        document.head.innerHTML = '<meta name="theme-color" content="#fff">';
        applyTheme("amoled");
        expect(document.documentElement.dataset.theme).toBe("amoled");
        expect(
            document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
                ?.content,
        ).toBe("#000000");
    });

    it("applies dark theme with correct theme-color", () => {
        document.head.innerHTML = '<meta name="theme-color" content="#fff">';
        applyTheme("dark");
        expect(document.documentElement.dataset.theme).toBe("dark");
        expect(
            document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
                ?.content,
        ).toBe("#36393f");
    });
});

afterEach(() => applyThemeColors(null));

describe("applyThemeColors", () => {
    it("sets inline custom properties for a preset", () => {
        applyThemeColors({ background: "#010203", mention: "#0a0b0c" });
        const s = document.documentElement.style;
        expect(s.getPropertyValue("--zam-bg").trim()).toBe("#010203");
        expect(s.getPropertyValue("--zam-bg-rgb").trim()).toBe("1 2 3");
        expect(s.getPropertyValue("--zam-mention-highlight-rgb").trim()).toBe(
            "10 11 12",
        );
    });
    it("clears all managed vars when passed null", () => {
        applyThemeColors({ background: "#010203" });
        applyThemeColors(null);
        expect(
            document.documentElement.style.getPropertyValue("--zam-bg"),
        ).toBe("");
    });
    it("removes a stale override when switching presets", () => {
        applyThemeColors({ background: "#010203" });
        applyThemeColors({ accent: "#040506" });
        const s = document.documentElement.style;
        expect(s.getPropertyValue("--zam-bg")).toBe("");
        expect(s.getPropertyValue("--zam-accent").trim()).toBe("#040506");
    });
});

describe("systemBarsStyle", () => {
    it.each([
        ["#36393f", SystemBarsStyle.Dark],
        ["#000000", SystemBarsStyle.Dark],
        ["#f2f3f5", SystemBarsStyle.Light],
        ["#ffcc00", SystemBarsStyle.Light],
    ])("picks readable icons on %s", (background, style) => {
        expect(systemBarsStyle(background)).toBe(style);
    });
});

describe("applyPreset", () => {
    it("applies base theme and color overrides", () => {
        document.head.innerHTML = '<meta name="theme-color" content="#fff">';
        applyPreset("amoled", { accent: "#123456" });
        expect(document.documentElement.dataset.theme).toBe("amoled");
        expect(
            document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
                ?.content,
        ).toBe("#000000");
        expect(
            document.documentElement.style
                .getPropertyValue("--zam-accent")
                .trim(),
        ).toBe("#123456");
    });

    it("colours the browser's bars like a custom background", () => {
        document.head.innerHTML = '<meta name="theme-color" content="#fff">';
        applyPreset("dark", { background: "#ffeedd" });
        expect(
            document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
                ?.content,
        ).toBe("#ffeedd");
    });

    it("applies base theme and clears overrides when colors is null", () => {
        document.head.innerHTML = '<meta name="theme-color" content="#fff">';
        // First apply some colors
        applyThemeColors({ background: "#010203" });
        // Then apply preset with null colors
        applyPreset("light", null);
        expect(document.documentElement.dataset.theme).toBe("light");
        expect(
            document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
                ?.content,
        ).toBe("#f2f3f5");
        expect(
            document.documentElement.style.getPropertyValue("--zam-bg"),
        ).toBe("");
    });
});

describe("the saved picture of the last screen", () => {
    it("goes when the theme changes, and only then", async () => {
        vi.resetModules();
        const fresh = await import("./theme");
        const clear = vi.mocked(
            (await import("$lib/launchPicture")).clearLaunchPicture,
        );
        clear.mockClear();
        // What the app starts with is no change.
        fresh.applyPreset("dark", { accent: "#123456" });
        fresh.applyPreset("dark", { accent: "#123456" });
        expect(clear).not.toHaveBeenCalled();
        fresh.applyPreset("dark", { accent: "#654321" });
        expect(clear).toHaveBeenCalledTimes(1);
        fresh.applyPreset("light", { accent: "#654321" });
        expect(clear).toHaveBeenCalledTimes(2);
    });
});

describe("themeColorsToCssText", () => {
    it("returns empty string for empty colors object", () => {
        expect(themeColorsToCssText({})).toBe("");
    });

    it("returns CSS text with hex and rgb vars for background", () => {
        const result = themeColorsToCssText({ background: "#010203" });
        expect(result).toContain("--zam-bg:#010203;");
        expect(result).toContain("--zam-bg-rgb:1 2 3;");
    });

    it("returns CSS text for mention (rgb-only token)", () => {
        const result = themeColorsToCssText({ mention: "#0a0b0c" });
        expect(result).toContain("--zam-mention-highlight-rgb:10 11 12;");
        expect(result).not.toContain("--zam-mention:");
    });

    it("returns CSS text for accent (multiple hex + rgb vars)", () => {
        const result = themeColorsToCssText({ accent: "#5865f2" });
        expect(result).toContain("--zam-accent:#5865f2;");
        expect(result).toContain("--zam-accent-hover:#5865f2;");
        expect(result).toContain("--zam-accent-fill:#5865f2;");
        expect(result).toContain("--zam-accent-fill-hover:#5865f2;");
        expect(result).toContain("--zam-accent-rgb:88 101 242;");
        expect(result).toContain("--zam-accent-fill-rgb:88 101 242;");
    });

    it("parity: emits the same vars that applyThemeColors sets", () => {
        const colors = {
            accent: "#5865f2",
            background: "#010203",
            mention: "#0a0b0c",
            danger: "#d83c3f",
        };
        const cssText = themeColorsToCssText(colors);

        // Apply the colors to the DOM
        applyThemeColors(colors);
        const style = document.documentElement.style;

        // Parse cssText to extract all var names
        const textVars = new Set(
            Array.from(cssText.matchAll(/--zam-[^:]+/g)).map((m) => m[0]),
        );

        // Collect all vars that applyThemeColors actually set
        const appliedVars = new Set<string>();
        for (let i = 0; i < style.length; i++) {
            const prop = style.item(i);
            if (prop.startsWith("--zam-")) {
                appliedVars.add(prop);
            }
        }

        // They should match exactly
        expect(textVars).toEqual(appliedVars);
    });
});
