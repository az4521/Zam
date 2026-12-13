// Pure rules for hiding every dropped sticker from chosen senders. Only the
// stickers are hidden: the sender's messages stay in the timeline. The
// persisted per-account store lives in stores/hiddenStickerSenders.svelte.ts.

/** Parses the stored JSON array of Matrix user ids. Anything malformed reads
 *  as an empty list, and duplicates or non-user-id entries are dropped. */
export function parseHiddenStickerSenders(raw: string | null): string[] {
    if (!raw) return [];
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return [];
    }
    if (!Array.isArray(parsed)) return [];
    const out: string[] = [];
    for (const value of parsed) {
        if (
            typeof value === "string" &&
            value.startsWith("@") &&
            !out.includes(value)
        ) {
            out.push(value);
        }
    }
    return out;
}

export function serializeHiddenStickerSenders(ids: readonly string[]): string {
    return JSON.stringify([...new Set(ids)]);
}

/** Returns a new list with `userId` added (unchanged if already present). */
export function addHiddenStickerSender(
    ids: readonly string[],
    userId: string,
): string[] {
    if (!userId || ids.includes(userId)) return [...ids];
    return [...ids, userId];
}

/** Returns a new list without `userId`. */
export function removeHiddenStickerSender(
    ids: readonly string[],
    userId: string,
): string[] {
    return ids.filter((id) => id !== userId);
}

/** Drops stickers whose sender is in `hidden`, keeping the input order. */
export function filterHiddenStickers<T extends { sender: string }>(
    items: readonly T[],
    hidden: ReadonlySet<string>,
): T[] {
    if (hidden.size === 0) return [...items];
    return items.filter((item) => !hidden.has(item.sender));
}
