import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const NEW = "m.recent_emoji";
const OLD = "moe.crafty.matrix.recent_emoji";
const server: Record<string, unknown> = {};
const local: Record<string, unknown> = {};
let offline = false;
let liveSync = () => {};
let accountData = (_type: string) => {};
const persist = vi.fn(async (content: unknown) => {
    server[NEW] = content;
});

vi.mock("$lib/matrix/client", () => ({
    RECENT_EMOJI_TYPE: "m.recent_emoji",
    LEGACY_RECENT_EMOJI_TYPE: "moe.crafty.matrix.recent_emoji",
    getCustomEmojis: () => [],
    loadRecentEmoji: (type: string) => local[type] ?? null,
    fetchPrivateAccountDataFromServer: async (type: string) => {
        if (offline) throw new Error("offline");
        return server[type] ?? null;
    },
    persistRecentEmoji: (content: unknown) => persist(content),
    clearLegacyRecentEmoji: async () => {
        server[OLD] = { items: [] };
    },
    onSyncPrepared: () => () => {},
    onLiveSyncDelivered: (cb: () => void) => {
        liveSync = cb;
        return () => {};
    },
    onAccountData: (cb: (type: string) => void) => {
        accountData = cb;
        return () => {};
    },
}));

const { initRecentEmoji, recentEmojiState, recordRecentEmoji } =
    await import("./recentEmoji.svelte");
const u = (emoji: string) => ({ kind: "unicode" as const, emoji });
const shown = () =>
    recentEmojiState.items.map((i) => (i.kind === "unicode" ? i.emoji : i.url));
const both = (type: string, content: unknown) => {
    server[type] = local[type] = content;
};
let stop = () => {};

beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const o of [server, local]) for (const k in o) delete o[k];
    offline = false;
    persist.mockClear();
});
afterEach(() => {
    stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe("recent emoji store", () => {
    it("adds a burst of uses to the server's current list in one write", async () => {
        both(NEW, { recent_emoji: [{ emoji: "👍", total: 7 }] });
        stop = initRecentEmoji();
        // Another client wrote in between, with an entry Zam can't show.
        server[NEW] = {
            recent_emoji: [
                { emoji: "future:x", total: 1 },
                { emoji: "👍", total: 8 },
            ],
            extra: 1,
        };
        recordRecentEmoji(u("👍"));
        recordRecentEmoji(u("🎉"));
        expect(shown()).toEqual(["🎉", "👍"]);
        await vi.advanceTimersByTimeAsync(2000);
        expect(persist).toHaveBeenCalledTimes(1);
        expect(server[NEW]).toEqual({
            recent_emoji: [
                { emoji: "🎉", total: 1 },
                { emoji: "👍", total: 9 },
                { emoji: "future:x", total: 1 },
            ],
            extra: 1,
        });
        expect(shown()).toEqual(["🎉", "👍"]);
    });

    it("writes nothing while the server can't be read, and catches up", async () => {
        stop = initRecentEmoji();
        offline = true;
        recordRecentEmoji(u("👍"));
        await vi.advanceTimersByTimeAsync(2000);
        expect(persist).not.toHaveBeenCalled();
        expect(shown()).toEqual(["👍"]);
        offline = false;
        recordRecentEmoji(u("🎉"));
        await vi.advanceTimersByTimeAsync(2000);
        expect(server[NEW]).toEqual({
            recent_emoji: [
                { emoji: "🎉", total: 1 },
                { emoji: "👍", total: 1 },
            ],
        });
    });

    it("moves Zam's old list over once, after sync", async () => {
        both(OLD, { items: [u("😅"), u("👍")] });
        both(NEW, { recent_emoji: [{ emoji: "👍", total: 7 }] });
        stop = initRecentEmoji();
        expect(shown()).toEqual(["😅", "👍"]);
        await vi.advanceTimersByTimeAsync(5000);
        expect(persist).not.toHaveBeenCalled();
        liveSync();
        await vi.advanceTimersByTimeAsync(0);
        expect(server[NEW]).toEqual({
            recent_emoji: [
                { emoji: "😅", total: 1 },
                { emoji: "👍", total: 7 },
            ],
        });
        expect(server[OLD]).toEqual({ items: [] });
        both(OLD, server[OLD]);
        local[NEW] = server[NEW];
        accountData(OLD);
        await vi.advanceTimersByTimeAsync(0);
        expect(persist).toHaveBeenCalledTimes(1);
        expect(shown()).toEqual(["😅", "👍"]);
    });

    it("saves a pending use when the page goes, but only onto a synced list", async () => {
        stop = initRecentEmoji();
        recordRecentEmoji(u("👍"));
        window.dispatchEvent(new Event("pagehide"));
        expect(persist).not.toHaveBeenCalled();
        liveSync();
        window.dispatchEvent(new Event("pagehide"));
        expect(persist).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(5000);
        expect(persist).toHaveBeenCalledTimes(1);
    });
});
