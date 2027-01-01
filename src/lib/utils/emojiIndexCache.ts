// The custom emoji list with lookups by token and by shortcode, kept until the
// next sync. Building it walks the packs of every joined room, which is too much
// for each key typed in the composer and each message with a custom reaction.

import { emojiToken, type TokenEmoji } from "./imageShortcode";

export interface EmojiIndex<E> {
    /** Shared by every reader: never change it. */
    list: readonly E[];
    /** By what stands between the colons. The first emoji with a token wins. */
    byToken: ReadonlyMap<string, E>;
    shortcodes: ReadonlySet<string>;
}

export function createEmojiIndex<E extends TokenEmoji>(
    list: readonly E[],
): EmojiIndex<E> {
    const byToken = new Map<string, E>();
    const shortcodes = new Set<string>();
    for (const emoji of list) {
        const token = emojiToken(emoji);
        if (!byToken.has(token)) byToken.set(token, emoji);
        shortcodes.add(emoji.shortcode);
    }
    return { list, byToken, shortcodes };
}

/**
 * Keeps the index of the last `maxEntries` room and space pairs. `owner` is the
 * client the emoji come from and `version` a counter that moves when its packs
 * may have changed: another one of either empties the cache.
 */
export function createEmojiIndexCache<R extends object, E extends TokenEmoji>(
    build: (room: R | undefined, spaceId: string | null) => E[],
    maxEntries = 8,
): {
    get(
        owner: object,
        room: R | undefined,
        spaceId: string | null,
        version: number,
    ): EmojiIndex<E>;
    clear(): void;
} {
    let entries: {
        room: R | undefined;
        spaceId: string | null;
        index: EmojiIndex<E>;
    }[] = [];
    let currentOwner: object | null = null;
    let currentVersion = 0;
    return {
        get(owner, room, spaceId, version) {
            if (owner !== currentOwner || version !== currentVersion) {
                entries = [];
                currentOwner = owner;
                currentVersion = version;
            }
            const hit = entries.find(
                (e) => e.room === room && e.spaceId === spaceId,
            );
            if (hit) return hit.index;
            const index = createEmojiIndex(build(room, spaceId));
            entries.push({ room, spaceId, index });
            if (entries.length > maxEntries) entries.shift();
            return index;
        },
        clear() {
            entries = [];
            currentOwner = null;
        },
    };
}
