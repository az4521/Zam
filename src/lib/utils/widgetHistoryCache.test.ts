import { describe, it, expect, vi } from "vitest";
import {
    ENCRYPTED_BUCKET,
    UNREADABLE_BUCKET,
    WidgetHistoryCache,
    evictHistory,
    historyCacheKey,
    joinNewestFirst,
    type HistoryFloor,
    type HistoryScan,
} from "./widgetHistoryCache";

interface Item {
    id: string;
    page: string;
    bucket: string;
}

const owner = { name: "client-a" };
const other = { name: "client-b" };
const KEY = "@me:example.org|!room:example.org|m.room.message";

function items(...ids: string[]): Item[] {
    return ids.map((id) => ({ id, page: `p-${id}`, bucket: "game" }));
}

function scan(
    ids: string[],
    olderToken: string | null,
    extra: Partial<HistoryScan<Item>> = {},
): HistoryScan<Item> {
    return { events: items(...ids), olderToken, ...extra };
}

function clockCache(maxEntries = 20, maxEvents = 20000, maxTotal = 1e6) {
    let t = 0;
    return new WidgetHistoryCache<Item, object>(
        (it) => it.bucket,
        maxEntries,
        maxEvents,
        maxTotal,
        () => ++t,
    );
}

type Cache = ReturnType<typeof clockCache>;

/** Stores a scan and returns the entry it became. */
function put(
    cache: Cache,
    key: string,
    by: object,
    what: HistoryScan<Item>,
): NonNullable<ReturnType<Cache["get"]>> {
    cache.putIfLarger(key, by, what);
    return cache.get(key, by)!;
}

/**
 * `count` events of one bucket, newest first, ten to a page. Their time places
 * them between the events of other buckets in `mixed`.
 */
function run(bucket: string, count: number, from = 0): Item[] {
    return Array.from({ length: count }, (_, i) => ({
        id: `${bucket}-${from + i}`,
        page: `${bucket}-page-${Math.floor((from + i) / 10)}`,
        bucket,
    }));
}

/** Spreads the lists evenly over one newest-first list. */
function mixed(...lists: Item[][]): Item[] {
    return lists
        .flatMap((list) =>
            list.map((item, i) => ({ item, at: (i + 0.5) / list.length })),
        )
        .sort((a, b) => a.at - b.at)
        .map((e) => e.item);
}

const TEXT = "m.room.message|m.text";
const IMAGE = "m.room.message|m.image";
const byBucket = (it: Item) => it.bucket;
const count = (events: readonly Item[], bucket: string) =>
    events.filter((e) => e.bucket === bucket).length;

describe("historyCacheKey", () => {
    it("sorts the types, so the same filter always has the same key", () => {
        expect(
            historyCacheKey("@u:x", "!r:x", ["m.room.encrypted", "a.b"]),
        ).toBe(historyCacheKey("@u:x", "!r:x", ["a.b", "m.room.encrypted"]));
        expect(historyCacheKey("@u:x", "!r:x", ["a.b"])).toBe("@u:x|!r:x|a.b");
    });

    it("separates users and rooms", () => {
        expect(historyCacheKey("@a:x", "!r:x", ["t"])).not.toBe(
            historyCacheKey("@b:x", "!r:x", ["t"]),
        );
        expect(historyCacheKey("@a:x", "!r:x", ["t"])).not.toBe(
            historyCacheKey("@a:x", "!s:x", ["t"]),
        );
    });
});

describe("joinNewestFirst (overlap merge and dedupe)", () => {
    it("joins newer and older lists, keeping the first copy of each id", () => {
        const out = joinNewestFirst(items("c", "b"), items("b", "a"));
        expect(out.map((e) => e.id)).toEqual(["c", "b", "a"]);
    });

    it("drops duplicates inside one list too", () => {
        expect(joinNewestFirst(items("c", "c", "b")).map((e) => e.id)).toEqual([
            "c",
            "b",
        ]);
    });
});

describe("WidgetHistoryCache entries", () => {
    it("stores a scan with its id set and continuation token", () => {
        const cache = clockCache();
        const entry = put(cache, KEY, owner, scan(["c", "b", "a"], "tok9"));
        expect(entry.events.map((e) => e.id)).toEqual(["c", "b", "a"]);
        expect([...entry.idSet].sort()).toEqual(["a", "b", "c"]);
        expect(entry.olderToken).toBe("tok9");
        expect(entry.floors.size).toBe(0);
        expect(cache.get(KEY, owner)).toBe(entry);
    });

    it("dedupes the events it stores", () => {
        const cache = clockCache();
        const entry = put(cache, KEY, owner, scan(["b", "b", "a"], null));
        expect(entry.events.map((e) => e.id)).toEqual(["b", "a"]);
        expect(entry.olderToken).toBeNull();
    });

    it("drops an entry read by a different owner", () => {
        const cache = clockCache();
        put(cache, KEY, owner, scan(["a"], "t"));
        expect(cache.get(KEY, other)).toBeUndefined();
        expect(cache.get(KEY, owner)).toBeUndefined();
        expect(cache.size).toBe(0);
    });

    it("finds a held event by id under a room prefix, for the owner only", () => {
        const cache = clockCache();
        put(cache, KEY, owner, scan(["c", "b"], "t"));
        const prefix = "@me:example.org|!room:example.org|";
        expect(cache.find(prefix, "b", owner)?.id).toBe("b");
        expect(cache.find(prefix, "zz", owner)).toBeUndefined();
        expect(cache.find(prefix, "b", other)).toBeUndefined();
        expect(
            cache.find("@me:example.org|!other:x|", "b", owner),
        ).toBeUndefined();
    });

    it("visits only the owner's items under a room prefix", () => {
        const cache = clockCache();
        put(cache, KEY, owner, scan(["b", "a"], "t"));
        put(
            cache,
            "@me:example.org|!other:x|m.room.message",
            owner,
            scan(["c"], "t"),
        );
        put(
            cache,
            "@me:example.org|!room:example.org|m.room.topic",
            other,
            scan(["d"], "t"),
        );
        const seen: string[] = [];
        cache.forEachItem("@me:example.org|!room:example.org|", owner, (it) =>
            seen.push(it.id),
        );
        expect(seen).toEqual(["b", "a"]);
    });

    it("clears everything", () => {
        const cache = clockCache();
        put(cache, KEY, owner, scan(["a"], "t"));
        cache.clear();
        expect(cache.size).toBe(0);
        expect(cache.get(KEY, owner)).toBeUndefined();
    });
});

describe("replacing versus keeping", () => {
    it("replaces an entry with a scan that covers more events", () => {
        const cache = clockCache();
        put(cache, KEY, owner, scan(["c", "b"], "old"));
        const stored = cache.putIfLarger(
            KEY,
            owner,
            scan(["e", "d", "c", "b"], "new"),
        );
        expect(stored).toBe(true);
        expect(cache.get(KEY, owner)?.olderToken).toBe("new");
        expect(cache.get(KEY, owner)?.events).toHaveLength(4);
    });

    it("keeps the entry when the scan covers no more events", () => {
        const cache = clockCache();
        put(cache, KEY, owner, scan(["c", "b", "a"], "old"));
        const stored = cache.putIfLarger(KEY, owner, scan(["z", "y"], "new"));
        expect(stored).toBe(false);
        expect(cache.get(KEY, owner)?.olderToken).toBe("old");
        expect(cache.get(KEY, owner)?.events).toHaveLength(3);
    });

    it("keeps no entry for an empty scan", () => {
        const cache = clockCache();
        expect(cache.putIfLarger(KEY, owner, scan([], "t"))).toBe(false);
        expect(cache.size).toBe(0);
    });

    it("replaces an entry of another owner with any scan", () => {
        const cache = clockCache();
        put(cache, KEY, owner, scan(["c", "b", "a"], "old"));
        expect(cache.putIfLarger(KEY, other, scan(["x"], "new"))).toBe(true);
        expect(cache.get(KEY, other)?.olderToken).toBe("new");
    });
});

describe("LRU eviction", () => {
    it("evicts the least recently used entry beyond the entry limit", () => {
        const cache = clockCache(2);
        put(cache, "a", owner, scan(["1"], "t"));
        put(cache, "b", owner, scan(["2"], "t"));
        // Reading "a" makes "b" the least recently used.
        expect(cache.get("a", owner)).toBeDefined();
        put(cache, "c", owner, scan(["3"], "t"));
        expect(cache.size).toBe(2);
        expect(cache.get("b", owner)).toBeUndefined();
        expect(cache.get("a", owner)).toBeDefined();
        expect(cache.get("c", owner)).toBeDefined();
    });

    it("keeps the entry just stored even when others are older", () => {
        const cache = clockCache(1);
        put(cache, "a", owner, scan(["1"], "t"));
        put(cache, "b", owner, scan(["2"], "t"));
        expect(cache.get("a", owner)).toBeUndefined();
        expect(cache.get("b", owner)?.events[0].id).toBe("2");
    });
});

describe("evictHistory", () => {
    const none = new Map<string, HistoryFloor>();

    it("evicts text messages before a widget's own events", () => {
        const all = mixed(run(TEXT, 9000), run("game", 3000));
        const { events, floors } = evictHistory(all, none, 10_000, byBucket);
        expect(count(events, TEXT)).toBe(7000);
        expect(count(events, "game")).toBe(3000);
        expect([...floors.keys()]).toEqual([TEXT]);
    });

    it("keeps a fifth for messages when other events fill the cache", () => {
        const all = mixed(run(TEXT, 5000), run("game", 12_000));
        const { events, floors } = evictHistory(all, none, 10_000, byBucket);
        expect(count(events, TEXT)).toBe(2000);
        expect(count(events, "game")).toBe(8000);
        expect([...floors.keys()].sort()).toEqual(["game", TEXT]);
    });

    it("leaves a small bucket whole and shortens the big one", () => {
        const all = mixed(run(TEXT, 900), run(IMAGE, 20), run("game", 50));
        const { events, floors } = evictHistory(all, none, 500, byBucket);
        expect(count(events, IMAGE)).toBe(20);
        expect(count(events, TEXT)).toBe(430);
        expect([...floors.keys()]).toEqual([TEXT]);
    });

    it("a shortened bucket continues from the page of its oldest kept event", () => {
        const all = mixed(run(TEXT, 900), run("game", 300));
        const { events, floors } = evictHistory(all, none, 1000, byBucket);
        const texts = events.filter((e) => e.bucket === TEXT);
        // The newest ones, in order.
        expect(texts.map((e) => e.id)).toEqual(run(TEXT, 700).map((e) => e.id));
        const oldest = texts[texts.length - 1];
        const floor = floors.get(TEXT)!;
        expect(floor.token).toBe(oldest.page);
        expect(events[floor.depth - 1]).toBe(oldest);
    });

    it("starts a bucket again from the top when none of it fits", () => {
        const all = [
            ...run(TEXT, 1),
            ...Array.from({ length: 30 }, (_, i) => run(`game${i}`, 2)).flat(),
        ];
        const { floors } = evictHistory(all, none, 10, byBucket);
        expect(floors.get("game0")).toEqual({
            token: all[0].page,
            depth: 0,
        });
    });

    it("moves a floor it does not shorten further with the events around it", () => {
        const all = mixed(run(TEXT, 100), run(IMAGE, 900), run("game", 100));
        const held = new Map([[TEXT, { token: "t", depth: 400 }]]);
        const { events, floors } = evictHistory(all, held, 500, byBucket);
        const above = new Set(all.slice(0, 400));
        const floor = floors.get(TEXT)!;
        expect(floor.token).toBe("t");
        expect(events.slice(0, floor.depth).every((e) => above.has(e))).toBe(
            true,
        );
        expect(events.slice(floor.depth).some((e) => above.has(e))).toBe(false);
    });
});

describe("store", () => {
    const rest = { boundary: null, overlapPage: "overlap", headToken: "head" };

    it("joins newer, cached and older events", () => {
        const cache = clockCache();
        const base = put(cache, KEY, owner, scan(["c", "b"], "t1"));
        cache.store(KEY, owner, base, {
            ...rest,
            at: 0,
            newer: items("e", "d"),
            older: items("b", "a"),
            olderToken: "t2",
        });
        const entry = cache.get(KEY, owner)!;
        expect(entry.events.map((e) => e.id)).toEqual([
            "e",
            "d",
            "c",
            "b",
            "a",
        ]);
        expect(entry.olderToken).toBe("t2");
        expect(entry.headToken).toBe("head");
        expect(entry.checkedSeq).toBeGreaterThan(base.checkedSeq);
    });

    it("keeps the cached events above the overlap when nothing is newer", () => {
        const cache = clockCache();
        const base = put(cache, KEY, owner, scan(["c", "b", "a"], "t1"));
        cache.store(KEY, owner, base, {
            ...rest,
            at: 1,
            newer: [],
            older: [],
            olderToken: "t1",
        });
        const entry = cache.get(KEY, owner)!;
        expect(entry.events.map((e) => e.id)).toEqual(["c", "b", "a"]);
        // The entry begins above the token that was checked.
        expect(entry.headToken).toBeNull();
    });

    it("leaves the entry of a read that finished in between", () => {
        const cache = clockCache();
        const base = put(cache, KEY, owner, scan(["b"], "t1"));
        const other = put(cache, KEY, owner, scan(["b", "a"], "t2"));
        cache.store(KEY, owner, base, {
            ...rest,
            at: 0,
            newer: items("c"),
            older: [],
            olderToken: "t1",
        });
        expect(cache.get(KEY, owner)).toBe(other);
    });

    it("drops deeper events of a bucket that has a floor", () => {
        const cache = clockCache(20, 100);
        const base = put(cache, KEY, owner, {
            events: mixed(run(TEXT, 100), run("game", 20)),
            olderToken: "t1",
        });
        expect(base.floors.has(TEXT)).toBe(true);
        cache.store(KEY, owner, base, {
            ...rest,
            at: 0,
            newer: [],
            older: mixed(run(TEXT, 10, 100), run("game", 5, 20)),
            olderToken: "t2",
        });
        const entry = cache.get(KEY, owner)!;
        expect(count(entry.events, "game")).toBe(25);
        expect(entry.idSet.has(`${TEXT}-100`)).toBe(false);
    });

    it("moves a floor down by what came in above it", () => {
        const cache = clockCache(20, 100);
        const base = put(cache, KEY, owner, {
            events: mixed(run(TEXT, 100), run("game", 20)),
            olderToken: "t1",
        });
        const floorItem = base.events[base.floors.get(TEXT)!.depth - 1];
        cache.store(KEY, owner, base, {
            ...rest,
            at: 0,
            newer: run("topic", 3),
            older: [],
            olderToken: "t1",
        });
        const entry = cache.get(KEY, owner)!;
        const floor = entry.floors.get(TEXT)!;
        // Three more text messages had to go for the three new events.
        expect(count(entry.events, TEXT)).toBe(77);
        expect(entry.events[floor.depth - 1].id).toBe(`${TEXT}-76`);
        expect(floorItem.id).toBe(`${TEXT}-79`);
    });

    it("goes on from the overlap when it lies below a floor", () => {
        const cache = clockCache(20, 100);
        const base = put(cache, KEY, owner, {
            events: mixed(run(TEXT, 200), run("game", 60)),
            olderToken: "t1",
        });
        const at = base.events.length - 2;
        expect(base.floors.get(TEXT)!.depth).toBeLessThan(at);
        cache.store(KEY, owner, base, {
            ...rest,
            at,
            newer: run("topic", 2),
            older: [],
            olderToken: "t1",
        });
        const entry = cache.get(KEY, owner)!;
        expect(entry.events).toHaveLength(4);
        expect(entry.floors.get(TEXT)).toEqual({ token: "overlap", depth: 2 });
    });
});

describe("undecryptable events", () => {
    const lost = (n: number, from = 0) => run(UNREADABLE_BUCKET, n, from);

    it("starts again when the key of a dropped one arrives", () => {
        const cache = clockCache(20, 100);
        const events = lost(200);
        put(cache, KEY, owner, { events, olderToken: "t" });
        // One that is held shows up where it belongs.
        events[50].bucket = "game";
        expect(cache.get(KEY, owner)?.events).toHaveLength(100);
        events[150].bucket = "game";
        expect(cache.get(KEY, owner)).toBeUndefined();
    });

    it("remembers those a later read had no room for", () => {
        const cache = clockCache(20, 100);
        const base = put(cache, KEY, owner, {
            events: lost(200),
            olderToken: "t",
        });
        const older = lost(5, 200);
        cache.store(KEY, owner, base, {
            at: 0,
            overlapPage: "p",
            newer: run("game", 2),
            older,
            olderToken: null,
            boundary: null,
            headToken: "h",
        });
        expect(cache.get(KEY, owner)?.dropped).toHaveLength(107);
        older[4].bucket = "game";
        expect(cache.get(KEY, owner)).toBeUndefined();
    });

    it("counts as chat when room is needed", () => {
        const all = mixed(
            run(ENCRYPTED_BUCKET, 100),
            run(UNREADABLE_BUCKET, 100),
            run("game", 60),
        );
        const { events } = evictHistory(all, new Map(), 100, byBucket);
        expect(count(events, "game")).toBe(60);
    });
});

describe("the limit over all rooms", () => {
    it("keeps the total under 20,000 by dropping the least recently used room", () => {
        const cache = new WidgetHistoryCache<Item, object>(byBucket);
        const room = (n: number) => ({
            events: run("game", n),
            olderToken: null,
        });
        let t = 0;
        vi.spyOn(Date, "now").mockImplementation(() => ++t);
        put(cache, "a", owner, room(8000));
        put(cache, "b", owner, room(8000));
        cache.get("a", owner);
        put(cache, "c", owner, room(4001));
        expect(cache.get("b", owner)).toBeUndefined();
        expect(cache.get("a", owner)?.events).toHaveLength(8000);
        expect(cache.get("c", owner)?.events).toHaveLength(4001);
        vi.restoreAllMocks();
    });
});
