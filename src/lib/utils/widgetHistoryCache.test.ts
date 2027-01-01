import { describe, it, expect } from "vitest";
import {
    WidgetHistoryCache,
    historyCacheKey,
    joinNewestFirst,
    sliceFromId,
    type HistoryScan,
} from "./widgetHistoryCache";

interface Item {
    id: string;
}

const owner = { name: "client-a" };
const other = { name: "client-b" };
const KEY = "@me:example.org|!room:example.org|m.room.message";

function items(...ids: string[]): Item[] {
    return ids.map((id) => ({ id }));
}

function scan(
    ids: string[],
    olderToken: string | null,
    extra: Partial<HistoryScan<Item>> = {},
): HistoryScan<Item> {
    return { events: items(...ids), olderToken, ...extra };
}

function clockCache(maxEntries = 20, maxEvents = 20000) {
    let t = 0;
    const cache = new WidgetHistoryCache<Item, object>(
        maxEntries,
        maxEvents,
        () => ++t,
    );
    return cache;
}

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
        const entry = cache.put(KEY, owner, scan(["c", "b", "a"], "tok9"));
        expect(entry.events.map((e) => e.id)).toEqual(["c", "b", "a"]);
        expect([...entry.idSet].sort()).toEqual(["a", "b", "c"]);
        expect(entry.olderToken).toBe("tok9");
        expect(entry.truncated).toBe(false);
        expect(cache.get(KEY, owner)).toBe(entry);
    });

    it("dedupes the events it stores", () => {
        const cache = clockCache();
        const entry = cache.put(KEY, owner, scan(["b", "b", "a"], null));
        expect(entry.events.map((e) => e.id)).toEqual(["b", "a"]);
        expect(entry.olderToken).toBeNull();
    });

    it("drops an entry read by a different owner", () => {
        const cache = clockCache();
        cache.put(KEY, owner, scan(["a"], "t"));
        expect(cache.get(KEY, other)).toBeUndefined();
        expect(cache.get(KEY, owner)).toBeUndefined();
        expect(cache.size).toBe(0);
    });

    it("finds a held event by id under a room prefix, for the owner only", () => {
        const cache = clockCache();
        cache.put(KEY, owner, scan(["c", "b"], "t"));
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
        cache.put(KEY, owner, scan(["b", "a"], "t"));
        cache.put(
            "@me:example.org|!other:x|m.room.message",
            owner,
            scan(["c"], "t"),
        );
        cache.put(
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
        cache.put(KEY, owner, scan(["a"], "t"));
        cache.clear();
        expect(cache.size).toBe(0);
        expect(cache.get(KEY, owner)).toBeUndefined();
    });
});

describe("replacing versus keeping", () => {
    it("replaces an entry with a scan that covers more events", () => {
        const cache = clockCache();
        cache.put(KEY, owner, scan(["c", "b"], "old"));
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
        cache.put(KEY, owner, scan(["c", "b", "a"], "old"));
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
        cache.put(KEY, owner, scan(["c", "b", "a"], "old"));
        expect(cache.putIfLarger(KEY, other, scan(["x"], "new"))).toBe(true);
        expect(cache.get(KEY, other)?.olderToken).toBe("new");
    });
});

describe("LRU eviction", () => {
    it("evicts the least recently used entry beyond the entry limit", () => {
        const cache = clockCache(2);
        cache.put("a", owner, scan(["1"], "t"));
        cache.put("b", owner, scan(["2"], "t"));
        // Reading "a" makes "b" the least recently used.
        expect(cache.get("a", owner)).toBeDefined();
        cache.put("c", owner, scan(["3"], "t"));
        expect(cache.size).toBe(2);
        expect(cache.get("b", owner)).toBeUndefined();
        expect(cache.get("a", owner)).toBeDefined();
        expect(cache.get("c", owner)).toBeDefined();
    });

    it("keeps the entry just stored even when others are older", () => {
        const cache = clockCache(1);
        cache.put("a", owner, scan(["1"], "t"));
        cache.put("b", owner, scan(["2"], "t"));
        expect(cache.get("a", owner)).toBeUndefined();
        expect(cache.get("b", owner)?.events[0].id).toBe("2");
    });
});

describe("truncation", () => {
    it("keeps the newest events when a scan exceeds the event limit", () => {
        const cache = clockCache(20, 3);
        const entry = cache.put(
            KEY,
            owner,
            scan(["e", "d", "c", "b", "a"], "t"),
        );
        expect(entry.events.map((e) => e.id)).toEqual(["e", "d", "c"]);
        expect(entry.idSet.has("a")).toBe(false);
        expect(entry.truncated).toBe(true);
    });

    it("stays marked truncated when the scan says so", () => {
        const cache = clockCache();
        const entry = cache.put(
            KEY,
            owner,
            scan(["b", "a"], "t", { truncated: true }),
        );
        expect(entry.truncated).toBe(true);
    });
});

describe("sliceFromId", () => {
    it("returns the list from the id on, older events included", () => {
        expect(
            sliceFromId(items("c", "b", "a"), "b")?.map((e) => e.id),
        ).toEqual(["b", "a"]);
    });

    it("returns null when the id is not in the list", () => {
        expect(sliceFromId(items("c", "b"), "z")).toBeNull();
    });
});
