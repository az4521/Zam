import { describe, it, expect } from "vitest";
import {
    PINNED_ROOMS_TYPE,
    parsePinnedRooms,
    isRoomPinned,
    togglePinned,
    railPinnedRoomIds,
    samePinnedRooms,
} from "./pinnedRooms";

describe("parsePinnedRooms", () => {
    it("keeps well-formed room ids in stored order", () => {
        expect(
            parsePinnedRooms({ rooms: ["!b:example.org", "!a:example.org"] }),
        ).toEqual(["!b:example.org", "!a:example.org"]);
    });

    it("drops duplicates, keeping the first occurrence", () => {
        expect(parsePinnedRooms({ rooms: ["!a:x", "!b:x", "!a:x"] })).toEqual([
            "!a:x",
            "!b:x",
        ]);
    });

    it("drops values that are not room ids", () => {
        expect(
            parsePinnedRooms({
                rooms: [
                    "!ok:x",
                    42,
                    null,
                    "#alias:x",
                    "@user:x",
                    "",
                    "!",
                    "!has space:x",
                    { id: "!obj:x" },
                ],
            }),
        ).toEqual(["!ok:x"]);
    });

    it("accepts room ids without a server part", () => {
        expect(parsePinnedRooms({ rooms: ["!opaque"] })).toEqual(["!opaque"]);
    });

    it("drops ids longer than 255 characters", () => {
        const long = "!" + "a".repeat(255);
        expect(parsePinnedRooms({ rooms: [long, "!ok:x"] })).toEqual(["!ok:x"]);
    });

    it("returns an empty list for missing or malformed content", () => {
        expect(parsePinnedRooms(null)).toEqual([]);
        expect(parsePinnedRooms(undefined)).toEqual([]);
        expect(parsePinnedRooms("!a:x")).toEqual([]);
        expect(parsePinnedRooms(["!a:x"])).toEqual([]);
        expect(parsePinnedRooms({})).toEqual([]);
        expect(parsePinnedRooms({ rooms: "!a:x" })).toEqual([]);
    });

    it("uses the moe.crafty.pinned_rooms account data type", () => {
        expect(PINNED_ROOMS_TYPE).toBe("moe.crafty.pinned_rooms");
    });
});

describe("isRoomPinned", () => {
    it("reports membership in the pinned list", () => {
        expect(isRoomPinned(["!a:x"], "!a:x")).toBe(true);
        expect(isRoomPinned(["!a:x"], "!b:x")).toBe(false);
        expect(isRoomPinned([], "!a:x")).toBe(false);
    });
});

describe("togglePinned", () => {
    it("appends a room that is not pinned", () => {
        expect(togglePinned(["!a:x"], "!b:x")).toEqual(["!a:x", "!b:x"]);
    });

    it("removes a room that is already pinned", () => {
        expect(togglePinned(["!a:x", "!b:x", "!c:x"], "!b:x")).toEqual([
            "!a:x",
            "!c:x",
        ]);
    });

    it("does not mutate its input", () => {
        const input = ["!a:x"];
        togglePinned(input, "!b:x");
        togglePinned(input, "!a:x");
        expect(input).toEqual(["!a:x"]);
    });

    it("pins then unpins back to the original list", () => {
        const start = ["!a:x", "!b:x"];
        const once = togglePinned(start, "!c:x");
        expect(togglePinned(once, "!c:x")).toEqual(start);
    });
});

describe("railPinnedRoomIds", () => {
    const joined = (isSpace = false) => ({ joined: true, isSpace });
    const table: Record<string, { joined: boolean; isSpace: boolean }> = {
        "!room:x": joined(),
        "!left:x": { joined: false, isSpace: false },
        "!space:x": joined(true),
        "!dm:x": joined(),
    };
    const lookup = (id: string) => table[id] ?? null;

    it("keeps joined, non-space rooms in pin order", () => {
        expect(railPinnedRoomIds(["!dm:x", "!room:x"], lookup)).toEqual([
            "!dm:x",
            "!room:x",
        ]);
    });

    it("skips rooms we have left, spaces, and unknown ids silently", () => {
        expect(
            railPinnedRoomIds(
                ["!left:x", "!space:x", "!gone:x", "!room:x"],
                lookup,
            ),
        ).toEqual(["!room:x"]);
    });

    it("returns nothing when no pinned room is drawable", () => {
        expect(railPinnedRoomIds(["!left:x", "!gone:x"], lookup)).toEqual([]);
        expect(railPinnedRoomIds([], lookup)).toEqual([]);
    });
});

describe("samePinnedRooms", () => {
    it("compares element-wise and by order", () => {
        expect(samePinnedRooms(["!a:x", "!b:x"], ["!a:x", "!b:x"])).toBe(true);
        expect(samePinnedRooms(["!a:x", "!b:x"], ["!b:x", "!a:x"])).toBe(false);
        expect(samePinnedRooms(["!a:x"], ["!a:x", "!b:x"])).toBe(false);
        expect(samePinnedRooms([], [])).toBe(true);
    });
});
