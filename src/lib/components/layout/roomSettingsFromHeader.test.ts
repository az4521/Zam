import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, unmount, type Component } from "svelte";
import type { Room } from "matrix-js-sdk";

// Room settings are reachable from the open room: a row in the header's "⋯"
// menu and a button in the room info popup. Both close themselves first,
// because settings take over the single modal slot they sit in.

vi.mock("$lib/components/layout/RoomInfoBody.svelte", () => ({
    default: () => ({}),
}));

import RoomHeaderOverflowMenu from "./RoomHeaderOverflowMenu.svelte";
import RoomInfoPopup from "./RoomInfoPopup.svelte";

// jsdom has none, and the anchored menu places itself with one.
vi.stubGlobal(
    "ResizeObserver",
    class {
        observe() {}
        disconnect() {}
    },
);

let mounted: ReturnType<typeof mount> | null = null;

function show<P extends Record<string, unknown>>(
    component: Component<P>,
    props: P,
) {
    mounted = mount(component, { target: document.body, props });
    flushSync();
}

function settingsControl() {
    return [...document.querySelectorAll<HTMLElement>("button")].find((b) =>
        b.textContent?.includes("Room settings"),
    );
}

afterEach(async () => {
    if (mounted) await unmount(mounted);
    mounted = null;
    document.body.innerHTML = "";
});

describe("room settings in the header menu", () => {
    const base = {
        activeSidebar: null,
        threadMentions: 0,
        threadAnyUnread: false,
        pinnedCount: 0,
        onChoose: () => {},
        anchor: document.createElement("button"),
    };

    it("closes the menu, then opens settings", () => {
        const calls: string[] = [];
        show(RoomHeaderOverflowMenu, {
            ...base,
            onClose: () => calls.push("close"),
            onOpenSettings: () => calls.push("settings"),
        });
        const row = settingsControl();
        expect(row?.getAttribute("role")).toBe("menuitem");
        row!.click();
        expect(calls).toEqual(["close", "settings"]);
    });

    it("has no row when settings cannot be opened from it", () => {
        show(RoomHeaderOverflowMenu, { ...base, onClose: () => {} });
        expect(document.querySelector('[role="menu"]')).not.toBeNull();
        expect(settingsControl()).toBeUndefined();
    });
});

describe("room settings in the room info popup", () => {
    const base = {
        room: { roomId: "!r:example.org" } as unknown as Room,
        roomName: "General",
        topic: null,
        iconKind: "text" as const,
        isMobile: false,
    };

    it("closes the popup, then opens settings", () => {
        const calls: string[] = [];
        show(RoomInfoPopup, {
            ...base,
            onClose: () => calls.push("close"),
            onOpenSettings: () => calls.push("settings"),
        });
        settingsControl()!.click();
        expect(calls).toEqual(["close", "settings"]);
    });

    it("has no button when settings cannot be opened from it", () => {
        show(RoomInfoPopup, { ...base, onClose: () => {} });
        expect(document.querySelector('[role="dialog"]')).not.toBeNull();
        expect(settingsControl()).toBeUndefined();
    });
});
