import { describe, it, expect } from "vitest";
import {
    TAG_FAVOURITE,
    TAG_LOWPRIORITY,
    roomTagKind,
    groupRoomsByTag,
    sortRoomsByTag,
    byRecency,
    dmComparator,
    isDmSortOrder,
    isRoomSortOrder,
    roomComparator,
    defaultRoomSortOrder,
    scopeHasManualOrder,
    ROOM_SORT_ORDERS,
    type DmSortFacts,
    type RoomSortFacts,
    tagUpdatesForToggle,
    tagOrderRollback,
    type RoomTagMap,
} from "./roomOrdering";

interface FakeRoom {
    id: string;
    tags: RoomTagMap;
}

const room = (id: string, tags: RoomTagMap = {}): FakeRoom => ({ id, tags });
const getTags = (r: FakeRoom) => r.tags;
const ids = (rooms: FakeRoom[]) => rooms.map((r) => r.id);

describe("roomTagKind — classify a room by its tags", () => {
    it("returns normal for untagged rooms and unknown tags", () => {
        expect(roomTagKind({})).toBe("normal");
        expect(roomTagKind({ "u.work": {} })).toBe("normal");
    });

    it("recognizes m.favourite and m.lowpriority", () => {
        expect(roomTagKind({ [TAG_FAVOURITE]: {} })).toBe("favourite");
        expect(roomTagKind({ [TAG_LOWPRIORITY]: {} })).toBe("lowPriority");
    });

    it("lets favourite win when a room somehow has both tags", () => {
        expect(
            roomTagKind({ [TAG_FAVOURITE]: {}, [TAG_LOWPRIORITY]: {} }),
        ).toBe("favourite");
    });
});

describe("groupRoomsByTag — split rooms into favourites / normal / low priority", () => {
    it("puts everything in normal when nothing is tagged, preserving order", () => {
        const rooms = [room("a"), room("b"), room("c")];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.favourites)).toEqual([]);
        expect(ids(groups.normal)).toEqual(["a", "b", "c"]);
        expect(ids(groups.lowPriority)).toEqual([]);
    });

    it("handles an empty list", () => {
        const groups = groupRoomsByTag([], getTags);
        expect(groups).toEqual({ favourites: [], normal: [], lowPriority: [] });
    });

    // Table: [description, rooms, expected favourites, normal, lowPriority]
    const cases: [string, FakeRoom[], string[], string[], string[]][] = [
        [
            "a mixed list",
            [
                room("a"),
                room("fav", { [TAG_FAVOURITE]: {} }),
                room("b"),
                room("low", { [TAG_LOWPRIORITY]: {} }),
            ],
            ["fav"],
            ["a", "b"],
            ["low"],
        ],
        [
            "only favourites",
            [
                room("f1", { [TAG_FAVOURITE]: {} }),
                room("f2", { [TAG_FAVOURITE]: {} }),
            ],
            ["f1", "f2"],
            [],
            [],
        ],
        [
            "a room with both tags counts as favourite",
            [room("both", { [TAG_FAVOURITE]: {}, [TAG_LOWPRIORITY]: {} })],
            ["both"],
            [],
            [],
        ],
        [
            "unknown tags stay in normal",
            [room("w", { "u.work": {} }), room("f", { [TAG_FAVOURITE]: {} })],
            ["f"],
            ["w"],
            [],
        ],
    ];

    for (const [name, rooms, fav, normal, low] of cases) {
        it(`groups ${name}`, () => {
            const groups = groupRoomsByTag(rooms, getTags);
            expect(ids(groups.favourites)).toEqual(fav);
            expect(ids(groups.normal)).toEqual(normal);
            expect(ids(groups.lowPriority)).toEqual(low);
        });
    }

    it("sorts favourites by their tag order, lowest first", () => {
        const rooms = [
            room("half", { [TAG_FAVOURITE]: { order: 0.5 } }),
            room("first", { [TAG_FAVOURITE]: { order: 0.1 } }),
            room("last", { [TAG_FAVOURITE]: { order: 0.9 } }),
        ];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.favourites)).toEqual(["first", "half", "last"]);
    });

    it("puts favourites without an order after ordered ones, keeping input order", () => {
        const rooms = [
            room("no-order-1", { [TAG_FAVOURITE]: {} }),
            room("ordered", { [TAG_FAVOURITE]: { order: 0.5 } }),
            room("no-order-2", { [TAG_FAVOURITE]: {} }),
        ];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.favourites)).toEqual([
            "ordered",
            "no-order-1",
            "no-order-2",
        ]);
    });

    it("coerces numeric string orders (legacy clients) and sorts a non-numeric order after numeric ones", () => {
        const rooms = [
            room("junk", { [TAG_FAVOURITE]: { order: "not a number" } }),
            room("legacy", { [TAG_FAVOURITE]: { order: "0.2" } }),
            room("num", { [TAG_FAVOURITE]: { order: 0.7 } }),
        ];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.favourites)).toEqual(["legacy", "num", "junk"]);
    });

    it("sorts low priority rooms by their own tag order", () => {
        const rooms = [
            room("l2", { [TAG_LOWPRIORITY]: { order: 0.8 } }),
            room("l1", { [TAG_LOWPRIORITY]: { order: 0.2 } }),
        ];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.lowPriority)).toEqual(["l1", "l2"]);
    });

    // compareOrder-based sort: non-numeric strings now sort lexicographically
    // by code point instead of collapsing to "last" (the old numeric-only
    // comparator treated every non-parseable order as Infinity).
    it("sorts two non-numeric string orders lexicographically by code point", () => {
        const rooms = [
            room("z", { [TAG_FAVOURITE]: { order: "zzz" } }),
            room("a", { [TAG_FAVOURITE]: { order: "aaa" } }),
        ];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.favourites)).toEqual(["a", "z"]);
    });

    it("still sorts a missing order LAST, even after a non-numeric present one", () => {
        const rooms = [
            room("missing", { [TAG_FAVOURITE]: {} }),
            room("present", { [TAG_FAVOURITE]: { order: "mmm" } }),
        ];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.favourites)).toEqual(["present", "missing"]);
    });

    it("sorts numeric string orders numerically, not lexicographically (10 after 2)", () => {
        const rooms = [
            room("ten", { [TAG_FAVOURITE]: { order: "10" } }),
            room("two", { [TAG_FAVOURITE]: { order: "2" } }),
        ];
        const groups = groupRoomsByTag(rooms, getTags);
        expect(ids(groups.favourites)).toEqual(["two", "ten"]);
    });
});

describe("sortRoomsByTag — flat ordering for single-section lists (DMs)", () => {
    it("returns favourites, then normal, then low priority", () => {
        const rooms = [
            room("low", { [TAG_LOWPRIORITY]: {} }),
            room("a"),
            room("fav", { [TAG_FAVOURITE]: {} }),
            room("b"),
        ];
        expect(ids(sortRoomsByTag(rooms, getTags))).toEqual([
            "fav",
            "a",
            "b",
            "low",
        ]);
    });
});

describe("tagUpdatesForToggle — which tags to set/delete on toggle", () => {
    it("favourites an untagged room", () => {
        expect(tagUpdatesForToggle({}, "favourite")).toEqual({
            add: TAG_FAVOURITE,
            remove: [],
        });
    });

    it("unfavourites a favourite room", () => {
        expect(
            tagUpdatesForToggle({ [TAG_FAVOURITE]: {} }, "favourite"),
        ).toEqual({ add: null, remove: [TAG_FAVOURITE] });
    });

    it("favouriting a low-priority room clears low priority (mutually exclusive)", () => {
        expect(
            tagUpdatesForToggle({ [TAG_LOWPRIORITY]: {} }, "favourite"),
        ).toEqual({ add: TAG_FAVOURITE, remove: [TAG_LOWPRIORITY] });
    });

    it("marks an untagged room low priority", () => {
        expect(tagUpdatesForToggle({}, "lowPriority")).toEqual({
            add: TAG_LOWPRIORITY,
            remove: [],
        });
    });

    it("clears low priority from a low-priority room", () => {
        expect(
            tagUpdatesForToggle({ [TAG_LOWPRIORITY]: {} }, "lowPriority"),
        ).toEqual({ add: null, remove: [TAG_LOWPRIORITY] });
    });

    it("marking a favourite room low priority clears favourite (mutually exclusive)", () => {
        expect(
            tagUpdatesForToggle({ [TAG_FAVOURITE]: {} }, "lowPriority"),
        ).toEqual({ add: TAG_LOWPRIORITY, remove: [TAG_FAVOURITE] });
    });

    it("toggling off a tag on a both-tagged room removes only that tag", () => {
        const both = { [TAG_FAVOURITE]: {}, [TAG_LOWPRIORITY]: {} };
        expect(tagUpdatesForToggle(both, "favourite")).toEqual({
            add: null,
            remove: [TAG_FAVOURITE],
        });
    });

    it("ignores unknown tags when toggling", () => {
        expect(tagUpdatesForToggle({ "u.work": {} }, "favourite")).toEqual({
            add: TAG_FAVOURITE,
            remove: [],
        });
    });
});

describe("tagOrderRollback", () => {
    it("returns nothing when no writes were applied", () => {
        expect(tagOrderRollback(["a", "b"], [0.1, 0.2], 0)).toEqual([]);
    });

    it("restores only the applied rooms, in reverse order", () => {
        expect(
            tagOrderRollback(["a", "b", "c", "d"], [0.1, 0.2, 0.3, 0.4], 2),
        ).toEqual([
            { roomId: "b", order: 0.2 },
            { roomId: "a", order: 0.1 },
        ]);
    });

    it("preserves undefined and string original orders", () => {
        expect(tagOrderRollback(["a", "b"], [undefined, "0.5"], 2)).toEqual([
            { roomId: "b", order: "0.5" },
            { roomId: "a", order: undefined },
        ]);
    });

    it("clamps appliedCount to the list length", () => {
        expect(tagOrderRollback(["a"], [0.1], 5)).toEqual([
            { roomId: "a", order: 0.1 },
        ]);
    });
});

describe("sortRoomsByTag with a normal-room comparator", () => {
    const tagsOf: Record<string, RoomTagMap> = {
        fav: { "m.favourite": { order: 0.5 } },
        low: { "m.lowpriority": { order: 0.5 } },
    };
    const ts: Record<string, number | null> = {
        old: 100,
        new: 300,
        mid: 200,
        none: null,
        fav: 1,
        low: 999,
    };
    const sorted = (ids: string[]) =>
        sortRoomsByTag(
            ids,
            (id) => tagsOf[id] ?? {},
            byRecency((id) => ts[id]),
        );

    it("puts the newest untagged room first, unknown times last", () => {
        expect(sorted(["none", "old", "new", "mid"])).toEqual([
            "new",
            "mid",
            "old",
            "none",
        ]);
    });

    it("keeps favourites first and low priority last whatever their age", () => {
        expect(sorted(["low", "old", "fav", "new"])).toEqual([
            "fav",
            "new",
            "old",
            "low",
        ]);
    });

    it("keeps the input order without a comparator", () => {
        expect(sortRoomsByTag(["b", "a"], () => ({}))).toEqual(["b", "a"]);
    });
});

describe("dmComparator", () => {
    const facts: Record<string, DmSortFacts> = {
        alice: {
            lastMessageTs: 100,
            unread: false,
            presence: "offline",
            name: "alice",
        },
        bob: {
            lastMessageTs: 300,
            unread: false,
            presence: "unavailable",
            name: "Bob",
        },
        carol: {
            lastMessageTs: 200,
            unread: true,
            presence: "online",
            name: "carol",
        },
        dave: {
            lastMessageTs: 50,
            unread: true,
            presence: "busy",
            name: "Dave",
        },
        erin: {
            lastMessageTs: 400,
            unread: false,
            presence: "org.matrix.weird",
            name: "erin",
        },
    };
    const ids = Object.keys(facts);
    const sortBy = (order: Parameters<typeof dmComparator>[0]) =>
        [...ids].sort(dmComparator(order, (id: string) => facts[id]));

    it("recent: newest message first", () => {
        expect(sortBy("recent")).toEqual([
            "erin",
            "bob",
            "carol",
            "alice",
            "dave",
        ]);
    });

    it("unread: unread first, each group newest first", () => {
        expect(sortBy("unread")).toEqual([
            "carol",
            "dave",
            "erin",
            "bob",
            "alice",
        ]);
    });

    it("online: online, busy, away, then offline and unknown by recency", () => {
        expect(sortBy("online")).toEqual([
            "carol",
            "dave",
            "bob",
            "erin",
            "alice",
        ]);
    });

    it("name: case-insensitive A–Z", () => {
        expect(sortBy("name")).toEqual([
            "alice",
            "bob",
            "carol",
            "dave",
            "erin",
        ]);
    });

    it("validates stored values", () => {
        expect(isDmSortOrder("online")).toBe(true);
        expect(isDmSortOrder("bogus")).toBe(false);
        expect(isDmSortOrder(null)).toBe(false);
    });
});

describe("roomComparator", () => {
    interface R {
        id: string;
        f: RoomSortFacts;
    }
    const room = (
        id: string,
        lastMessageTs: number | null,
        extra: Partial<RoomSortFacts> = {},
    ): R => ({
        id,
        f: {
            lastMessageTs,
            unread: false,
            mentions: 0,
            name: id,
            createdTs: null,
            ...extra,
        },
    });
    const sortWith = (
        order: Parameters<typeof roomComparator>[0],
        rooms: R[],
    ) => {
        const cmp = roomComparator<R>(order, (r) => r.f);
        return cmp ? [...rooms].sort(cmp).map((r) => r.id) : null;
    };

    it("is null for manual so the input order is kept", () => {
        expect(roomComparator<R>("manual", (r) => r.f)).toBeNull();
    });

    it("recent sorts newest first, unknown times last", () => {
        const rooms = [room("a", 1), room("b", null), room("c", 3)];
        expect(sortWith("recent", rooms)).toEqual(["c", "a", "b"]);
    });

    it("unread rooms come first, then recency", () => {
        const rooms = [
            room("a", 5),
            room("b", 1, { unread: true }),
            room("c", 9, { unread: true }),
        ];
        expect(sortWith("unread", rooms)).toEqual(["c", "b", "a"]);
    });

    it("mentions first, higher counts first, then recency", () => {
        const rooms = [
            room("a", 9, { mentions: 0, unread: true }),
            room("b", 1, { mentions: 1 }),
            room("c", 2, { mentions: 4 }),
            room("d", 8, { mentions: 1 }),
        ];
        expect(sortWith("mentions", rooms)).toEqual(["c", "d", "b", "a"]);
    });

    it("name is case-insensitive, then recency for equal names", () => {
        const rooms = [room("banana", 1), room("Apple", 1), room("apple", 2)];
        const ordered = sortWith("name", rooms)!;
        expect(ordered.slice(0, 2)).toEqual(["apple", "Apple"]);
        expect(ordered[2]).toBe("banana");
    });

    it("createdOldest is oldest first, unknown times last, ties by recency", () => {
        const rooms = [
            room("new", 1, { createdTs: 30 }),
            room("unknown", 9),
            room("old", 2, { createdTs: 10 }),
            room("tie-recent", 8, { createdTs: 20 }),
            room("tie-older", 3, { createdTs: 20 }),
        ];
        expect(sortWith("createdOldest", rooms)).toEqual([
            "old",
            "tie-recent",
            "tie-older",
            "new",
            "unknown",
        ]);
    });

    it("createdNewest is newest first, unknown times still last", () => {
        const rooms = [
            room("new", 1, { createdTs: 30 }),
            room("unknown", 9),
            room("old", 2, { createdTs: 10 }),
            room("tie-recent", 8, { createdTs: 20 }),
            room("tie-older", 3, { createdTs: 20 }),
        ];
        expect(sortWith("createdNewest", rooms)).toEqual([
            "new",
            "tie-recent",
            "tie-older",
            "old",
            "unknown",
        ]);
    });

    it("validates and lists the sort orders", () => {
        expect(ROOM_SORT_ORDERS).toEqual([
            "manual",
            "recent",
            "unread",
            "mentions",
            "name",
            "createdOldest",
            "createdNewest",
        ]);
        expect(isRoomSortOrder("mentions")).toBe(true);
        expect(isRoomSortOrder("createdOldest")).toBe(true);
        expect(isRoomSortOrder("createdNewest")).toBe(true);
        expect(isRoomSortOrder("created")).toBe(false);
        expect(isRoomSortOrder("online")).toBe(false);
        expect(isRoomSortOrder(undefined)).toBe(false);
    });

    it("defaults: classic and Home are recent, a space in channels is manual", () => {
        expect(defaultRoomSortOrder("classic", "!space:x")).toBe("recent");
        expect(defaultRoomSortOrder("classic", "home")).toBe("recent");
        expect(defaultRoomSortOrder("channels", "home")).toBe("recent");
        expect(defaultRoomSortOrder("channels", "!space:x")).toBe("manual");
    });

    it("Home's DMs scope has no manual order, like Home", () => {
        expect(defaultRoomSortOrder("channels", "dms")).toBe("recent");
        expect(defaultRoomSortOrder("classic", "dms")).toBe("recent");
        expect(scopeHasManualOrder("dms")).toBe(false);
        expect(scopeHasManualOrder("home")).toBe(false);
        expect(scopeHasManualOrder("!space:x")).toBe(true);
    });
});
