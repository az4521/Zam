/**
 * Cache of server timeline history that a widget timeline read has already
 * fetched and decrypted (widgetHost.ts backfillTimeline). Generic over the
 * event shape, so the merge, overlap and eviction rules are unit-testable
 * without the SDK.
 *
 * Invariant: an entry holds, newest first and without duplicate ids, every
 * event of one server filter from its head down to `olderToken`, except what
 * eviction dropped. Eviction shortens single buckets (an event type, or a kind
 * of message), and each shortened bucket has a floor: down to the floor it is
 * complete, below it nothing is certain. A null `olderToken` means there is
 * nothing older under this filter: the start of the room, or `boundary`.
 */

export interface HistoryItem {
    id: string;
    /** The `from` token of the /messages request that returned the event. */
    page: string;
}

/** Where a shortened bucket stops being complete. */
export interface HistoryFloor {
    /** A /messages token from which every dropped event of the bucket follows. */
    readonly token: string;
    /** The bucket is complete within the first `depth` events of the entry. */
    readonly depth: number;
}

export interface HistoryEntry<T extends HistoryItem> {
    /** Newest first, unique ids. */
    readonly events: readonly T[];
    readonly idSet: ReadonlySet<string>;
    readonly floors: ReadonlyMap<string, HistoryFloor>;
    /** /messages `end` token to continue older from; null when nothing older follows. */
    olderToken: string | null;
    /** Where another filter has to take over; null when the room starts here. */
    boundary: string | null;
    /** The token the last check for newer events started from, when the entry begins there. */
    headToken: string | null;
    /** When that check was stored, in the order of `mark()`. */
    checkedSeq: number;
    /**
     * Dropped events that could not be decrypted. The client keeps such events
     * anyway, until their key arrives.
     */
    readonly dropped: readonly T[];
    /** Last stored or read; the least recently used entry is evicted first. */
    updatedAt: number;
}

/** A scan to store: its events newest first, and where older history continues. */
export interface HistoryScan<T extends HistoryItem> {
    events: readonly T[];
    olderToken: string | null;
    boundary?: string | null;
    headToken?: string | null;
}

/** What a read that met the cached events adds to them. */
export interface HistoryUpdate<T extends HistoryItem> {
    /** Index of the cached event the read met. */
    at: number;
    /** The `from` token of the page that met it. */
    overlapPage: string;
    /** Every event newer than that one, down from `headToken`. */
    newer: readonly T[];
    /** Every event below the entry's old `olderToken`, down to the new one. */
    older: readonly T[];
    olderToken: string | null;
    boundary: string | null;
    headToken: string;
}

export const HISTORY_MAX_ENTRIES = 8;
export const HISTORY_MAX_EVENTS = 10_000;
/** Over all entries: a decrypted event is a few kB. */
export const HISTORY_MAX_TOTAL_EVENTS = 20_000;

/** Events whose decryption has not been tried, so their real type is unknown. */
export const ENCRYPTED_BUCKET = "m.room.encrypted";
/** Events that will not decrypt as things stand: no key, or redacted. */
export const UNREADABLE_BUCKET = "m.room.encrypted|unreadable";
/** Messages have one bucket per msgtype. */
export const MESSAGE_BUCKET_PREFIX = "m.room.message|";

/** Ordinary chat, which makes room for a widget's own events. */
function isBulkBucket(bucket: string): boolean {
    return (
        bucket === ENCRYPTED_BUCKET ||
        bucket === UNREADABLE_BUCKET ||
        bucket.startsWith(MESSAGE_BUCKET_PREFIX)
    );
}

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

/** Shares `room` between buckets, smallest first, so none gets more than it needs. */
function shareRoom(
    buckets: [string, number][],
    room: number,
    quotas: Map<string, number>,
): void {
    buckets.sort((a, b) => a[1] - b[1]);
    let left = room;
    buckets.forEach(([bucket, count], i) => {
        const quota = Math.min(count, Math.floor(left / (buckets.length - i)));
        quotas.set(bucket, quota);
        left -= quota;
    });
}

/**
 * Shortens a newest-first list to `max` events. Widget events stay before chat
 * messages, which keep at least a fifth of the room. Each bucket keeps its
 * newest events, and a shortened one gets a floor.
 */
export function evictHistory<T extends HistoryItem>(
    events: readonly T[],
    floors: ReadonlyMap<string, HistoryFloor>,
    max: number,
    bucketOf: (item: T) => string,
): { events: readonly T[]; floors: ReadonlyMap<string, HistoryFloor> } {
    if (events.length <= max) return { events, floors };
    const buckets = events.map(bucketOf);
    const counts = new Map<string, number>();
    for (const b of buckets) counts.set(b, (counts.get(b) ?? 0) + 1);
    const bulk: [string, number][] = [];
    const others: [string, number][] = [];
    let bulkCount = 0;
    for (const entry of counts) {
        if (isBulkBucket(entry[0])) {
            bulk.push(entry);
            bulkCount += entry[1];
        } else others.push(entry);
    }
    const bulkRoom = Math.min(
        bulkCount,
        Math.max(max - (events.length - bulkCount), Math.floor(max / 5)),
    );
    const quotas = new Map<string, number>();
    shareRoom(bulk, bulkRoom, quotas);
    shareRoom(others, max - bulkRoom, quotas);

    // Held floors keep their place between the events around them.
    const moved = [...floors].sort((a, b) => a[1].depth - b[1].depth);
    const next = new Map<string, HistoryFloor>();
    const kept: T[] = [];
    const taken = new Map<string, number>();
    const shortened = new Map<string, HistoryFloor>();
    let f = 0;
    for (let i = 0; i <= events.length; i++) {
        for (; f < moved.length && moved[f][1].depth <= i; f++)
            next.set(moved[f][0], {
                token: moved[f][1].token,
                depth: kept.length,
            });
        if (i === events.length) break;
        const bucket = buckets[i];
        const n = taken.get(bucket) ?? 0;
        const quota = quotas.get(bucket)!;
        if (n < quota) {
            kept.push(events[i]);
            taken.set(bucket, n + 1);
        }
        if (quota < counts.get(bucket)! && n + 1 >= quota) {
            // The oldest kept event of the bucket, or the top when none is.
            if (!shortened.has(bucket))
                shortened.set(
                    bucket,
                    quota === 0
                        ? { token: events[0].page, depth: 0 }
                        : { token: events[i].page, depth: kept.length },
                );
        }
    }
    for (const [bucket, floor] of shortened) {
        const held = next.get(bucket);
        if (!held || floor.depth < held.depth) next.set(bucket, floor);
    }
    return { events: kept, floors: next };
}

export class WidgetHistoryCache<T extends HistoryItem, O extends object> {
    private readonly slots = new Map<
        string,
        { owner: O; entry: HistoryEntry<T> }
    >();
    private seq = 0;

    constructor(
        /**
         * What an event counts as. Read again at each eviction, because the
         * type of an event changes when it is decrypted.
         */
        private readonly bucketOf: (item: T) => string,
        private readonly maxEntries = HISTORY_MAX_ENTRIES,
        private readonly maxEvents = HISTORY_MAX_EVENTS,
        private readonly maxTotalEvents = HISTORY_MAX_TOTAL_EVENTS,
        private readonly now: () => number = () => Date.now(),
    ) {}

    get size(): number {
        return this.slots.size;
    }

    /** A point in time: a store after it has a higher `checkedSeq`. */
    mark(): number {
        return ++this.seq;
    }

    /**
     * The entry under `key`, when `owner` made it. An entry of another owner
     * (another client) is dropped, never reused. So is one that dropped an
     * event which has become readable since: its key arrived late, and nothing
     * tells where it belongs. Marks the entry as used.
     */
    get(key: string, owner: O): HistoryEntry<T> | undefined {
        const slot = this.slots.get(key);
        if (!slot) return undefined;
        if (
            slot.owner !== owner ||
            slot.entry.dropped.some((it) => !this.isUnreadable(it))
        ) {
            this.slots.delete(key);
            return undefined;
        }
        slot.entry.updatedAt = this.now();
        return slot.entry;
    }

    /**
     * Stores a scan that met no cached event, when it holds more events than
     * the entry under `key` (or there is none). An empty scan never creates or
     * replaces an entry. Returns whether it stored the scan.
     */
    putIfLarger(key: string, owner: O, scan: HistoryScan<T>): boolean {
        const events = joinNewestFirst(scan.events);
        const entry = this.build(events, new Map(), [], {
            olderToken: scan.olderToken,
            boundary: scan.boundary ?? null,
            headToken: scan.headToken ?? null,
        });
        if (events.length === 0) return false;
        const held = this.slots.get(key);
        if (
            held &&
            held.owner === owner &&
            // Before eviction: else no scan would count as larger than a full
            // entry, and one out of reach would stay for ever.
            events.length <= held.entry.events.length
        )
            return false;
        this.insert(key, owner, entry);
        return true;
    }

    /**
     * Adds what a read found around the entry `base`, which it started from.
     * Does nothing when another read has replaced that entry meanwhile.
     */
    store(
        key: string,
        owner: O,
        base: HistoryEntry<T>,
        update: HistoryUpdate<T>,
    ): void {
        const held = this.slots.get(key);
        if (held && held.entry !== base) return;
        const { at, olderToken, boundary } = update;
        const newer = joinNewestFirst(update.newer);
        // With nothing newer, the cached events above `at` still connect. The
        // entry then starts above `headToken`.
        const from = newer.length > 0 ? at : 0;
        const headToken = from === at ? update.headToken : null;
        if (newer.length === 0 && update.older.length === 0) {
            base.olderToken = olderToken;
            base.boundary = boundary;
            base.headToken = headToken;
            base.checkedSeq = this.mark();
            this.insert(key, owner, base);
            return;
        }
        const floors = new Map<string, HistoryFloor>();
        for (const [bucket, floor] of base.floors)
            floors.set(
                bucket,
                from > 0 && floor.depth <= at
                    ? { token: update.overlapPage, depth: newer.length }
                    : {
                          token: floor.token,
                          depth: floor.depth - from + newer.length,
                      },
            );
        // Below its floor a bucket has a gap, so deeper events are no use.
        const older =
            floors.size > 0
                ? update.older.filter((it) => !floors.has(this.bucketOf(it)))
                : update.older;
        this.insert(
            key,
            owner,
            this.build(
                joinNewestFirst(newer, base.events.slice(from), older),
                floors,
                floors.has(UNREADABLE_BUCKET)
                    ? base.dropped.concat(
                          update.older.filter((it) => this.isUnreadable(it)),
                      )
                    : base.dropped,
                { olderToken, boundary, headToken },
            ),
        );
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

    private build(
        all: readonly T[],
        heldFloors: ReadonlyMap<string, HistoryFloor>,
        dropped: readonly T[],
        rest: Pick<HistoryEntry<T>, "olderToken" | "boundary" | "headToken">,
    ): HistoryEntry<T> {
        const { events, floors } = evictHistory(
            all,
            heldFloors,
            this.maxEvents,
            this.bucketOf,
        );
        const idSet = new Set(events.map((e) => e.id));
        return {
            ...rest,
            events,
            idSet,
            floors,
            dropped:
                events === all
                    ? dropped
                    : dropped.concat(
                          all.filter(
                              (it) =>
                                  !idSet.has(it.id) && this.isUnreadable(it),
                          ),
                      ),
            checkedSeq: this.mark(),
            updatedAt: 0,
        };
    }

    private isUnreadable(item: T): boolean {
        return this.bucketOf(item) === UNREADABLE_BUCKET;
    }

    /** Puts the entry in, and drops the least recently used others over the limits. */
    private insert(key: string, owner: O, entry: HistoryEntry<T>): void {
        entry.updatedAt = this.now();
        // Re-insert so the map's order matches recency for ties.
        this.slots.delete(key);
        this.slots.set(key, { owner, entry });
        let total = 0;
        for (const slot of this.slots.values())
            total += slot.entry.events.length;
        while (
            this.slots.size > 1 &&
            (this.slots.size > this.maxEntries || total > this.maxTotalEvents)
        ) {
            let oldestKey = key;
            let oldest = Number.POSITIVE_INFINITY;
            for (const [k, slot] of this.slots) {
                if (k !== key && slot.entry.updatedAt < oldest) {
                    oldest = slot.entry.updatedAt;
                    oldestKey = k;
                }
            }
            total -= this.slots.get(oldestKey)!.entry.events.length;
            this.slots.delete(oldestKey);
        }
    }
}
