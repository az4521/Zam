import { describe, expect, it } from "vitest";
import {
    WIDGET_WINDOW_FRAME,
    widgetWindowFrameName,
    widgetWindowKey,
} from "./widgetWindowKeys";

describe("widgetWindowKey", () => {
    it("keys a widget by room and widget id", () => {
        expect(widgetWindowKey("!room:example.org", "w1")).toBe(
            "!room:example.org|w1",
        );
    });

    it("differs for the same widget id in two rooms", () => {
        expect(widgetWindowKey("!a:x", "w1")).not.toBe(
            widgetWindowKey("!b:x", "w1"),
        );
    });
});

describe("widgetWindowFrameName", () => {
    it("starts with the prefix the desktop app matches", () => {
        expect(
            widgetWindowFrameName("popout", 1).startsWith(
                WIDGET_WINDOW_FRAME.popout,
            ),
        ).toBe(true);
        expect(
            widgetWindowFrameName("pip", 1).startsWith(WIDGET_WINDOW_FRAME.pip),
        ).toBe(true);
    });

    it("gives distinct names per counter value", () => {
        expect(widgetWindowFrameName("pip", 1)).not.toBe(
            widgetWindowFrameName("pip", 2),
        );
    });

    it("keeps the popout and pip prefixes apart", () => {
        expect(
            widgetWindowFrameName("pip", 3).startsWith("zam-widget-popout"),
        ).toBe(false);
    });
});
