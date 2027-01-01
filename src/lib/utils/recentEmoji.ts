// Recently used emoji: the list the picker shows first, synced per account as
// the spec's `m.recent_emoji` (v1.18), which other clients share.
//
// Pure logic only. The store (stores/recentEmoji.svelte.ts) owns persistence.
// Account data is untrusted, so everything read back goes through
// `cleanRecentEntries` and `shownRecentEmoji` before the picker sees it.

import { parseMxc } from "./mxcUri";
import { isEmojiOnly } from "./twemoji";

/** How many entries are kept (in account data), as the spec recommends. The
 *  picker shows a per-device number of them (`normalizeRecentEmojiCount`), so
 *  changing that setting never loses history. */
export const RECENT_EMOJI_LIMIT = 100;

/** Choices for how many recent emoji the picker shows. */
export const RECENT_EMOJI_COUNT_OPTIONS = [10, 20, 30, 40, 50] as const;
export const DEFAULT_RECENT_EMOJI_COUNT = 20;

/** Most quick-react buttons the desktop hover bar can show. */
export const MAX_QUICK_REACTIONS = 5;
export const DEFAULT_QUICK_REACTIONS = 3;

/** Most recent emoji offered in the desktop right-click menu. */
export const CONTEXT_MENU_RECENT_LIMIT = 10;

/** A stored picker count, or the default when missing or not a choice. */
export function normalizeRecentEmojiCount(raw: string | null): number {
    const n = Number(raw);
    return (RECENT_EMOJI_COUNT_OPTIONS as readonly number[]).includes(n)
        ? n
        : DEFAULT_RECENT_EMOJI_COUNT;
}

/** A stored quick-react count (0 turns them off), or the default. */
export function normalizeQuickReactionCount(raw: string | null): number {
    if (raw === null || raw.trim() === "") return DEFAULT_QUICK_REACTIONS;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= MAX_QUICK_REACTIONS
        ? n
        : DEFAULT_QUICK_REACTIONS;
}

// Generous caps for untrusted input. A ZWJ family sequence is about 25 UTF-16
// units; a flag is 4. Shortcodes in real packs are far shorter.
const MAX_UNICODE_LENGTH = 32;
const MAX_SHORTCODE_LENGTH = 128;
const MAX_MXC_LENGTH = 255;

export type RecentEmoji =
    | { kind: "unicode"; emoji: string }
    | {
          kind: "custom";
          shortcode: string;
          /** The custom emoji's mxc:// URL (CustomEmoji.mxcUrl). */
          url: string;
      };

/** One element of `m.recent_emoji`. Fields other clients add are kept. */
export interface RecentEntry {
    /** The emoji, or a custom emoji's mxc:// URL (MSC4356 allows both). */
    emoji: string;
    /** How often it was used. */
    total: number;
    [key: string]: unknown;
}

export interface RecentEmojiContent {
    recent_emoji: RecentEntry[];
}

/** Our extra field with a custom emoji's name, for showing it without its pack. */
export const RECENT_SHORTCODE_KEY = "moe.crafty.shortcode";

const MAX_TOTAL = Number.MAX_SAFE_INTEGER;

/** What makes two entries the same emoji. Clients differ on whether they keep
 *  the emoji presentation selector ("❤" and "❤️"). */
function entryKey(emoji: string): string {
    return emoji.startsWith("mxc://") ? emoji : emoji.replace(/\uFE0F/g, "");
}

function keyOf(item: RecentEmoji): string {
    return entryKey(item.kind === "unicode" ? item.emoji : item.url);
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** The entries of a stored `m.recent_emoji` content. Those breaking the schema
 *  are dropped; an emoji we don't know is not one of them and must stay. */
export function cleanRecentEntries(content: unknown): RecentEntry[] {
    const list = isPlainObject(content) ? content.recent_emoji : null;
    if (!Array.isArray(list)) return [];
    return list.filter(
        (e): e is RecentEntry =>
            isPlainObject(e) &&
            typeof e.emoji === "string" &&
            e.emoji !== "" &&
            typeof e.total === "number" &&
            e.total >= 0 &&
            e.total <= MAX_TOTAL,
    );
}

/** `entries` after `uses`, the latest last: each moves to the front and counts
 *  one up. The oldest entries over the limit go. Never mutates `entries`. */
export function withRecentUses(
    entries: readonly RecentEntry[],
    uses: readonly RecentEmoji[],
): RecentEntry[] {
    let out = [...entries];
    for (const item of uses) {
        const key = keyOf(item);
        const same = out.filter((e) => entryKey(e.emoji) === key);
        const total = same.reduce((sum, e) => sum + e.total, 1);
        out = [
            {
                ...same[0],
                emoji: item.kind === "unicode" ? item.emoji : item.url,
                total: Math.min(total, MAX_TOTAL),
                ...(item.kind === "custom"
                    ? { [RECENT_SHORTCODE_KEY]: item.shortcode }
                    : {}),
            },
            ...out.filter((e) => entryKey(e.emoji) !== key),
        ];
    }
    return out.slice(0, RECENT_EMOJI_LIMIT);
}

/** `entries` with the emoji of Zam's old list that they lack put in front, in
 *  the old list's order. */
export function withLegacyRecent(
    entries: readonly RecentEntry[],
    legacy: readonly RecentEmoji[],
): RecentEntry[] {
    const known = new Set(entries.map((e) => entryKey(e.emoji)));
    const missing = legacy.filter((item) => !known.has(keyOf(item)));
    return withRecentUses(entries, missing.reverse());
}

// Control characters, whitespace and the characters that would matter if a
// value ever reached markup. Real emoji and shortcodes contain none of them.
const UNSAFE_CHARS = /[\s<>&"'`\\\u0000-\u001f\u007f]/;

function isUnicodeEmoji(value: string): boolean {
    return (
        value.length <= MAX_UNICODE_LENGTH &&
        isEmojiOnly(value) &&
        // Digits, "#" and "*" are emoji components, but only a keycap is one.
        /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20E3]/u.test(value)
    );
}

function customEmoji(url: unknown, shortcode: unknown): RecentEmoji | null {
    if (
        typeof shortcode !== "string" ||
        shortcode.length === 0 ||
        shortcode.length > MAX_SHORTCODE_LENGTH ||
        UNSAFE_CHARS.test(shortcode)
    )
        return null;
    if (
        typeof url !== "string" ||
        url.length > MAX_MXC_LENGTH ||
        parseMxc(url) === null
    )
        return null;
    return { kind: "custom", shortcode, url };
}

/**
 * The entries Zam can show, rebuilt so nothing else of them gets through.
 * `nameOf` finds the shortcode of a custom emoji another client stored; one
 * without a name is left out.
 */
export function shownRecentEmoji(
    entries: readonly RecentEntry[],
    nameOf: (mxc: string) => string | undefined = () => undefined,
): RecentEmoji[] {
    const out: RecentEmoji[] = [];
    const seen = new Set<string>();
    for (const entry of entries) {
        const { emoji } = entry;
        const item: RecentEmoji | null = emoji.startsWith("mxc://")
            ? customEmoji(emoji, entry[RECENT_SHORTCODE_KEY] ?? nameOf(emoji))
            : isUnicodeEmoji(emoji)
              ? { kind: "unicode", emoji }
              : null;
        if (!item || seen.has(keyOf(item))) continue;
        seen.add(keyOf(item));
        out.push(item);
    }
    return out;
}

/** The emoji of Zam's old list (`{ items }`), without malformed ones. */
export function parseLegacyRecent(content: unknown): RecentEmoji[] {
    const items = isPlainObject(content) ? content.items : null;
    if (!Array.isArray(items)) return [];
    return items.flatMap((raw): RecentEmoji[] => {
        if (!isPlainObject(raw)) return [];
        if (raw.kind === "unicode")
            return typeof raw.emoji === "string" && isUnicodeEmoji(raw.emoji)
                ? [{ kind: "unicode", emoji: raw.emoji }]
                : [];
        const item =
            raw.kind === "custom" ? customEmoji(raw.url, raw.shortcode) : null;
        return item ? [item] : [];
    });
}

/** Prefix of a right-click menu key that picks the quick reaction at an index. */
export const QUICK_REACT_KEY_PREFIX = "quick-react:";

/**
 * Rows for the desktop right-click menu's recent-reaction submenu. A native
 * menu shows text only, so a custom emoji is labelled by its `:shortcode:`.
 * The key carries the index into `items`, since an mxc url can outgrow the
 * menu's key limit.
 */
export function quickReactionMenuRows(
    items: readonly RecentEmoji[],
    limit = CONTEXT_MENU_RECENT_LIMIT,
): { key: string; label: string }[] {
    return items.slice(0, limit).map((item, i) => ({
        key: QUICK_REACT_KEY_PREFIX + i,
        label: item.kind === "unicode" ? item.emoji : `:${item.shortcode}:`,
    }));
}

/** The entry a `quickReactionMenuRows` key points at, or null. */
export function quickReactionFromKey(
    items: readonly RecentEmoji[],
    key: string,
): RecentEmoji | null {
    if (!key.startsWith(QUICK_REACT_KEY_PREFIX)) return null;
    const rest = key.slice(QUICK_REACT_KEY_PREFIX.length);
    if (!/^\d+$/.test(rest)) return null;
    return items[Number(rest)] ?? null;
}
