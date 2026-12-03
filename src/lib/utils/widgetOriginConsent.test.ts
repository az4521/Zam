import { describe, expect, it } from "vitest";
import {
    needsWidgetOriginConsent,
    widgetUrlSendsUserId,
} from "./widgetOriginConsent";

const APP = "https://matrix.example.org";

describe("needsWidgetOriginConsent", () => {
    it("asks for a remote origin that is not yet confirmed", () => {
        expect(
            needsWidgetOriginConsent(
                "https://widgets.example.net/poll?x=1",
                APP,
                [],
            ),
        ).toBe(true);
    });

    it("does not ask once the origin is confirmed", () => {
        expect(
            needsWidgetOriginConsent("https://widgets.example.net/poll", APP, [
                "https://widgets.example.net",
            ]),
        ).toBe(false);
    });

    it("treats scheme, host and port as the origin", () => {
        const consented = ["https://widgets.example.net"];
        expect(
            needsWidgetOriginConsent(
                "http://widgets.example.net/x",
                APP,
                consented,
            ),
        ).toBe(true);
        expect(
            needsWidgetOriginConsent(
                "https://widgets.example.net:8443/x",
                APP,
                consented,
            ),
        ).toBe(true);
        expect(
            needsWidgetOriginConsent(
                "https://other.example.net/x",
                APP,
                consented,
            ),
        ).toBe(true);
    });

    it("never prompts for the app's own origin", () => {
        expect(
            needsWidgetOriginConsent("https://matrix.example.org/app", APP, []),
        ).toBe(false);
    });

    it("does not prompt for a url that is not http(s) or not parsable", () => {
        expect(needsWidgetOriginConsent("javascript:alert(1)", APP, [])).toBe(
            false,
        );
        expect(needsWidgetOriginConsent("not a url", APP, [])).toBe(false);
    });
});

describe("widgetUrlSendsUserId", () => {
    const USER = "@alice:example.org";

    it("detects the Matrix ID in its percent-encoded substituted form", () => {
        const url = `https://widgets.example.net/app?user=${encodeURIComponent(USER)}`;
        expect(widgetUrlSendsUserId(url, USER)).toBe(true);
    });

    it("detects the raw Matrix ID", () => {
        expect(
            widgetUrlSendsUserId(`https://widgets.example.net/${USER}`, USER),
        ).toBe(true);
    });

    it("is false when the URL does not carry the ID", () => {
        expect(
            widgetUrlSendsUserId(
                "https://widgets.example.net/app?room=1",
                USER,
            ),
        ).toBe(false);
    });

    it("is false without a signed-in user", () => {
        expect(widgetUrlSendsUserId("https://a.example/?u=@x:y", null)).toBe(
            false,
        );
    });
});
