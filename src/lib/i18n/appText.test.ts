import { afterEach, describe, expect, it, vi } from "vitest";
import { Capacitor } from "@capacitor/core";
import { en } from "./en";
import { tForPlatform } from "./appText";

const KEY = "geoErrors.locationIsnTAvailableInThis";

afterEach(() => {
    vi.restoreAllMocks();
    delete window.desktop;
});

describe("tForPlatform", () => {
    it("names the browser on the web", () => {
        expect(tForPlatform(KEY)).toBe(en[KEY]);
    });

    it("uses the app's text on Android and iOS", () => {
        vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(true);
        expect(tForPlatform(KEY)).toBe(en[`${KEY}.app`]);
    });

    it("uses the app's text on desktop", () => {
        window.desktop = {};
        expect(tForPlatform(KEY)).toBe(en[`${KEY}.app`]);
    });

    it("never mentions a browser, tab or reload in an app's text", () => {
        const appTexts = Object.entries(en).filter(([key]) =>
            key.endsWith(".app"),
        );
        expect(appTexts.length).toBeGreaterThan(0);
        for (const [key, text] of appTexts)
            expect(text, key).not.toMatch(/browser|\btab\b|reload/i);
    });
});
