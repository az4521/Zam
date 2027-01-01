import { describe, expect, it } from "vitest";
import { spaceRoomIds } from "./spaceRooms";

function lookup(opts: {
    joined: string[];
    state?: Record<string, string[]>;
    listings?: Record<string, string[]>;
}) {
    return {
        isJoinedSpace: (id: string) => opts.joined.includes(id),
        childIdsOf: (id: string) => opts.state?.[id] ?? [],
        // Ids starting with "s" are spaces.
        listingOf: (id: string) =>
            opts.listings?.[id]?.map((roomId) => ({
                roomId,
                isSpace: roomId.startsWith("s"),
            })),
    };
}

describe("spaceRoomIds", () => {
    it("includes rooms of a sub-space we have not joined", () => {
        const ids = spaceRoomIds(
            "s1",
            lookup({
                joined: ["s1"],
                state: { s1: ["a", "s2"] },
                listings: { s1: ["a", "s2"], s2: ["b", "s3"], s3: ["c"] },
            }),
        );
        expect(ids).toEqual(["a", "s2", "b", "s3", "c"]);
    });

    it("does not walk into a joined sub-space", () => {
        const ids = spaceRoomIds(
            "s1",
            lookup({
                joined: ["s1", "s2"],
                state: { s1: ["s2"], s2: ["b"] },
                listings: { s1: ["s2"], s2: ["b"] },
            }),
        );
        expect(ids).toEqual(["s2"]);
    });

    it("trusts a joined space's own state over a stale listing", () => {
        const ids = spaceRoomIds(
            "s1",
            lookup({
                joined: ["s1"],
                state: { s1: ["a"] },
                listings: { s1: ["a", "removed"] },
            }),
        );
        expect(ids).toEqual(["a"]);
    });

    it("answers for an unjoined space from its listing", () => {
        expect(
            spaceRoomIds("s2", lookup({ joined: [], listings: { s2: ["b"] } })),
        ).toEqual(["b"]);
    });

    it("survives a cycle and an unread listing", () => {
        const ids = spaceRoomIds(
            "s1",
            lookup({
                joined: ["s1"],
                state: { s1: ["s2", "s4"] },
                listings: { s1: ["s2", "s4"], s2: ["s1", "s2", "b"] },
            }),
        );
        expect(ids).toEqual(["s2", "s4", "s1", "b"]);
    });
});
