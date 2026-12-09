import { describe, it, expect } from "vitest";
import {
    MAX_ICON_BYTES,
    isAcceptableIcon,
    widgetFaviconUrl,
    widgetIconSources,
    widgetOrigin,
    widgetPresenceEntry,
    widgetPresenceKey,
} from "./widgetPresence";

describe("widgetPresenceKey", () => {
    it("is stable and eight hex digits", () => {
        const a = widgetPresenceKey("!room:srv", "w1");
        expect(a).toMatch(/^[0-9a-f]{8}$/);
        expect(widgetPresenceKey("!room:srv", "w1")).toBe(a);
    });

    it("differs by room and by widget", () => {
        const a = widgetPresenceKey("!room:srv", "w1");
        expect(widgetPresenceKey("!other:srv", "w1")).not.toBe(a);
        expect(widgetPresenceKey("!room:srv", "w2")).not.toBe(a);
    });

    it("never contains the room id", () => {
        expect(widgetPresenceKey("!secret:srv", "w1")).not.toContain("secret");
    });
});

describe("widget origin and favicon", () => {
    it("takes the https origin only", () => {
        expect(widgetOrigin("https://games.example/x/?a=$b#c")).toBe(
            "https://games.example",
        );
        expect(widgetOrigin("http://games.example/")).toBeNull();
        expect(widgetOrigin("not a url")).toBeNull();
    });

    it("points at the root favicon.ico", () => {
        expect(widgetFaviconUrl("https://pages.example/board/index.html")).toBe(
            "https://pages.example/favicon.ico",
        );
        expect(widgetFaviconUrl("javascript:alert(1)")).toBeNull();
    });
});

describe("widgetIconSources", () => {
    const url = "https://games.example/play";

    it("needs no fetch when the widget has an mxc avatar", () => {
        expect(widgetIconSources("mxc://srv/abc", url, false)).toEqual([]);
    });

    it("tries the site icon, then the generic one", () => {
        expect(widgetIconSources(null, url, false)).toEqual([
            "origin",
            "generic",
        ]);
    });

    it("skips the site icon when the url has no https origin", () => {
        expect(widgetIconSources(null, "http://x.example/", false)).toEqual([
            "generic",
        ]);
    });

    it("ignores a non-mxc avatar url", () => {
        expect(
            widgetIconSources("https://evil.example/a.png", url, false),
        ).toEqual(["origin", "generic"]);
    });

    it("skips the site icon for a bundle widget, whose url is Zam's shared page", () => {
        const bundleUrl = "https://zam.crafty.moe/widget.html";
        expect(widgetIconSources(null, bundleUrl, true)).toEqual(["generic"]);
        expect(widgetIconSources("mxc://srv/abc", bundleUrl, true)).toEqual([]);
    });
});

describe("isAcceptableIcon", () => {
    it("accepts an ok image under the size limit", () => {
        expect(isAcceptableIcon(true, "image/png", 1024)).toBe(true);
        expect(isAcceptableIcon(true, "image/x-icon", 100)).toBe(true);
        expect(isAcceptableIcon(true, "image/png; charset=x", 10)).toBe(true);
    });

    it("rejects a failed response", () => {
        expect(isAcceptableIcon(false, "image/png", 1024)).toBe(false);
    });

    it("rejects a non-image or missing content type", () => {
        expect(isAcceptableIcon(true, "text/html", 1024)).toBe(false);
        expect(isAcceptableIcon(true, null, 1024)).toBe(false);
        expect(isAcceptableIcon(true, "application/octet-stream", 9)).toBe(
            false,
        );
    });

    it("rejects an empty or oversized body", () => {
        expect(isAcceptableIcon(true, "image/png", 0)).toBe(false);
        expect(isAcceptableIcon(true, "image/png", MAX_ICON_BYTES)).toBe(true);
        expect(isAcceptableIcon(true, "image/png", MAX_ICON_BYTES + 1)).toBe(
            false,
        );
    });
});

describe("widgetPresenceEntry", () => {
    const key = "0a1b2c3d";
    const details = "Using a widget";

    it("builds an activity named after the widget with details", () => {
        expect(
            widgetPresenceEntry(
                { name: "  Chess  ", avatarUrl: null },
                key,
                5,
                9,
                details,
            ),
        ).toEqual({
            kind: "activity",
            id: `widget-${key}`,
            name: "Chess",
            details,
            largeIconTooltip: "Chess",
            since: 5,
            expiry: 9,
            buttons: [],
        });
    });

    it("returns null for an empty name", () => {
        expect(
            widgetPresenceEntry(
                { name: "   ", avatarUrl: null },
                key,
                1,
                2,
                details,
            ),
        ).toBeNull();
    });

    it("truncates a long name", () => {
        const e = widgetPresenceEntry(
            { name: "x".repeat(300), avatarUrl: null },
            key,
            1,
            2,
            details,
        );
        expect(e?.name).toHaveLength(128);
    });

    it("uses the avatar only when it is an mxc URL", () => {
        const mxc = widgetPresenceEntry(
            { name: "W", avatarUrl: "mxc://srv/abc" },
            key,
            1,
            2,
            details,
        );
        expect(mxc?.largeIconUrl).toBe("mxc://srv/abc");
        const http = widgetPresenceEntry(
            { name: "W", avatarUrl: "https://evil.example/x.png" },
            key,
            1,
            2,
            details,
        );
        expect(http).not.toHaveProperty("largeIconUrl");
    });

    it("prefers the widget avatar over an uploaded icon", () => {
        const e = widgetPresenceEntry(
            {
                name: "W",
                avatarUrl: "mxc://srv/own",
                iconUrl: "mxc://srv/icon",
            },
            key,
            1,
            2,
            details,
        );
        expect(e?.largeIconUrl).toBe("mxc://srv/own");
    });

    it("uses an uploaded mxc icon when the widget has no avatar", () => {
        const e = widgetPresenceEntry(
            { name: "W", avatarUrl: null, iconUrl: "mxc://srv/icon" },
            key,
            1,
            2,
            details,
        );
        expect(e?.largeIconUrl).toBe("mxc://srv/icon");
    });

    it("ignores an uploaded icon that is not an mxc URL", () => {
        const e = widgetPresenceEntry(
            { name: "W", avatarUrl: null, iconUrl: "https://x.example/i.png" },
            key,
            1,
            2,
            details,
        );
        expect(e).not.toHaveProperty("largeIconUrl");
    });

    it("does not carry the widget url or room id", () => {
        const e = widgetPresenceEntry(
            { name: "W", avatarUrl: null, iconUrl: "mxc://srv/icon" },
            key,
            1,
            2,
            details,
        );
        expect(JSON.stringify(e)).not.toMatch(/https?:|!|:srv\/x|games/);
    });
});
