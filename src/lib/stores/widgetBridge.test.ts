import { beforeEach, describe, expect, it, vi } from "vitest";

const ctx = {
    userId: "@alice:example.org",
    displayName: "Alice",
    avatarUrl: "",
    roomId: "!r:x",
    deviceId: "DEV",
    baseUrl: "https://hs.example",
    theme: "dark" as const,
    language: "en",
    clientId: "moe.crafty.zam",
};

const mocks = vi.hoisted(() => ({
    widgetUrlContext: vi.fn(),
}));

vi.mock("$lib/matrix/widgetHost", () => ({
    widgetUrlContext: mocks.widgetUrlContext,
}));
vi.mock("$lib/i18n", () => ({ getLocale: () => "en" }));
vi.mock("$lib/stores/settings.svelte", () => ({
    settingsState: { theme: "amoled" },
}));
vi.mock("$lib/matrix/client", () => ({
    getRoom: () => null,
    getRoomIdForAlias: async () => ({ roomId: "!x:y" }),
}));
vi.mock("$lib/stores/rooms.svelte", () => ({
    navigateToRoom: () => {},
    setActiveSpace: () => {},
}));

import { bundleFrameUrl, templatedWidgetUrl } from "./widgetBridge";
import type { RoomWidget } from "$lib/utils/widgets";

function widget(url: string): RoomWidget {
    return {
        id: "w1",
        stateType: "m.widget",
        type: "m.custom",
        url,
        name: "Dice",
        data: {},
        creatorUserId: "@alice:example.org",
        senderId: "@alice:example.org",
        waitForIframeLoad: true,
        avatarUrl: null,
        bundle: { file: {} as never },
    } as RoomWidget;
}

describe("bundleFrameUrl", () => {
    beforeEach(() => {
        mocks.widgetUrlContext.mockReset();
        mocks.widgetUrlContext.mockReturnValue(ctx);
    });

    it("is the runner page built from the client values, not the state url", () => {
        const url = bundleFrameUrl(
            "!r:x",
            widget("https://zam.crafty.moe/widget.html"),
        );
        const origin = location.origin;
        expect(url).toBe(
            origin +
                "/widget-runner.html?widgetId=w1&parentUrl=" +
                encodeURIComponent(origin + location.pathname) +
                "&roomId=%21r%3Ax&userId=%40alice%3Aexample.org&deviceId=DEV&theme=dark&lang=en",
        );
    });

    it("is the same whatever the widget's state url says", () => {
        const a = bundleFrameUrl(
            "!r:x",
            widget("https://zam.crafty.moe/widget.html"),
        );
        const b = bundleFrameUrl(
            "!r:x",
            widget("https://evil.example/other.html?userId=@x:y"),
        );
        expect(a).not.toBeNull();
        expect(b).toBe(a);
    });

    it("is null when there is no client", () => {
        mocks.widgetUrlContext.mockReturnValue(null);
        expect(
            bundleFrameUrl(
                "!r:x",
                widget("https://zam.crafty.moe/widget.html"),
            ),
        ).toBeNull();
    });

    it("still templates plain widgets from their own url", () => {
        const url = templatedWidgetUrl(
            "!r:x",
            widget("https://w.example/a?room=$matrix_room_id"),
        );
        expect(url).toContain("room=%21r%3Ax");
    });
});
