import { describe, expect, it } from "vitest";
import { widgetAllowAttribute } from "./widgetAllow";

describe("widgetAllowAttribute", () => {
    it("grants no media features unless the widget may use them", () => {
        const allow = widgetAllowAttribute(false);
        expect(allow).toBe(
            "encrypted-media; autoplay; clipboard-write; fullscreen",
        );
        expect(allow).not.toContain("camera");
        expect(allow).not.toContain("microphone");
        expect(allow).not.toContain("display-capture");
    });

    it("adds camera, microphone and display capture when media is allowed", () => {
        expect(widgetAllowAttribute(true)).toBe(
            "camera; microphone; display-capture; encrypted-media; autoplay; clipboard-write; fullscreen",
        );
    });
});
