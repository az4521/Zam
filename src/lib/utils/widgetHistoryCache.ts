/**
 * Cache of server timeline history that a widget timeline read has already
 * fetched and decrypted (widgetHost.ts backfillTimeline). Generic over the
 * event shape, so the merge, overlap and eviction rules are unit-testable
 * without the SDK.
 *
 * Invariant: an entry holds, newest first and without duplicate ids, every
 * event of one server type filter from its head down to `olderToken`. A null
 * `olderToken` means the start of the room is included. A truncated entry
 * lost its oldest events, so its bottom no longer connects to `olderToken`.
 */

export interface HistoryItem {
    id: string;
}

export interface HistoryEntry<T extends HistoryItem> {
    /** Newest first, unique ids. */
    readonly events: T[];
    readonly idSet: ReadonlySet<string>;
    /** /messages `end` token to continue older from; null when the room start is included. */
    readonly olderToken: string | null;
    /** True when the oldest events were dropped to stay under the event cap. */
    readonly truncated: boolean;
    /** Last stored or read; the least recently used entry is evicted first. */
    updatedAt: number;
}

/** A scan to store: its events newest first, and where older history continues. */
export interface HistoryScan<T extends HistoryItem> {
    events: T[];
    olderToken: string | null;
    truncated?: boolean;
}

export const HISTORY_MAX_ENTRIES = 8;
export const HISTORY_MAX_EVENTS = 10_000;

/** The key of one room's history under one set of server type filters. */
export function historyCacheKey(
    userId: string,
    roomId: string,
    types: readonly string[],
): string {
    return `${userId}|${roomId}|${[...types].sort().join(",")}`;
}

/**
 * Concatenates newest-first lists into one newest-first list, keeping the
 * first occurrence of each id.
 */
export function joinNewestFirst<T extends HistoryItem>(
    ...lists: readonly (readonly T[])[]
): T[] {
    const seen = new Set<string>();
    const out: T[] = [];
    for (const list of lists) {
        for (const item of list) {
            if (seen.has(item.id)) continue;
            seen.add(item.id);
            out.push(item);
        }
    }
    return out;
}

/**
 * The part of a newest-first list from the event `id` on (older events, that
 * one included). Null when the list does not hold `id`.
 */
export function sliceFromId<T extends HistoryItem>(
    events: readonly T[],
    id: string,
): T[] | null {
    const i = events.findIndex((e) => e.id === id);
    return i < 0 ? null : events.slice(i);
}

export class WidgetHistoryCache<T extends HistoryItem, O extends object> {
    private readonly slots = new Map<
        string,
        { owner: O; entry: HistoryEntry<T> }
    >();

    constructor(
        private readonly maxEntries = HISTORY_MAX_ENTRIES,
        private readonly maxEvents = HISTORY_MAX_EVENTS,
        private readonly now: () => number = () => Date.now(),
    ) {}

    get size(): number {
        return this.slots.size;
    }

    /**
     * The entry under `key`, when `owner` made it. An entry of another owner
     * (another client) is dropped, never reused. Marks the entry as used.
     */
    get(key: string, owner: O): HistoryEntry<T> | undefined {
        const slot = this.slots.get(key);
        if (!slot) return undefined;
        if (slot.owner !== owner) {
            this.slots.delete(key);
            return undefined;
        }
        slot.entry.updatedAt = this.now();
        return slot.entry;
    }

    /**
     * Replaces the entry under `key` with `scan` (capped to the event limit),
     * then evicts the least recently used entries beyond the entry limit.
     */
    put(key: string, owner: O, scan: HistoryScan<T>): HistoryEntry<T> {
        const entry = this.build(scan);
        // Re-insert so the map's order matches recency for ties.
        this.slots.delete(key);
        this.slots.set(key, { owner, entry });
        while (this.slots.size > this.maxEntries) {
            let oldestKey: string | undefined;
            let oldest = Number.POSITIVE_INFINITY;
            for (const [k, slot] of this.slots) {
                if (slot.entry.updatedAt < oldest) {
                    oldest = slot.entry.updatedAt;
                    oldestKey = k;
                }
            }
            if (oldestKey === undefined) break;
            this.slots.delete(oldestKey);
        }
        return entry;
    }

    /**
     * Like put, but only when `scan` holds more events than the entry under
     * `key` (or there is none). An empty scan never creates or replaces an
     * entry. Returns whether it stored the scan.
     */
    putIfLarger(key: string, owner: O, scan: HistoryScan<T>): boolean {
        const entry = this.build(scan);
        if (entry.events.length === 0) return false;
        const held = this.slots.get(key);
        if (
            held &&
            held.owner === owner &&
            entry.events.length <= held.entry.events.length
        )
            return false;
        this.put(key, owner, scan);
        return true;
    }

    /**
     * Visits every item of every entry `owner` made whose key starts with
     * `keyPrefix`, without changing recency. Used to keep cached events in
     * step with redactions and other in-place updates.
     */
    forEachItem(keyPrefix: string, owner: O, fn: (item: T) => void): void {
        for (const [key, slot] of this.slots) {
            if (slot.owner !== owner || !key.startsWith(keyPrefix)) continue;
            for (const item of slot.entry.events) fn(item);
        }
    }

    /**
     * The held event `id` of the first entry whose key starts with
     * `keyPrefix` and that `owner` made. Undefined when none holds it.
     */
    find(keyPrefix: string, id: string, owner: O): T | undefined {
        for (const [key, slot] of this.slots) {
            if (slot.owner !== owner || !key.startsWith(keyPrefix)) continue;
            if (!slot.entry.idSet.has(id)) continue;
            return slot.entry.events.find((e) => e.id === id);
        }
        return undefined;
    }

    clear(): void {
        this.slots.clear();
    }

    private build(scan: HistoryScan<T>): HistoryEntry<T> {
        const unique = joinNewestFirst(scan.events);
        // Keeping the newest events: the oldest are the ones dropped.
        const dropped = unique.length > this.maxEvents;
        const events = dropped ? unique.slice(0, this.maxEvents) : unique;
        return {
            events,
            idSet: new Set(events.map((e) => e.id)),
            olderToken: scan.olderToken,
            truncated: dropped || scan.truncated === true,
            updatedAt: this.now(),
        };
    }
}
