import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RuntimeConfig } from "$lib/runtimeConfig";

// The settings store reads its defaults when it is imported, so each case
// loads it afresh.
async function loadStore(
    appearance: RuntimeConfig["appearance"],
    settings?: RuntimeConfig["settings"],
) {
    vi.resetModules();
    const { setRuntimeConfig } = await import("$lib/runtimeConfig");
    setRuntimeConfig({ appearance, settings });
    return import("./settings.svelte");
}

beforeEach(() => localStorage.clear());

// Importing the store is slow while the whole suite runs in parallel.
describe("deployment appearance defaults", { timeout: 30_000 }, () => {
    it("apply while nothing is stored", async () => {
        const { settingsState, activeBase } = await loadStore({
            theme: "light",
            bubbleAllMessages: true,
            highlightMentions: false,
            roomListStyle: "classic",
            interfaceScale: 112,
            timeClock: "24h",
            customDatePattern: "not a pattern: n",
        });
        expect(activeBase()).toBe("light");
        expect(settingsState.bubbleAllMessages).toBe(true);
        expect(settingsState.highlightMentions).toBe(false);
        expect(settingsState.roomListStyle).toBe("classic");
        expect(settingsState.interfaceScale).toBe(110);
        expect(settingsState.timeClock).toBe("24h");
        expect(settingsState.customDatePattern).toBe("yyyy-MM-dd");
    });

    it("take each room list style, and only those", async () => {
        for (const style of ["channels", "classic", "classic-names"] as const) {
            localStorage.setItem("settings:roomListStyle", style);
            const store = await loadStore({});
            expect(store.settingsState.roomListStyle).toBe(style);
            expect(store.isClassicRoomList()).toBe(style !== "channels");
        }
        localStorage.setItem("settings:roomListStyle", "other");
        const { settingsState } = await loadStore({});
        expect(settingsState.roomListStyle).toBe("channels");
    });

    it("lose to what the user chose", async () => {
        localStorage.setItem("settings:bubbleAllMessages", "false");
        localStorage.setItem("settings:roomListStyle", "channels");
        localStorage.setItem("settings:activePreset", "Default Dark");
        const { settingsState, activeBase } = await loadStore({
            theme: "light",
            bubbleAllMessages: true,
            roomListStyle: "classic",
        });
        expect(settingsState.bubbleAllMessages).toBe(false);
        expect(settingsState.roomListStyle).toBe("channels");
        expect(activeBase()).toBe("dark");
    });

    it("are not synced as the user's choices", async () => {
        const store = await loadStore({
            theme: "light",
            bubbleAllMessages: true,
            timeClock: "24h",
        });
        let snap = store.customizationSnapshot();
        expect(snap.theme).toBeUndefined();
        expect(snap.bubbleAllMessages).toBeUndefined();
        expect(snap.timeClock).toBeUndefined();
        expect(snap.highlightMentions).toBe(true);

        store.setBubbleAllMessages(true);
        snap = store.customizationSnapshot();
        expect(snap.bubbleAllMessages).toBe(true);
        expect(snap.timeClock).toBeUndefined();
    });
});

describe("other deployment defaults", { timeout: 30_000 }, () => {
    it("apply to every setting that has a key", async () => {
        const { parseSettingDefaults } = await import("$lib/settingDefaults");
        const everything = new Proxy({}, { get: () => true });
        const on = parseSettingDefaults(everything);
        const off = Object.fromEntries(Object.keys(on).map((k) => [k, false]));
        for (const defaults of [on, off]) {
            const store = await loadStore(undefined, defaults);
            expect(store.settingsState).toMatchObject(defaults);
            // The account's own settings are read again after sign-in.
            store.reloadAccountSettings();
            expect(store.settingsState).toMatchObject(defaults);
        }
    });

    it("lose to what the user chose, and are not synced as it", async () => {
        localStorage.setItem("settings:showJoinEvents", "true");
        const store = await loadStore(undefined, {
            showJoinEvents: false,
            hideEmojiCodes: true,
        });
        expect(store.settingsState.showJoinEvents).toBe(true);
        let snap = store.customizationSnapshot();
        expect(snap.showJoinEvents).toBe(true);
        expect(snap.hideEmojiCodes).toBeUndefined();

        store.setHideEmojiCodes(false);
        snap = store.customizationSnapshot();
        expect(snap.hideEmojiCodes).toBe(false);
    });
});
