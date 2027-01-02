import { describe, it, expect, afterEach, vi } from "vitest";
import {
    settingsState,
    setShowReadReceiptAvatars,
    setReduceMotion,
    setLinkPreviewMedia,
    setLinkPreviewsEnabled,
    setSendLinkPreviews,
    saveThemePreset,
    deleteThemePreset,
    setActivePreset,
    activePresetColors,
    customizationSnapshot,
    saveCustomPreset,
    deleteCustomPreset,
    forkActivePreset,
    setTheme,
    renameCustomPreset,
    setHoldToOpenMessageMenu,
    setSpellCheckEnabled,
    setOrderHints,
    setMinimizeToTrayOnClose,
    setCallVideoCodec,
    normalizeCallVideoCodec,
    setHighlightMentions,
    applyCustomization,
} from "./settings.svelte";
import { auth } from "$lib/stores/auth.svelte";
import * as themeModule from "$lib/utils/theme";

const KEY = "settings:showReadReceiptAvatars";

/**
 * A signed-in user id, for the "is not account-scoped" tests only.
 *
 * Those tests are worthless without one: `auth.userId` is null in this
 * environment (nothing signs in, and vitest.config.ts has no setupFiles), and
 * scopedKey(base, null) returns the BARE key — so an account-scoped writer
 * would write to exactly the key they assert on and the regression would sail
 * through. A real user id is what makes the scoped key observable.
 */
const SCOPED_USER = "@alice:example.org";

// The module-level store persists across tests — restore the default after
// each. auth.userId is reset here (not in a nested hook) so no test can leak a
// signed-in user id into the next one, whichever describe set it.
afterEach(() => {
    setShowReadReceiptAvatars(true);
    localStorage.removeItem(KEY);
    auth.userId = null;
});

/**
 * Re-import the store with localStorage pre-seeded, so we observe the value it
 * reads at boot rather than one a setter left behind. Asserting on the
 * already-imported instance would pass even if the field were a hardcoded
 * literal — i.e. even if the setting silently didn't survive a reload.
 */
async function bootWith(stored: string | null) {
    if (stored === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, stored);
    vi.resetModules();
    return await import("./settings.svelte");
}

describe("showReadReceiptAvatars", () => {
    it("defaults to true so existing users keep the avatars", async () => {
        const fresh = await bootWith(null);
        expect(fresh.settingsState.showReadReceiptAvatars).toBe(true);
    });

    it("reads a stored 'false' back at boot, so the toggle survives a reload", async () => {
        const fresh = await bootWith("false");
        expect(fresh.settingsState.showReadReceiptAvatars).toBe(false);
    });

    it("writes the value to localStorage under the device-global key", () => {
        setShowReadReceiptAvatars(false);
        expect(localStorage.getItem(KEY)).toBe("false");
        setShowReadReceiptAvatars(true);
        expect(localStorage.getItem(KEY)).toBe("true");
    });

    it("updates the store state", () => {
        setShowReadReceiptAvatars(false);
        expect(settingsState.showReadReceiptAvatars).toBe(false);
        setShowReadReceiptAvatars(true);
        expect(settingsState.showReadReceiptAvatars).toBe(true);
    });

    it("is not account-scoped: the key carries no user id suffix", () => {
        auth.userId = SCOPED_USER;
        setShowReadReceiptAvatars(false);
        const keys = Object.keys(localStorage).filter((k) =>
            k.includes("showReadReceiptAvatars"),
        );
        expect(keys).toEqual([KEY]);
    });

    it("does not disturb the read-receipt privacy setting", () => {
        const before = settingsState.privateReadReceipts;
        setShowReadReceiptAvatars(false);
        expect(settingsState.privateReadReceipts).toBe(before);
    });
});

describe("reduceMotion", () => {
    const RM_KEY = "settings:reduceMotion";

    afterEach(() => {
        setReduceMotion(false);
        localStorage.removeItem(RM_KEY);
        delete document.documentElement.dataset.reduceMotion;
    });

    async function bootReduceMotionWith(stored: string | null) {
        if (stored === null) localStorage.removeItem(RM_KEY);
        else localStorage.setItem(RM_KEY, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    it("defaults to false so motion stays on for existing users", async () => {
        const fresh = await bootReduceMotionWith(null);
        expect(fresh.settingsState.reduceMotion).toBe(false);
    });

    it("reads a stored 'true' back at boot, so the toggle survives a reload", async () => {
        const fresh = await bootReduceMotionWith("true");
        expect(fresh.settingsState.reduceMotion).toBe(true);
    });

    it("writes the value to localStorage under the device-global key", () => {
        setReduceMotion(true);
        expect(localStorage.getItem(RM_KEY)).toBe("true");
        setReduceMotion(false);
        expect(localStorage.getItem(RM_KEY)).toBe("false");
    });

    it("updates the store state", () => {
        setReduceMotion(true);
        expect(settingsState.reduceMotion).toBe(true);
        setReduceMotion(false);
        expect(settingsState.reduceMotion).toBe(false);
    });

    it("is not account-scoped: the key carries no user id suffix", () => {
        auth.userId = SCOPED_USER;
        setReduceMotion(true);
        const keys = Object.keys(localStorage).filter((k) =>
            k.includes("reduceMotion"),
        );
        expect(keys).toEqual([RM_KEY]);
    });

    it("reflects the preference onto the root element as data-reduce-motion", () => {
        setReduceMotion(true);
        expect(document.documentElement.dataset.reduceMotion).toBe("true");
        setReduceMotion(false);
        expect(document.documentElement.dataset.reduceMotion).toBeUndefined();
    });
});

describe("linkPreviewMedia", () => {
    const LP_KEY = "settings:linkPreviewMedia";

    afterEach(() => {
        setLinkPreviewMedia("all");
        localStorage.removeItem(LP_KEY);
    });

    async function bootLinkPreviewWith(stored: string | null) {
        if (stored === null) localStorage.removeItem(LP_KEY);
        else localStorage.setItem(LP_KEY, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    it("defaults to 'all' so embeds and GIFs show without a click", async () => {
        const fresh = await bootLinkPreviewWith(null);
        expect(fresh.settingsState.linkPreviewMedia).toBe("all");
    });

    it("reads a stored value back at boot, so the choice survives a reload", async () => {
        const fresh = await bootLinkPreviewWith("proxied");
        expect(fresh.settingsState.linkPreviewMedia).toBe("proxied");
    });

    it("falls back to the default when localStorage holds junk", async () => {
        const fresh = await bootLinkPreviewWith("garbage");
        expect(fresh.settingsState.linkPreviewMedia).toBe("all");
    });

    it("writes the value under the device-global key", () => {
        setLinkPreviewMedia("none");
        expect(localStorage.getItem(LP_KEY)).toBe("none");
        expect(settingsState.linkPreviewMedia).toBe("none");
    });

    it("is not account-scoped: the key carries no user id suffix", () => {
        auth.userId = SCOPED_USER;
        setLinkPreviewMedia("proxied");
        const keys = Object.keys(localStorage).filter((k) =>
            k.includes("linkPreviewMedia"),
        );
        expect(keys).toEqual([LP_KEY]);
    });

    it("normalizes a bad value passed to the setter", () => {
        setLinkPreviewMedia("nonsense" as never);
        expect(settingsState.linkPreviewMedia).toBe("all");
        expect(localStorage.getItem(LP_KEY)).toBe("all");
    });
});

describe("linkPreviewsEnabled", () => {
    const LPE_KEY = "settings:linkPreviewsEnabled";

    afterEach(() => {
        setLinkPreviewsEnabled(true);
        localStorage.removeItem(LPE_KEY);
    });

    async function bootLinkPreviewsEnabledWith(stored: string | null) {
        if (stored === null) localStorage.removeItem(LPE_KEY);
        else localStorage.setItem(LPE_KEY, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    it("defaults to true so link previews load by default", async () => {
        const fresh = await bootLinkPreviewsEnabledWith(null);
        expect(fresh.settingsState.linkPreviewsEnabled).toBe(true);
    });

    it("reads a stored 'false' back at boot, so the toggle survives a reload", async () => {
        const fresh = await bootLinkPreviewsEnabledWith("false");
        expect(fresh.settingsState.linkPreviewsEnabled).toBe(false);
    });

    it("writes the value to localStorage under the device-global key", () => {
        setLinkPreviewsEnabled(false);
        expect(localStorage.getItem(LPE_KEY)).toBe("false");
        setLinkPreviewsEnabled(true);
        expect(localStorage.getItem(LPE_KEY)).toBe("true");
    });

    it("updates the store state", () => {
        setLinkPreviewsEnabled(false);
        expect(settingsState.linkPreviewsEnabled).toBe(false);
        setLinkPreviewsEnabled(true);
        expect(settingsState.linkPreviewsEnabled).toBe(true);
    });

    it("is not account-scoped: the key carries no user id suffix", () => {
        auth.userId = SCOPED_USER;
        setLinkPreviewsEnabled(false);
        const keys = Object.keys(localStorage).filter((k) =>
            k.includes("linkPreviewsEnabled"),
        );
        expect(keys).toEqual([LPE_KEY]);
    });
});

describe("sendLinkPreviews", () => {
    const SLP_KEY = "settings:sendLinkPreviews";

    afterEach(() => {
        setSendLinkPreviews(true);
        localStorage.removeItem(SLP_KEY);
    });

    async function bootSendLinkPreviewsWith(stored: string | null) {
        if (stored === null) localStorage.removeItem(SLP_KEY);
        else localStorage.setItem(SLP_KEY, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    it("defaults to true so outgoing link previews are attached by default", async () => {
        const fresh = await bootSendLinkPreviewsWith(null);
        expect(fresh.settingsState.sendLinkPreviews).toBe(true);
    });

    it("reads a stored 'false' back at boot, so the toggle survives a reload", async () => {
        const fresh = await bootSendLinkPreviewsWith("false");
        expect(fresh.settingsState.sendLinkPreviews).toBe(false);
    });

    it("writes the value to localStorage and updates the store state", () => {
        setSendLinkPreviews(false);
        expect(localStorage.getItem(SLP_KEY)).toBe("false");
        expect(settingsState.sendLinkPreviews).toBe(false);
        setSendLinkPreviews(true);
        expect(localStorage.getItem(SLP_KEY)).toBe("true");
        expect(settingsState.sendLinkPreviews).toBe(true);
    });
});

describe("decodeBlurhash", () => {
    const KEY = "settings:decodeBlurhash";

    afterEach(() => localStorage.removeItem(KEY));

    it("decodeBlurhash is on by default and remembered", async () => {
        localStorage.removeItem(KEY);
        vi.resetModules();
        const first = await import("./settings.svelte");
        expect(first.settingsState.decodeBlurhash).toBe(true);
        first.setDecodeBlurhash(false);
        expect(first.settingsState.decodeBlurhash).toBe(false);
        vi.resetModules();
        const second = await import("./settings.svelte");
        expect(second.settingsState.decodeBlurhash).toBe(false);
    });
});

const ENCRYPT_DMS_KEY = "settings:encryptNewDms";
// Distinct from the SCOPED_USER above (R7's link-preview suite): both suites
// landed in this file from different branches and each asserts on its own
// account-scoped key, so they must not share an id.
const ENCRYPT_SCOPED_USER = "@precedence:example.org";
const SCOPED_ENCRYPT_DMS_KEY = `${ENCRYPT_DMS_KEY}:${ENCRYPT_SCOPED_USER}`;

/**
 * Same trick as bootWith above, for the account-scoped encryption setting. In a
 * unit test auth.userId is null, so scopedKey() collapses to the bare key.
 */
async function bootWithEncryptDms(stored: string | null) {
    if (stored === null) localStorage.removeItem(ENCRYPT_DMS_KEY);
    else localStorage.setItem(ENCRYPT_DMS_KEY, stored);
    vi.resetModules();
    return await import("./settings.svelte");
}

describe("encryptNewDms", () => {
    // clear(), not removeItem(): the scoped test below calls
    // reloadAccountSettings() with a non-null auth.userId, and readScoped()
    // ADOPTS any bare `settings:*` key it finds into that account's scope and
    // deletes the original. Nothing collides today, but leaving those adopted
    // keys behind would make this file order-dependent.
    afterEach(() => {
        localStorage.clear();
    });

    it("defaults to on for an account that never touched the toggle", async () => {
        const fresh = await bootWithEncryptDms(null);
        expect(fresh.settingsState.encryptNewDms).toBe(true);
    });

    // The whole point of the default flip: it must not override a choice.
    it("keeps an explicit off, so the new default cannot overrule the user", async () => {
        const fresh = await bootWithEncryptDms("false");
        expect(fresh.settingsState.encryptNewDms).toBe(false);
    });

    it("keeps an explicit on", async () => {
        const fresh = await bootWithEncryptDms("true");
        expect(fresh.settingsState.encryptNewDms).toBe(true);
    });

    // A value that is neither "true" nor "false" is a corrupt/foreign write,
    // not an absent key — readAccountBool treats it as off rather than silently
    // turning encryption on for a value nobody wrote.
    it("treats an unrecognised stored value as off, not as absent", async () => {
        const fresh = await bootWithEncryptDms("yes");
        expect(fresh.settingsState.encryptNewDms).toBe(false);
    });

    it("persists an explicit off through the setter", async () => {
        const fresh = await bootWithEncryptDms(null);
        fresh.setEncryptNewDms(false);
        expect(localStorage.getItem(ENCRYPT_DMS_KEY)).toBe("false");
        expect(fresh.settingsState.encryptNewDms).toBe(false);
    });

    // The path a real session takes. settingsState is built at module init, when
    // auth.userId is still null — so the boot read hits the BARE key and a
    // per-account choice is invisible until reloadAccountSettings() runs (from
    // AppShell on mount, and again on every account switch). That reload is
    // where an explicit off has to win for a logged-in account; assert it there
    // rather than at boot, so this stays a precedence test and not a second
    // assertion about the default.
    it("keeps an explicit off under the account-scoped key after a reload", async () => {
        localStorage.removeItem(ENCRYPT_DMS_KEY);
        localStorage.setItem(SCOPED_ENCRYPT_DMS_KEY, "false");
        vi.resetModules();
        const fresh = await import("./settings.svelte");
        const { auth } = await import("./auth.svelte");
        auth.userId = ENCRYPT_SCOPED_USER;
        try {
            fresh.reloadAccountSettings();
            expect(fresh.settingsState.encryptNewDms).toBe(false);
        } finally {
            auth.userId = null;
        }
    });
});

describe("themePresets (legacy, pre-unified)", () => {
    afterEach(() => {
        settingsState.themePresets = {};
        settingsState.activePreset = "";
        localStorage.clear();
    });

    it("saveThemePreset stores the preset and makes it available", () => {
        saveThemePreset("A", { accent: "#010203" });
        // Now wraps as {base, colors}
        expect(settingsState.themePresets.A).toMatchObject({
            base: "dark",
            colors: { accent: "#010203" },
        });
    });

    it("setActivePreset sets the active preset name", () => {
        saveThemePreset("A", { accent: "#010203" });
        setActivePreset("A");
        expect(settingsState.activePreset).toBe("A");
    });

    it("activePresetColors returns the colors for the active preset", () => {
        saveThemePreset("A", { accent: "#010203" });
        setActivePreset("A");
        expect(activePresetColors()).toEqual({ accent: "#010203" });
    });

    it("activePresetColors returns null when no preset is active", () => {
        expect(activePresetColors()).toBe(null);
    });

    it("activePresetColors returns null when active preset does not exist", () => {
        setActivePreset("nonexistent");
        expect(activePresetColors()).toBe(null);
    });

    it("customizationSnapshot includes themePresets and activePreset", () => {
        saveThemePreset("A", { accent: "#010203" });
        setActivePreset("A");
        const snap = customizationSnapshot();
        // Now in {base, colors} format
        expect(snap.themePresets).toMatchObject({
            A: { base: "dark", colors: { accent: "#010203" } },
        });
        expect(snap.activePreset).toBe("A");
    });

    it("deleteThemePreset removes the preset", () => {
        saveThemePreset("A", { accent: "#010203" });
        deleteThemePreset("A");
        expect(settingsState.themePresets.A).toBeUndefined();
    });

    it("deleteThemePreset clears active when deleting the active preset", () => {
        saveThemePreset("A", { accent: "#010203" });
        setActivePreset("A");
        deleteThemePreset("A");
        expect(settingsState.activePreset).toBe("");
        expect(activePresetColors()).toBe(null);
    });

    it("deleteThemePreset does not clear active when deleting a different preset", () => {
        saveThemePreset("A", { accent: "#010203" });
        saveThemePreset("B", { accent: "#040506" });
        setActivePreset("A");
        deleteThemePreset("B");
        expect(settingsState.activePreset).toBe("A");
    });
});

describe("unified theming (base + overlay)", () => {
    afterEach(() => {
        settingsState.themePresets = {};
        settingsState.activePreset = "";
        localStorage.clear();
        vi.restoreAllMocks();
    });

    it("setActivePreset with a built-in applies its base and writes themeBase", () => {
        const applyPresetSpy = vi.spyOn(themeModule, "applyPreset");
        setActivePreset("Default AMOLED");
        expect(settingsState.activePreset).toBe("Default AMOLED");
        expect(localStorage.getItem("settings:themeBase")).toBe("amoled");
        expect(applyPresetSpy).toHaveBeenCalledWith("amoled", null);
    });

    it("setActivePreset with a custom preset applies its base and colors", () => {
        const applyPresetSpy = vi.spyOn(themeModule, "applyPreset");
        saveCustomPreset("MyTheme", "light", { accent: "#123456" });
        setActivePreset("MyTheme");
        expect(settingsState.activePreset).toBe("MyTheme");
        expect(localStorage.getItem("settings:themeBase")).toBe("light");
        expect(applyPresetSpy).toHaveBeenCalledWith("light", {
            accent: "#123456",
        });
    });

    it("saveCustomPreset stores a preset with base and colors", () => {
        saveCustomPreset("Custom", "dark", {
            background: "#111111",
            accent: "#ff0000",
        });
        expect(settingsState.themePresets.Custom).toMatchObject({
            base: "dark",
            colors: { background: "#111111", accent: "#ff0000" },
        });
    });

    it("saveCustomPreset sanitizes colors", () => {
        saveCustomPreset("Custom", "light", {
            accent: "#abc",
            bogus: "nope",
        } as any);
        expect(settingsState.themePresets.Custom).toMatchObject({
            base: "light",
            colors: { accent: "#aabbcc" },
        });
    });

    it("saveCustomPreset refuses to shadow a built-in name", () => {
        expect(() => saveCustomPreset("Default Dark", "light", {})).toThrow();
    });

    it("deleteCustomPreset removes a custom preset", () => {
        saveCustomPreset("Custom", "dark", { accent: "#123456" });
        deleteCustomPreset("Custom");
        expect(settingsState.themePresets.Custom).toBeUndefined();
    });

    it("deleteCustomPreset refuses to delete a built-in", () => {
        deleteCustomPreset("Default Dark");
        // Should be a no-op - just verify it doesn't throw or corrupt state
        expect(settingsState.activePreset).toBe("");
    });

    it("deleteCustomPreset resets to Default Dark when deleting the active preset", () => {
        saveCustomPreset("Custom", "light", { accent: "#abcdef" });
        setActivePreset("Custom");
        deleteCustomPreset("Custom");
        expect(settingsState.activePreset).toBe("Default Dark");
        expect(settingsState.themePresets.Custom).toBeUndefined();
    });

    it("forkActivePreset creates a new custom preset from a built-in", () => {
        setActivePreset("Default Light");
        forkActivePreset("My Light", { accent: "#fedcba" });
        expect(settingsState.themePresets["My Light"]).toMatchObject({
            base: "light",
            colors: { accent: "#fedcba" },
        });
        // Built-in should remain untouched (it's not stored, just resolved)
        expect(settingsState.themePresets["Default Light"]).toBeUndefined();
    });

    it("forkActivePreset dedupes the name if shadowing a built-in", () => {
        setActivePreset("Default Dark");
        forkActivePreset("Default Dark", { accent: "#abcdef" });
        expect(settingsState.themePresets["Default Dark (Copy)"]).toMatchObject(
            {
                base: "dark",
                colors: { accent: "#abcdef" },
            },
        );
    });

    it("compat: setTheme(base) switches to the matching built-in preset", () => {
        setTheme("amoled");
        expect(settingsState.activePreset).toBe("Default AMOLED");
    });

    it("compat: settingsState.theme returns the active base", () => {
        setActivePreset("Default Light");
        expect(settingsState.theme).toBe("light");
        saveCustomPreset("MyAmoled", "amoled", { accent: "#abcdef" });
        setActivePreset("MyAmoled");
        expect(settingsState.theme).toBe("amoled");
    });

    it("migration: legacy settings:theme migrates to activePreset on boot", async () => {
        localStorage.setItem("settings:theme", "light");
        localStorage.removeItem("settings:activePreset");
        vi.resetModules();
        const fresh = await import("./settings.svelte");
        expect(fresh.settingsState.activePreset).toBe("Default Light");
    });

    it("readThemePresets back-compat: wraps old colors-only shape as {base:dark, colors}", async () => {
        localStorage.setItem(
            "settings:themePresets",
            JSON.stringify({ OldPreset: { accent: "#123456" } }),
        );
        vi.resetModules();
        const fresh = await import("./settings.svelte");
        expect(fresh.settingsState.themePresets.OldPreset).toMatchObject({
            base: "dark",
            colors: { accent: "#123456" },
        });
    });

    it("renameCustomPreset moves base and colors to the new key", () => {
        saveCustomPreset("OldName", "light", { accent: "#123456" });
        const result = renameCustomPreset("OldName", "NewName");
        expect(result).toBe(true);
        expect(settingsState.themePresets.NewName).toMatchObject({
            base: "light",
            colors: { accent: "#123456" },
        });
        expect(settingsState.themePresets.OldName).toBeUndefined();
    });

    it("renameCustomPreset updates activePreset when renaming the active preset", () => {
        saveCustomPreset("Current", "dark", { background: "#111111" });
        setActivePreset("Current");
        const result = renameCustomPreset("Current", "Renamed");
        expect(result).toBe(true);
        expect(settingsState.activePreset).toBe("Renamed");
        expect(settingsState.themePresets.Renamed).toMatchObject({
            base: "dark",
            colors: { background: "#111111" },
        });
    });

    it("renameCustomPreset returns false for built-in presets", () => {
        const result = renameCustomPreset("Default Dark", "NewName");
        expect(result).toBe(false);
        expect(settingsState.themePresets.NewName).toBeUndefined();
    });

    it("renameCustomPreset returns false when oldName does not exist", () => {
        const result = renameCustomPreset("Nonexistent", "NewName");
        expect(result).toBe(false);
        expect(settingsState.themePresets.NewName).toBeUndefined();
    });

    it("renameCustomPreset returns false when newName collides with a built-in", () => {
        saveCustomPreset("Custom", "dark", { accent: "#123456" });
        const result = renameCustomPreset("Custom", "Default Dark");
        expect(result).toBe(false);
        expect(settingsState.themePresets.Custom).toMatchObject({
            base: "dark",
            colors: { accent: "#123456" },
        });
        expect(settingsState.themePresets["Default Dark"]).toBeUndefined();
    });

    it("renameCustomPreset returns false when newName collides with another custom preset", () => {
        saveCustomPreset("First", "dark", { accent: "#111111" });
        saveCustomPreset("Second", "light", { accent: "#222222" });
        const result = renameCustomPreset("First", "Second");
        expect(result).toBe(false);
        expect(settingsState.themePresets.First).toMatchObject({
            base: "dark",
            colors: { accent: "#111111" },
        });
        expect(settingsState.themePresets.Second).toMatchObject({
            base: "light",
            colors: { accent: "#222222" },
        });
    });

    it("renameCustomPreset returns false when newName is empty after trimming", () => {
        saveCustomPreset("Custom", "dark", { accent: "#123456" });
        const result = renameCustomPreset("Custom", "   ");
        expect(result).toBe(false);
        expect(settingsState.themePresets.Custom).toMatchObject({
            base: "dark",
            colors: { accent: "#123456" },
        });
    });

    it("renameCustomPreset returns true and no-ops when newName equals oldName", () => {
        saveCustomPreset("Same", "dark", { accent: "#123456" });
        const result = renameCustomPreset("Same", "Same");
        expect(result).toBe(true);
        expect(settingsState.themePresets.Same).toMatchObject({
            base: "dark",
            colors: { accent: "#123456" },
        });
    });
});

describe("pauseVideoOnScrollOff", () => {
    const PVK = "settings:pauseVideoOnScrollOff";

    async function bootPause(stored: string | null) {
        if (stored === null) localStorage.removeItem(PVK);
        else localStorage.setItem(PVK, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    afterEach(() => {
        localStorage.removeItem("settings:pauseVideoOnScrollOff");
    });

    it("defaults to true so playing videos pause off-screen out of the box", async () => {
        const fresh = await bootPause(null);
        expect(fresh.settingsState.pauseVideoOnScrollOff).toBe(true);
    });

    it("reads a stored false at boot (the setting actually survives a reload)", async () => {
        const fresh = await bootPause("false");
        expect(fresh.settingsState.pauseVideoOnScrollOff).toBe(false);
    });

    it("persists the setter's value to localStorage", async () => {
        const fresh = await bootPause(null);
        fresh.setPauseVideoOnScrollOff(false);
        expect(fresh.settingsState.pauseVideoOnScrollOff).toBe(false);
        expect(localStorage.getItem("settings:pauseVideoOnScrollOff")).toBe(
            "false",
        );
    });
});

describe("autoplayGifVideos", () => {
    const AK = "settings:autoplayGifVideos";

    async function bootAutoplay(stored: string | null) {
        if (stored === null) localStorage.removeItem(AK);
        else localStorage.setItem(AK, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    afterEach(() => {
        localStorage.removeItem(AK);
    });

    it("defaults to true so GIF videos autoplay out of the box", async () => {
        const fresh = await bootAutoplay(null);
        expect(fresh.settingsState.autoplayGifVideos).toBe(true);
    });

    it("reads a stored false at boot", async () => {
        const fresh = await bootAutoplay("false");
        expect(fresh.settingsState.autoplayGifVideos).toBe(false);
    });

    it("persists the setter's value to localStorage", async () => {
        const fresh = await bootAutoplay(null);
        fresh.setAutoplayGifVideos(false);
        expect(fresh.settingsState.autoplayGifVideos).toBe(false);
        expect(localStorage.getItem(AK)).toBe("false");
    });
});

describe("faststartVideos", () => {
    const FK = "settings:faststartVideos";

    async function bootFaststart(stored: string | null) {
        if (stored === null) localStorage.removeItem(FK);
        else localStorage.setItem(FK, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    afterEach(() => {
        localStorage.removeItem(FK);
    });

    it("defaults to true so sent videos stream out of the box", async () => {
        const fresh = await bootFaststart(null);
        expect(fresh.settingsState.faststartVideos).toBe(true);
    });

    it("reads a stored false at boot", async () => {
        const fresh = await bootFaststart("false");
        expect(fresh.settingsState.faststartVideos).toBe(false);
    });

    it("persists the setter's value to localStorage", async () => {
        const fresh = await bootFaststart(null);
        fresh.setFaststartVideos(false);
        expect(fresh.settingsState.faststartVideos).toBe(false);
        expect(localStorage.getItem(FK)).toBe("false");
    });
});

describe("progressiveJpegs", () => {
    const PK = "settings:progressiveJpegs";

    async function boot(stored: string | null) {
        if (stored === null) localStorage.removeItem(PK);
        else localStorage.setItem(PK, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    afterEach(() => {
        localStorage.removeItem(PK);
    });

    it("defaults to true so sent photos load progressively", async () => {
        const fresh = await boot(null);
        expect(fresh.settingsState.progressiveJpegs).toBe(true);
    });

    it("reads a stored false at boot", async () => {
        const fresh = await boot("false");
        expect(fresh.settingsState.progressiveJpegs).toBe(false);
    });

    it("persists the setter's value to localStorage", async () => {
        const fresh = await boot(null);
        fresh.setProgressiveJpegs(false);
        expect(fresh.settingsState.progressiveJpegs).toBe(false);
        expect(localStorage.getItem(PK)).toBe("false");
    });
});

describe("highlightMentions (synced customization)", () => {
    afterEach(() => {
        setHighlightMentions(true);
        localStorage.removeItem("settings:highlightMentions");
    });

    it("defaults to true and persists a toggle", () => {
        expect(settingsState.highlightMentions).toBe(true);
        setHighlightMentions(false);
        expect(settingsState.highlightMentions).toBe(false);
        expect(localStorage.getItem("settings:highlightMentions")).toBe(
            "false",
        );
        expect(customizationSnapshot().highlightMentions).toBe(false);
    });

    it("adopts a synced value from account data", () => {
        applyCustomization({ highlightMentions: false });
        expect(settingsState.highlightMentions).toBe(false);
        expect(localStorage.getItem("settings:highlightMentions")).toBe(
            "false",
        );
    });
});

describe("holdToOpenMessageMenu (device-local)", () => {
    it("persists to the bare (non-account-scoped) key", () => {
        setHoldToOpenMessageMenu(true);
        expect(settingsState.holdToOpenMessageMenu).toBe(true);
        expect(localStorage.getItem("settings:holdToOpenMessageMenu")).toBe(
            "true",
        );
        setHoldToOpenMessageMenu(false); // restore
    });

    it("is NOT part of the synced customization snapshot", () => {
        const snap = customizationSnapshot() as Record<string, unknown>;
        expect("holdToOpenMessageMenu" in snap).toBe(false);
    });
});

describe("spellCheckEnabled (device-local)", () => {
    const SP_KEY = "settings:spellCheckEnabled";

    afterEach(() => {
        setSpellCheckEnabled(true);
        localStorage.removeItem(SP_KEY);
        document.documentElement.removeAttribute("spellcheck");
    });

    async function bootSpellCheckWith(stored: string | null) {
        if (stored === null) localStorage.removeItem(SP_KEY);
        else localStorage.setItem(SP_KEY, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    it("defaults to true so spelling suggestions stay on", async () => {
        const fresh = await bootSpellCheckWith(null);
        expect(fresh.settingsState.spellCheckEnabled).toBe(true);
    });

    it("reads a stored false at boot, so the toggle survives a reload", async () => {
        const fresh = await bootSpellCheckWith("false");
        expect(fresh.settingsState.spellCheckEnabled).toBe(false);
    });

    it("writes the value to localStorage under the device-global key", () => {
        setSpellCheckEnabled(false);
        expect(localStorage.getItem(SP_KEY)).toBe("false");
        setSpellCheckEnabled(true);
        expect(localStorage.getItem(SP_KEY)).toBe("true");
    });

    it("reflects the setting onto the root element", () => {
        setSpellCheckEnabled(false);
        expect(document.documentElement.getAttribute("spellcheck")).toBe(
            "false",
        );
        setSpellCheckEnabled(true);
        expect(document.documentElement.hasAttribute("spellcheck")).toBe(false);
    });

    it("is not account-scoped: the key carries no user id suffix", () => {
        auth.userId = SCOPED_USER;
        setSpellCheckEnabled(false);
        const keys = Object.keys(localStorage).filter((k) =>
            k.includes("spellCheckEnabled"),
        );
        expect(keys).toEqual([SP_KEY]);
    });

    it("is NOT part of the synced customization snapshot", () => {
        const snap = customizationSnapshot() as Record<string, unknown>;
        expect("spellCheckEnabled" in snap).toBe(false);
    });
});

describe("minimizeToTrayOnClose", () => {
    const MTT_KEY = "settings:minimizeToTrayOnClose";

    afterEach(() => {
        setMinimizeToTrayOnClose(true);
        localStorage.removeItem(MTT_KEY);
    });

    async function bootMinimizeToTrayWith(stored: string | null) {
        if (stored === null) localStorage.removeItem(MTT_KEY);
        else localStorage.setItem(MTT_KEY, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    it("defaults to true so the window hides to tray on close by default", async () => {
        const fresh = await bootMinimizeToTrayWith(null);
        expect(fresh.settingsState.minimizeToTrayOnClose).toBe(true);
    });

    it("reads a stored 'false' back at boot, so the toggle survives a reload", async () => {
        const fresh = await bootMinimizeToTrayWith("false");
        expect(fresh.settingsState.minimizeToTrayOnClose).toBe(false);
    });

    it("writes the value to localStorage under the device-global key", () => {
        setMinimizeToTrayOnClose(false);
        expect(localStorage.getItem(MTT_KEY)).toBe("false");
        setMinimizeToTrayOnClose(true);
        expect(localStorage.getItem(MTT_KEY)).toBe("true");
    });

    it("updates the store state", () => {
        setMinimizeToTrayOnClose(false);
        expect(settingsState.minimizeToTrayOnClose).toBe(false);
        setMinimizeToTrayOnClose(true);
        expect(settingsState.minimizeToTrayOnClose).toBe(true);
    });

    it("is not account-scoped: the key carries no user id suffix", () => {
        auth.userId = SCOPED_USER;
        setMinimizeToTrayOnClose(false);
        const keys = Object.keys(localStorage).filter((k) =>
            k.includes("minimizeToTrayOnClose"),
        );
        expect(keys).toEqual([MTT_KEY]);
    });
});

describe("callVideoCodec", () => {
    afterEach(() => setCallVideoCodec("h264"));

    it("defaults to automatic and only ever holds a known choice", () => {
        expect(normalizeCallVideoCodec(null)).toBe("auto");
        expect(normalizeCallVideoCodec("theora")).toBe("auto");
        expect(normalizeCallVideoCodec("auto")).toBe("auto");
        expect(normalizeCallVideoCodec("vp9")).toBe("vp9");
        expect(normalizeCallVideoCodec("h265")).toBe("h265");
        expect(normalizeCallVideoCodec("vp8")).toBe("vp8");
    });

    it("stores the choice, normalized", () => {
        setCallVideoCodec("vp8");
        expect(settingsState.callVideoCodec).toBe("vp8");
        setCallVideoCodec("av1");
        expect(settingsState.callVideoCodec).toBe("av1");
        setCallVideoCodec("mpeg2");
        expect(settingsState.callVideoCodec).toBe("auto");
    });
});

describe("gifsAsGifv", () => {
    const GK = "settings:gifsAsGifv";

    async function boot(stored: string | null) {
        if (stored === null) localStorage.removeItem(GK);
        else localStorage.setItem(GK, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    afterEach(() => {
        localStorage.removeItem(GK);
    });

    it("defaults to false so GIFs are sent as picked", async () => {
        const fresh = await boot(null);
        expect(fresh.settingsState.gifsAsGifv).toBe(false);
    });

    it("persists the setter's value to localStorage", async () => {
        const fresh = await boot(null);
        fresh.setGifsAsGifv(true);
        expect(fresh.settingsState.gifsAsGifv).toBe(true);
        expect(localStorage.getItem(GK)).toBe("true");
    });
});

describe("hideRecentEmoji", () => {
    const HK = "settings:hideRecentEmoji";

    async function boot(stored: string | null) {
        if (stored === null) localStorage.removeItem(HK);
        else localStorage.setItem(HK, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    afterEach(() => {
        localStorage.removeItem(HK);
    });

    it("defaults to false so the Recently Used section is shown", async () => {
        const fresh = await boot(null);
        expect(fresh.settingsState.hideRecentEmoji).toBe(false);
    });

    it("persists the setter's value to localStorage", async () => {
        const fresh = await boot(null);
        fresh.setHideRecentEmoji(true);
        expect(fresh.settingsState.hideRecentEmoji).toBe(true);
        expect(localStorage.getItem(HK)).toBe("true");
    });
});

describe("stickyCallMembership (account-scoped)", () => {
    const SK_KEY = "settings:stickyCallMembership";
    const SCOPED_SK_KEY = `${SK_KEY}:${SCOPED_USER}`;

    afterEach(async () => {
        localStorage.removeItem(SK_KEY);
        localStorage.removeItem(SCOPED_SK_KEY);
        const { auth: a } = await import("$lib/stores/auth.svelte");
        a.userId = null;
    });

    /** Boot with `stored` under the account-scoped key, signed in as
     *  SCOPED_USER, then reload the account settings as session restore does. */
    async function bootSignedIn(stored: string | null) {
        if (stored === null) localStorage.removeItem(SCOPED_SK_KEY);
        else localStorage.setItem(SCOPED_SK_KEY, stored);
        vi.resetModules();
        const fresh = await import("./settings.svelte");
        const { auth: a } = await import("$lib/stores/auth.svelte");
        a.userId = SCOPED_USER;
        fresh.reloadAccountSettings();
        return fresh;
    }

    it("defaults to off for an account that never touched it", async () => {
        expect(
            (await bootSignedIn(null)).settingsState.stickyCallMembership,
        ).toBe(false);
    });

    it("reads a stored true for the account at reload", async () => {
        expect(
            (await bootSignedIn("true")).settingsState.stickyCallMembership,
        ).toBe(true);
    });

    it("saves the choice under the account's key", async () => {
        const fresh = await bootSignedIn(null);
        fresh.setStickyCallMembership(true);
        expect(fresh.settingsState.stickyCallMembership).toBe(true);
        expect(localStorage.getItem(SCOPED_SK_KEY)).toBe("true");
        expect(localStorage.getItem(SK_KEY)).toBeNull();
    });

    it("does not carry an old device-global value into any account", async () => {
        localStorage.setItem(SK_KEY, "true");
        vi.resetModules();
        const fresh = await import("./settings.svelte");
        expect(localStorage.getItem(SK_KEY)).toBeNull();
        const { auth: a } = await import("$lib/stores/auth.svelte");
        a.userId = SCOPED_USER;
        fresh.reloadAccountSettings();
        expect(fresh.settingsState.stickyCallMembership).toBe(false);
        expect(localStorage.getItem(SCOPED_SK_KEY)).toBeNull();
    });
});

describe("orderHints (device-local)", () => {
    const OH_KEY = "settings:orderHints";

    afterEach(() => {
        setOrderHints(true);
        localStorage.removeItem(OH_KEY);
    });

    async function bootWith(stored: string | null) {
        if (stored === null) localStorage.removeItem(OH_KEY);
        else localStorage.setItem(OH_KEY, stored);
        vi.resetModules();
        return await import("./settings.svelte");
    }

    it("defaults to on", async () => {
        expect((await bootWith(null)).settingsState.orderHints).toBe(true);
    });

    it("reads a stored false at boot", async () => {
        expect((await bootWith("false")).settingsState.orderHints).toBe(false);
    });

    it("saves the choice", () => {
        setOrderHints(false);
        expect(settingsState.orderHints).toBe(false);
        expect(localStorage.getItem(OH_KEY)).toBe("false");
    });
});

describe("screen-share bitrate: old 8 Mbps default to automatic", () => {
    const USER = "@bitrate:example.org";
    let scoped: (base: string) => string;

    /** A restart signed in as USER: fresh modules, auth set before settings
     *  load, as session restore does before the account's settings are read. */
    async function boot() {
        vi.resetModules();
        const a = await import("$lib/stores/auth.svelte");
        a.auth.userId = USER;
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        scoped = (base) => scopedKey(base, USER);
        const fresh = await import("./settings.svelte");
        fresh.reloadAccountSettings();
        return { fresh, auth: a.auth };
    }

    afterEach(async () => {
        for (const k of Object.keys(localStorage))
            if (k.includes("screenShareBitrate")) localStorage.removeItem(k);
        const a = await import("$lib/stores/auth.svelte");
        a.auth.userId = null;
    });

    it("turns the old 8 Mbps default into automatic once, then leaves picks alone", async () => {
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        localStorage.setItem(
            scopedKey("settings:screenShareBitrate", USER),
            "8000000",
        );
        let { fresh } = await boot();
        expect(fresh.settingsState.screenShareBitrate).toBe(0);
        expect(
            localStorage.getItem(scoped("settings:screenShareBitrate")),
        ).toBe("0");
        // A cap picked by hand after the update stands across restarts.
        fresh.setScreenShareBitrate(8_000_000);
        ({ fresh } = await boot());
        expect(fresh.settingsState.screenShareBitrate).toBe(8_000_000);
    });

    it("keeps any other saved pick, above 8 Mbps too", async () => {
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        localStorage.setItem(
            scopedKey("settings:screenShareBitrate", USER),
            "18000000",
        );
        const { fresh } = await boot();
        expect(fresh.settingsState.screenShareBitrate).toBe(18_000_000);
    });

    it("waits for a signed-in account rather than marking the bare key done", async () => {
        vi.resetModules();
        await import("./settings.svelte");
        expect(
            localStorage.getItem("settings:screenShareBitrateAuto"),
        ).toBeNull();
    });
});

describe("per-account theme scoping", () => {
    const ALICE = "@alice:example.org";
    const BOB = "@bob:example.org";

    function setRegistry(activeUserId: string | null, userIds: string[]) {
        localStorage.setItem(
            "matrix_accounts",
            JSON.stringify({
                version: 1,
                activeUserId,
                accounts: userIds.map((userId) => ({
                    userId,
                    accessToken: "tok-" + userId,
                    deviceId: "DEV",
                    homeserverUrl: "https://example.org",
                })),
            }),
        );
    }

    async function bootAs(activeUserId: string | null, userIds: string[] = []) {
        if (userIds.length > 0) {
            setRegistry(activeUserId, userIds);
        } else {
            localStorage.removeItem("matrix_accounts");
        }
        vi.resetModules();
        const a = await import("$lib/stores/auth.svelte");
        a.auth.userId = null;
        const fresh = await import("./settings.svelte");
        const accounts = await import("$lib/stores/accounts.svelte");
        const storage = await import("$lib/utils/themeStorage");
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        const cleanup = await import("$lib/utils/sessionCleanup");
        return { fresh, auth: a.auth, accounts, storage, scopedKey, cleanup };
    }

    afterEach(async () => {
        localStorage.clear();
        delete document.documentElement.dataset.theme;
        document.documentElement.style.cssText = "";
        const a = await import("$lib/stores/auth.svelte");
        a.auth.userId = null;
    });

    it("isolates activePreset, themePresets, themeBase, themeVars, and DOM styles per account at boot", async () => {
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        const {
            ACTIVE_PRESET_KEY,
            THEME_BASE_KEY,
            THEME_PRESETS_KEY,
            THEME_VARS_KEY,
        } = await import("$lib/utils/themeStorage");

        localStorage.setItem(scopedKey(ACTIVE_PRESET_KEY, ALICE), "AliceNeon");
        localStorage.setItem(
            scopedKey(THEME_PRESETS_KEY, ALICE),
            JSON.stringify({
                AliceNeon: {
                    base: "amoled",
                    colors: { accent: "#ff00aa" },
                    updatedAt: 100,
                },
            }),
        );
        localStorage.setItem(
            scopedKey(ACTIVE_PRESET_KEY, BOB),
            "Default Light",
        );

        const aliceBoot = await bootAs(ALICE, [ALICE, BOB]);
        expect(aliceBoot.fresh.settingsState.activePreset).toBe("AliceNeon");
        expect(aliceBoot.fresh.settingsState.theme).toBe("amoled");
        expect(document.documentElement.dataset.theme).toBe("amoled");
        expect(
            document.documentElement.style.getPropertyValue("--zam-accent"),
        ).toBe("#ff00aa");
        expect(localStorage.getItem(scopedKey(THEME_BASE_KEY, ALICE))).toBe(
            "amoled",
        );
        expect(
            localStorage.getItem(scopedKey(THEME_VARS_KEY, ALICE)),
        ).toContain("--zam-accent:#ff00aa");

        const bobBoot = await bootAs(BOB, [ALICE, BOB]);
        expect(bobBoot.fresh.settingsState.activePreset).toBe("Default Light");
        expect(bobBoot.fresh.settingsState.theme).toBe("light");
        expect(
            bobBoot.fresh.settingsState.themePresets.AliceNeon,
        ).toBeUndefined();
        expect(document.documentElement.dataset.theme).toBe("light");
        expect(
            document.documentElement.style.getPropertyValue("--zam-accent"),
        ).toBe("");
        expect(localStorage.getItem(scopedKey(THEME_BASE_KEY, BOB))).toBe(
            "light",
        );
        expect(localStorage.getItem(scopedKey(THEME_VARS_KEY, BOB))).toBe("");
    });

    it("switching to an account with no stored activePreset resets to Default Dark and clears inline vars", async () => {
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        const { ACTIVE_PRESET_KEY, THEME_PRESETS_KEY } =
            await import("$lib/utils/themeStorage");

        localStorage.setItem(
            scopedKey(ACTIVE_PRESET_KEY, ALICE),
            "AliceCustom",
        );
        localStorage.setItem(
            scopedKey(THEME_PRESETS_KEY, ALICE),
            JSON.stringify({
                AliceCustom: {
                    base: "light",
                    colors: { accent: "#112233" },
                    updatedAt: 100,
                },
            }),
        );

        await bootAs(ALICE, [ALICE, BOB]);
        expect(
            document.documentElement.style.getPropertyValue("--zam-accent"),
        ).toBe("#112233");

        const bobBoot = await bootAs(BOB, [ALICE, BOB]);
        expect(bobBoot.fresh.settingsState.activePreset).toBe("");
        expect(bobBoot.fresh.settingsState.theme).toBe("dark");
        expect(document.documentElement.dataset.theme).toBe("dark");
        expect(
            document.documentElement.style.getPropertyValue("--zam-accent"),
        ).toBe("");
    });

    it("reloadAccountSettings reloads activePreset and themePresets when switching auth.userId", async () => {
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        const { ACTIVE_PRESET_KEY, THEME_PRESETS_KEY } =
            await import("$lib/utils/themeStorage");

        localStorage.setItem(scopedKey(ACTIVE_PRESET_KEY, ALICE), "AliceTheme");
        localStorage.setItem(
            scopedKey(THEME_PRESETS_KEY, ALICE),
            JSON.stringify({
                AliceTheme: {
                    base: "amoled",
                    colors: { accent: "#00ff88" },
                    updatedAt: 100,
                },
            }),
        );
        localStorage.setItem(
            scopedKey(ACTIVE_PRESET_KEY, BOB),
            "Default Light",
        );

        const ctx = await bootAs(ALICE, [ALICE, BOB]);
        ctx.auth.userId = ALICE;
        ctx.fresh.reloadAccountSettings();
        expect(ctx.fresh.settingsState.activePreset).toBe("AliceTheme");
        expect(document.documentElement.dataset.theme).toBe("amoled");
        expect(
            document.documentElement.style.getPropertyValue("--zam-accent"),
        ).toBe("#00ff88");

        ctx.auth.userId = BOB;
        ctx.fresh.reloadAccountSettings();
        expect(ctx.fresh.settingsState.activePreset).toBe("Default Light");
        expect(ctx.fresh.settingsState.theme).toBe("light");
        expect(document.documentElement.dataset.theme).toBe("light");
        expect(
            document.documentElement.style.getPropertyValue("--zam-accent"),
        ).toBe("");
    });

    it("adopts legacy bare activePreset and theme once for the first account only", async () => {
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        const { ACTIVE_PRESET_KEY, LEGACY_THEME_KEY } =
            await import("$lib/utils/themeStorage");

        localStorage.setItem(ACTIVE_PRESET_KEY, "LegacyPreset");
        localStorage.setItem(LEGACY_THEME_KEY, "light");

        const aliceBoot = await bootAs(ALICE, [ALICE, BOB]);
        expect(aliceBoot.fresh.settingsState.activePreset).toBe("LegacyPreset");
        expect(localStorage.getItem(ACTIVE_PRESET_KEY)).toBeNull();
        expect(localStorage.getItem(LEGACY_THEME_KEY)).toBeNull();
        expect(localStorage.getItem(scopedKey(ACTIVE_PRESET_KEY, ALICE))).toBe(
            "LegacyPreset",
        );

        const bobBoot = await bootAs(BOB, [ALICE, BOB]);
        expect(bobBoot.fresh.settingsState.activePreset).toBe("");
        expect(
            localStorage.getItem(scopedKey(ACTIVE_PRESET_KEY, BOB)),
        ).toBeNull();
    });

    it("migrates legacy bare theme when bare activePreset is absent", async () => {
        const { scopedKey } = await import("$lib/utils/scopedStorage");
        const { ACTIVE_PRESET_KEY, LEGACY_THEME_KEY } =
            await import("$lib/utils/themeStorage");

        localStorage.setItem(LEGACY_THEME_KEY, "amoled");

        const aliceBoot = await bootAs(ALICE, [ALICE, BOB]);
        expect(aliceBoot.fresh.settingsState.activePreset).toBe(
            "Default AMOLED",
        );
        expect(localStorage.getItem(LEGACY_THEME_KEY)).toBeNull();
        expect(localStorage.getItem(scopedKey(ACTIVE_PRESET_KEY, ALICE))).toBe(
            "Default AMOLED",
        );

        const bobBoot = await bootAs(BOB, [ALICE, BOB]);
        expect(bobBoot.fresh.settingsState.activePreset).toBe("");
    });

    it("saveCustomPreset updates scoped themeBase/themeVars and renameCustomPreset updates scoped activePreset", async () => {
        const ctx = await bootAs(ALICE, [ALICE, BOB]);
        ctx.auth.userId = ALICE;
        ctx.fresh.reloadAccountSettings();

        ctx.fresh.saveCustomPreset("CustomOne", "light", { accent: "#abcdef" });
        ctx.fresh.setActivePreset("CustomOne");
        ctx.fresh.saveCustomPreset("CustomOne", "amoled", {
            accent: "#654321",
        });

        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.THEME_BASE_KEY, ALICE),
            ),
        ).toBe("amoled");
        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.THEME_VARS_KEY, ALICE),
            ),
        ).toContain("--zam-accent:#654321");
        expect(document.documentElement.dataset.theme).toBe("amoled");

        expect(ctx.fresh.renameCustomPreset("CustomOne", "CustomTwo")).toBe(
            true,
        );
        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.ACTIVE_PRESET_KEY, ALICE),
            ),
        ).toBe("CustomTwo");
        expect(localStorage.getItem(ctx.storage.ACTIVE_PRESET_KEY)).toBeNull();
    });

    it("runSessionTeardown preserves the account's themePresets and activePreset", async () => {
        const ctx = await bootAs(ALICE, [ALICE, BOB]);
        ctx.auth.userId = ALICE;
        ctx.fresh.reloadAccountSettings();
        ctx.fresh.saveCustomPreset("Kept", "light", { accent: "#223344" });
        ctx.fresh.setActivePreset("Kept");

        ctx.cleanup.runSessionTeardown();

        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.THEME_PRESETS_KEY, ALICE),
            ),
        ).toContain("Kept");
        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.ACTIVE_PRESET_KEY, ALICE),
            ),
        ).toBe("Kept");
    });

    it("removeAccountById clears that account's theme keys without affecting another account", async () => {
        const ctx = await bootAs(ALICE, [ALICE, BOB]);
        ctx.auth.userId = ALICE;
        ctx.fresh.saveCustomPreset("AliceOnly", "dark", { accent: "#121212" });
        ctx.fresh.setActivePreset("AliceOnly");

        ctx.auth.userId = BOB;
        ctx.fresh.reloadAccountSettings();
        ctx.fresh.saveCustomPreset("BobOnly", "light", { accent: "#343434" });
        ctx.fresh.setActivePreset("BobOnly");

        ctx.accounts.removeAccountById(ALICE);

        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.THEME_PRESETS_KEY, ALICE),
            ),
        ).toBeNull();
        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.ACTIVE_PRESET_KEY, ALICE),
            ),
        ).toBeNull();
        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.THEME_BASE_KEY, ALICE),
            ),
        ).toBeNull();
        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.THEME_VARS_KEY, ALICE),
            ),
        ).toBeNull();

        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.THEME_PRESETS_KEY, BOB),
            ),
        ).toContain("BobOnly");
        expect(
            localStorage.getItem(
                ctx.scopedKey(ctx.storage.ACTIVE_PRESET_KEY, BOB),
            ),
        ).toBe("BobOnly");
    });
});
