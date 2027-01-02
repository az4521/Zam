import { describe, expect, it } from "vitest";
import {
    PREFETCH_CONCURRENCY,
    PREFETCH_COOLDOWN_MS,
    PREFETCH_TARGET,
    intentAllowed,
    pickPrefetchRooms,
    prefetchKey,
    prefetchPageSize,
    type RoomPrefetchInput,
} from "./roomPrefetch";

const NOW = 1_000_000_000;

function input(over: Partial<RoomPrefetchInput> = {}): RoomPrefetchInput {
    return {
        visibleRoomIds: [],
        activeRoomId: null,
        unreadAnchors: new Map(),
        preparedAnchors: new Map(),
        loadedCounts: new Map(),
        lastPrefetchAt: new Map(),
        inFlight: new Set(),
        now: NOW,
        metered: false,
        hidden: false,
        ...over,
    };
}

/** The picked room ids, for tests that don't care about the kind. */
function pick(i: RoomPrefetchInput): string[] {
    return pickPrefetchRooms(i).map((p) => p.roomId);
}

describe("pickPrefetchRooms", () => {
    it("picks visible rooms top of the list first", () => {
        expect(pick(input({ visibleRoomIds: ["!a", "!b"] }))).toEqual([
            "!a",
            "!b",
        ]);
    });

    it("caps the picks at the free concurrency slots", () => {
        const picked = pick(
            input({ visibleRoomIds: ["!a", "!b", "!c", "!d"] }),
        );
        expect(picked).toEqual(["!a", "!b"]);
    });

    it("counts rooms already in flight against the concurrency", () => {
        const picked = pick(
            input({
                visibleRoomIds: ["!a", "!b", "!c"],
                inFlight: new Set(["!x"]),
            }),
        );
        expect(picked).toEqual(["!a"]);
    });

    it("returns nothing when both slots are busy", () => {
        expect(
            pick(
                input({
                    visibleRoomIds: ["!a"],
                    inFlight: new Set(["!x", "!y"]),
                }),
            ),
        ).toEqual([]);
    });

    it("has more slots when given a higher concurrency", () => {
        expect(
            pick(
                input({
                    visibleRoomIds: ["!a", "!b"],
                    inFlight: new Set(["!x", "!y"]),
                    concurrency: PREFETCH_CONCURRENCY + 1,
                }),
            ),
        ).toEqual(["!a"]);
    });

    it("skips the active room", () => {
        expect(
            pick(input({ visibleRoomIds: ["!a", "!b"], activeRoomId: "!a" })),
        ).toEqual(["!b"]);
    });

    it("skips rooms already holding the target", () => {
        const picked = pick(
            input({
                visibleRoomIds: ["!a", "!b"],
                loadedCounts: new Map([
                    ["!a", PREFETCH_TARGET],
                    ["!b", PREFETCH_TARGET - 1],
                ]),
            }),
        );
        expect(picked).toEqual(["!b"]);
    });

    it("treats a room with no count as empty", () => {
        expect(pick(input({ visibleRoomIds: ["!new"] }))).toEqual(["!new"]);
    });

    it("skips a room prefetched inside the cooldown", () => {
        const picked = pick(
            input({
                visibleRoomIds: ["!a", "!b"],
                lastPrefetchAt: new Map([
                    ["!a", NOW - PREFETCH_COOLDOWN_MS + 1],
                ]),
            }),
        );
        expect(picked).toEqual(["!b"]);
    });

    it("prefetches again once the cooldown has passed", () => {
        expect(
            pick(
                input({
                    visibleRoomIds: ["!a"],
                    lastPrefetchAt: new Map([
                        ["!a", NOW - PREFETCH_COOLDOWN_MS],
                    ]),
                }),
            ),
        ).toEqual(["!a"]);
    });

    it("skips a room whose fetch is in flight", () => {
        expect(
            pick(
                input({
                    visibleRoomIds: ["!a", "!b"],
                    inFlight: new Set(["!a"]),
                }),
            ),
        ).toEqual(["!b"]);
    });

    it("visits a duplicate room id once", () => {
        expect(pick(input({ visibleRoomIds: ["!a", "!a", "!b"] }))).toEqual([
            "!a",
            "!b",
        ]);
    });

    it("does nothing on a metered connection", () => {
        expect(pick(input({ visibleRoomIds: ["!a"], metered: true }))).toEqual(
            [],
        );
    });

    it("does nothing while the document is hidden", () => {
        expect(pick(input({ visibleRoomIds: ["!a"], hidden: true }))).toEqual(
            [],
        );
    });

    it("returns nothing for an empty visible set", () => {
        expect(pick(input())).toEqual([]);
    });
});

describe("pickPrefetchRooms read positions", () => {
    it("fetches at the read position of an unread room, not its newest messages", () => {
        expect(
            pickPrefetchRooms(
                input({
                    visibleRoomIds: ["!a", "!b"],
                    unreadAnchors: new Map([["!a", "$read"]]),
                }),
            ),
        ).toEqual([
            { roomId: "!a", anchor: "$read" },
            { roomId: "!b", anchor: null },
        ]);
    });

    it("fetches the read position even when the newest messages are loaded", () => {
        expect(
            pickPrefetchRooms(
                input({
                    visibleRoomIds: ["!a"],
                    unreadAnchors: new Map([["!a", "$read"]]),
                    loadedCounts: new Map([["!a", PREFETCH_TARGET + 10]]),
                }),
            ),
        ).toEqual([{ roomId: "!a", anchor: "$read" }]);
    });

    it("skips a room whose window at that position is ready", () => {
        expect(
            pick(
                input({
                    visibleRoomIds: ["!a", "!b"],
                    unreadAnchors: new Map([["!a", "$read"]]),
                    preparedAnchors: new Map([["!a", "$read"]]),
                }),
            ),
        ).toEqual(["!b"]);
    });

    it("fetches again when the read position moved", () => {
        const moved = input({
            visibleRoomIds: ["!a"],
            unreadAnchors: new Map([["!a", "$newer"]]),
            preparedAnchors: new Map([["!a", "$read"]]),
            lastPrefetchAt: new Map([
                [prefetchKey({ roomId: "!a", anchor: "$read" }), NOW],
            ]),
        });
        expect(pickPrefetchRooms(moved)).toEqual([
            { roomId: "!a", anchor: "$newer" },
        ]);
    });

    it("keeps the cooldown for the same read position", () => {
        expect(
            pick(
                input({
                    visibleRoomIds: ["!a"],
                    unreadAnchors: new Map([["!a", "$read"]]),
                    lastPrefetchAt: new Map([
                        [prefetchKey({ roomId: "!a", anchor: "$read" }), NOW],
                    ]),
                }),
            ),
        ).toEqual([]);
    });

    it("never fetches the active room's read position", () => {
        expect(
            pick(
                input({
                    visibleRoomIds: ["!a"],
                    activeRoomId: "!a",
                    unreadAnchors: new Map([["!a", "$read"]]),
                }),
            ),
        ).toEqual([]);
    });
});

describe("intentAllowed", () => {
    const open = {
        metered: false,
        hidden: false,
        held: false,
        limited: false,
        inFlight: 0,
    };

    it("gives a hovered room one slot more than the list has", () => {
        const at = (inFlight: number) =>
            intentAllowed("hover", { ...open, inFlight });
        expect(at(2)).toBe(true);
        expect(at(3)).toBe(false);
    });

    it("drops a hover on a metered connection or while a room opens", () => {
        expect(intentAllowed("hover", { ...open, metered: true })).toBe(false);
        expect(intentAllowed("hover", { ...open, held: true })).toBe(false);
    });

    it("lets a press through both", () => {
        expect(
            intentAllowed("press", { ...open, metered: true, held: true }),
        ).toBe(true);
    });

    it("stops a press when rate limited, hidden or full", () => {
        expect(intentAllowed("press", { ...open, limited: true })).toBe(false);
        expect(intentAllowed("press", { ...open, hidden: true })).toBe(false);
        expect(intentAllowed("press", { ...open, inFlight: 3 })).toBe(false);
    });
});

describe("prefetchPageSize", () => {
    it("asks for the gap up to the target", () => {
        expect(prefetchPageSize(0)).toBe(PREFETCH_TARGET);
        expect(prefetchPageSize(5)).toBe(PREFETCH_TARGET - 5);
    });

    it("never asks for less than one event", () => {
        expect(prefetchPageSize(PREFETCH_TARGET)).toBe(1);
        expect(prefetchPageSize(PREFETCH_TARGET + 30)).toBe(1);
    });

    it("treats a negative count as zero", () => {
        expect(prefetchPageSize(-3)).toBe(PREFETCH_TARGET);
    });
});
