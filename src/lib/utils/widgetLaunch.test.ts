import { describe, expect, it } from "vitest";
import {
    WIDGET_LAUNCH_KEY,
    WIDGET_LAUNCH_MAX_DATA,
    findLaunchRepoEntry,
    findLaunchWidget,
    parseWidgetLaunch,
} from "./widgetLaunch";
import type { RoomWidget } from "./widgets";

function content(launch: unknown, msgtype = "m.image") {
    return {
        msgtype,
        body: "alice started a game",
        filename: "8-ball.png",
        url: "mxc://x/y",
        [WIDGET_LAUNCH_KEY]: launch,
    };
}

const good = {
    v: 1,
    widget_id: "w1",
    bundle: "com.zam.eight-ball",
    data: { game: "g1" },
};

describe("parseWidgetLaunch", () => {
    it("reads a valid image launch", () => {
        expect(parseWidgetLaunch(content(good))).toEqual({
            widgetId: "w1",
            bundle: "com.zam.eight-ball",
            data: { game: "g1" },
        });
    });

    it("accepts m.text and rejects other msgtypes", () => {
        expect(parseWidgetLaunch(content(good, "m.text"))).not.toBeNull();
        expect(parseWidgetLaunch(content(good, "m.notice"))).toBeNull();
        expect(parseWidgetLaunch(content(good, "m.file"))).toBeNull();
        expect(parseWidgetLaunch({ [WIDGET_LAUNCH_KEY]: good })).toBeNull();
    });

    it("ignores messages without the field", () => {
        expect(parseWidgetLaunch({ msgtype: "m.image", body: "x" })).toBeNull();
        expect(parseWidgetLaunch(null)).toBeNull();
        expect(parseWidgetLaunch("text")).toBeNull();
    });

    it("rejects other versions", () => {
        expect(parseWidgetLaunch(content({ ...good, v: 2 }))).toBeNull();
        expect(parseWidgetLaunch(content({ ...good, v: "1" }))).toBeNull();
        const { v: _v, ...noVersion } = good;
        expect(parseWidgetLaunch(content(noVersion))).toBeNull();
    });

    it("rejects non-string ids", () => {
        expect(
            parseWidgetLaunch(content({ ...good, widget_id: 5 })),
        ).toBeNull();
        expect(
            parseWidgetLaunch(content({ ...good, bundle: null })),
        ).toBeNull();
        const { bundle: _b, ...noBundle } = good;
        expect(parseWidgetLaunch(content(noBundle))).toBeNull();
    });

    it("needs at least one of widget_id and bundle", () => {
        expect(
            parseWidgetLaunch(content({ ...good, widget_id: "", bundle: "" })),
        ).toBeNull();
        expect(
            parseWidgetLaunch(content({ ...good, widget_id: "" }))?.bundle,
        ).toBe("com.zam.eight-ball");
        expect(
            parseWidgetLaunch(content({ ...good, bundle: "" }))?.widgetId,
        ).toBe("w1");
    });

    it("needs data to be a plain object", () => {
        expect(parseWidgetLaunch(content({ ...good, data: [1] }))).toBeNull();
        expect(parseWidgetLaunch(content({ ...good, data: "g1" }))).toBeNull();
        expect(parseWidgetLaunch(content({ ...good, data: null }))).toBeNull();
        expect(
            parseWidgetLaunch(content({ ...good, data: new Date() })),
        ).toBeNull();
        const { data: _d, ...noData } = good;
        expect(parseWidgetLaunch(content(noData))).toBeNull();
        expect(parseWidgetLaunch(content({ ...good, data: {} }))?.data).toEqual(
            {},
        );
    });

    it("rejects oversized data", () => {
        const big = { s: "x".repeat(WIDGET_LAUNCH_MAX_DATA) };
        expect(parseWidgetLaunch(content({ ...good, data: big }))).toBeNull();
    });

    it("returns a copy of data", () => {
        const c = content(good);
        const parsed = parseWidgetLaunch(c);
        expect(parsed?.data).not.toBe(good.data);
    });
});

function widget(
    id: string,
    sourceId?: string,
    extra: Partial<RoomWidget> = {},
): RoomWidget {
    return {
        id,
        stateType: "im.vector.modular.widgets",
        type: "m.custom",
        url: "https://x/",
        name: id,
        data: {},
        creatorUserId: "@a:x",
        senderId: "@a:x",
        waitForIframeLoad: true,
        avatarUrl: null,
        bundle:
            sourceId === undefined
                ? null
                : {
                      file: {
                          url: "mxc://x/f",
                          key: { k: "k" },
                          iv: "iv",
                          hashes: { sha256: "h" },
                          v: "v2",
                      } as never,
                      source: {
                          repo: "o/r",
                          id: sourceId,
                          version: "1.0.0",
                          sha: "s",
                      },
                  },
        ...extra,
    } as RoomWidget;
}

describe("findLaunchWidget", () => {
    const launch = { widgetId: "w1", bundle: "com.zam.eight-ball" };

    it("prefers the widget with the same id", () => {
        const ws = [
            widget("w2", "com.zam.eight-ball"),
            widget("w1", "com.zam.eight-ball"),
        ];
        expect(findLaunchWidget(ws, launch)?.id).toBe("w1");
    });

    it("falls back to a widget from the same bundle source", () => {
        const ws = [widget("other"), widget("w9", "com.zam.eight-ball")];
        expect(findLaunchWidget(ws, launch)?.id).toBe("w9");
    });

    it("skips an id match installed from a different source", () => {
        const ws = [
            widget("w1", "com.zam.other"),
            widget("w9", "com.zam.eight-ball"),
        ];
        expect(findLaunchWidget(ws, launch)?.id).toBe("w9");
        expect(
            findLaunchWidget([widget("w1", "com.zam.other")], launch),
        ).toBeNull();
    });

    it("accepts an id match with no recorded source", () => {
        expect(findLaunchWidget([widget("w1")], launch)?.id).toBe("w1");
    });

    it("returns null when nothing matches", () => {
        expect(findLaunchWidget([], launch)).toBeNull();
        expect(findLaunchWidget([widget("x", "y")], launch)).toBeNull();
        expect(
            findLaunchWidget([widget("x", "")], { widgetId: "", bundle: "" }),
        ).toBeNull();
    });
});

describe("findLaunchRepoEntry", () => {
    const repos = [
        { ref: "a/one", widgets: [{ id: "com.zam.other" }] },
        { ref: "b/two", widgets: [{ id: "com.zam.eight-ball" }] },
        { ref: "c/three", widgets: [{ id: "com.zam.eight-ball" }] },
    ];

    it("finds the first repo listing the bundle", () => {
        expect(findLaunchRepoEntry(repos, "com.zam.eight-ball")).toEqual({
            ref: "b/two",
            entry: { id: "com.zam.eight-ball" },
        });
    });

    it("returns null for an unknown or empty id", () => {
        expect(findLaunchRepoEntry(repos, "nope")).toBeNull();
        expect(findLaunchRepoEntry(repos, "")).toBeNull();
    });
});
