import { describe, it, expect } from "vitest";
import {
    RECENT_EMOJI_LIMIT,
    RECENT_EMOJI_COUNT_OPTIONS,
    DEFAULT_RECENT_EMOJI_COUNT,
    DEFAULT_QUICK_REACTIONS,
    normalizeRecentEmojiCount,
    normalizeQuickReactionCount,
    quickReactionMenuRows,
    quickReactionFromKey,
    cleanRecentEntries,
    parseLegacyRecent,
    shownRecentEmoji,
    withLegacyRecent,
    withRecentUses,
    RECENT_SHORTCODE_KEY,
    type RecentEmoji,
    type RecentEntry,
} from "./recentEmoji";

const u = (emoji: string): RecentEmoji => ({ kind: "unicode", emoji });
const c = (shortcode: string, n = shortcode): RecentEmoji => ({
    kind: "custom",
    shortcode,
    url: `mxc://example.org/${n}`,
});

const e = (emoji: string, total = 1, extra = {}): RecentEntry => ({
    emoji,
    total,
    ...extra,
});

describe("withRecentUses", () => {
    it("moves a used emoji to the front and counts it", () => {
        expect(
            withRecentUses([e("👍", 7), e("😅", 84)], [u("😅"), u("🎉")]),
        ).toEqual([e("🎉"), e("😅", 85), e("👍", 7)]);
    });

    it("keeps entries and fields it does not know", () => {
        const list = [e("future:thing", 3), e("👍", 1, { "x.y": 2 })];
        expect(withRecentUses(list, [u("👍")])).toEqual([
            e("👍", 2, { "x.y": 2 }),
            e("future:thing", 3),
        ]);
        expect(list).toHaveLength(2);
    });

    it("stores a custom emoji by its mxc url, with its name", () => {
        expect(withRecentUses([], [c("blob")])).toEqual([
            e("mxc://example.org/blob", 1, { [RECENT_SHORTCODE_KEY]: "blob" }),
        ]);
    });

    it("counts both spellings of an emoji as one", () => {
        expect(withRecentUses([e("❤", 2), e("❤️", 3)], [u("❤️")])).toEqual([
            e("❤️", 6),
        ]);
    });

    it("drops the oldest over the limit and keeps totals in range", () => {
        const full = Array.from({ length: RECENT_EMOJI_LIMIT }, (_, i) =>
            e(`x${i}`),
        );
        const out = withRecentUses(full, [u("👍")]);
        expect(out).toHaveLength(RECENT_EMOJI_LIMIT);
        expect(out.at(-1)?.emoji).toBe(`x${RECENT_EMOJI_LIMIT - 2}`);
        const max = Number.MAX_SAFE_INTEGER;
        expect(withRecentUses([e("👍", max)], [u("👍")])[0].total).toBe(max);
    });
});

describe("cleanRecentEntries", () => {
    it("drops only what breaks the schema", () => {
        const good = [e("👍", 0), e("whatever", 2)];
        const bad = [
            null,
            "👍",
            { emoji: "👍" },
            { emoji: 1, total: 1 },
            e(""),
            e("👍", -1),
            e("👍", 2 ** 53),
            e("👍", NaN),
        ];
        expect(cleanRecentEntries({ recent_emoji: [...bad, ...good] })).toEqual(
            good,
        );
        for (const raw of [null, [], {}, { recent_emoji: {} }])
            expect(cleanRecentEntries(raw)).toEqual([]);
    });
});

describe("shownRecentEmoji", () => {
    it("shows known emoji once and skips the rest", () => {
        expect(
            shownRecentEmoji([
                e("👍"),
                e("text"),
                e("12"),
                e("<img src=x>"),
                e("1️⃣"),
                e("🇯🇵"),
                e("👍"),
                e("mxc://h.org/../x", 1, { [RECENT_SHORTCODE_KEY]: "a" }),
                e("mxc://h.org/x", 1, { [RECENT_SHORTCODE_KEY]: "blob" }),
            ]),
        ).toEqual([
            u("👍"),
            u("1️⃣"),
            u("🇯🇵"),
            { kind: "custom", shortcode: "blob", url: "mxc://h.org/x" },
        ]);
    });

    it("names another client's custom emoji from the packs", () => {
        const list = [e("mxc://h.org/x"), e("mxc://h.org/y")];
        const nameOf = (mxc: string) => (mxc.endsWith("x") ? "cat" : undefined);
        expect(shownRecentEmoji(list, nameOf)).toEqual([
            { kind: "custom", shortcode: "cat", url: "mxc://h.org/x" },
        ]);
    });
});

describe("Zam's old list", () => {
    it("is read without its malformed entries", () => {
        const items = [
            u("👍"),
            { kind: "unicode", emoji: "a b" },
            { kind: "custom", shortcode: "a", url: "https://h.org/x" },
            { kind: "custom", shortcode: "a:\n", url: "mxc://h.org/x" },
            null,
            c("blob"),
        ];
        expect(parseLegacyRecent({ items })).toEqual([u("👍"), c("blob")]);
        expect(parseLegacyRecent(null)).toEqual([]);
    });

    it("goes in front, without what is already there", () => {
        const out = withLegacyRecent([e("👍", 7)], [u("🎉"), u("👍"), u("😅")]);
        expect(out).toEqual([e("🎉"), e("😅"), e("👍", 7)]);
    });
});

describe("normalizeRecentEmojiCount", () => {
    it("accepts the offered choices", () => {
        for (const n of RECENT_EMOJI_COUNT_OPTIONS)
            expect(normalizeRecentEmojiCount(String(n))).toBe(n);
    });

    it("falls back to the default for anything else", () => {
        for (const raw of [null, "", "7", "abc", "-10", "1000"])
            expect(normalizeRecentEmojiCount(raw)).toBe(
                DEFAULT_RECENT_EMOJI_COUNT,
            );
    });
});

describe("normalizeQuickReactionCount", () => {
    it("accepts 0 to 5", () => {
        for (let n = 0; n <= 5; n++)
            expect(normalizeQuickReactionCount(String(n))).toBe(n);
    });

    it("falls back to the default for anything else", () => {
        for (const raw of [null, "", " ", "6", "-1", "1.5", "x"])
            expect(normalizeQuickReactionCount(raw)).toBe(
                DEFAULT_QUICK_REACTIONS,
            );
    });
});

describe("quickReactionMenuRows", () => {
    it("labels unicode by the emoji and custom by its shortcode", () => {
        expect(quickReactionMenuRows([u("👍"), c("blob")])).toEqual([
            { key: "quick-react:0", label: "👍" },
            { key: "quick-react:1", label: ":blob:" },
        ]);
    });

    it("caps the rows", () => {
        const list = Array.from({ length: 30 }, (_, i) => u(`e${i}`));
        expect(quickReactionMenuRows(list)).toHaveLength(10);
        expect(quickReactionMenuRows(list, 3)).toHaveLength(3);
    });

    it("round-trips a key back to its entry", () => {
        const list = [u("a"), c("b")];
        for (const row of quickReactionMenuRows(list))
            expect(quickReactionFromKey(list, row.key)).not.toBeNull();
        expect(quickReactionFromKey(list, "quick-react:1")).toEqual(c("b"));
    });

    it("rejects other keys and out-of-range indexes", () => {
        const list = [u("a")];
        for (const key of [
            "react",
            "quick-react:",
            "quick-react:5",
            "quick-react:-1",
            "quick-react:0x0",
        ])
            expect(quickReactionFromKey(list, key)).toBeNull();
    });
});
