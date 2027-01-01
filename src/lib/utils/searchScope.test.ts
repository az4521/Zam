import { describe, it, expect } from "vitest";
import {
    availableScopes,
    resolveActiveScope,
    resolveSpaceSearchRooms,
    resolveSpaceSearchScope,
    type SpaceSearchInput,
} from "./searchScope";

// Graph used below:
//   G (grandparent)  rooms: !gRoom          subs: P
//   P (parent)       rooms: !pRoom          subs: S1, S2
//   S1 (sub)         rooms: !s1Room, !shared subs: S1a
//   S1a (sub-sub)    rooms: !deep
//   S2 (sub)         rooms: !s2Room, !shared
//   Q (other parent) rooms: !qRoom, !room   (the current room !room sits here too)
const rooms: Record<string, string[]> = {
    G: ["!gRoom"],
    P: ["!pRoom"],
    S1: ["!s1Room", "!shared"],
    S1a: ["!deep"],
    S2: ["!s2Room", "!shared"],
    Q: ["!qRoom", "!room"],
};
const subs: Record<string, string[]> = {
    G: ["P"],
    P: ["S1", "S2"],
    S1: ["S1a"],
    Q: [],
};
const parents: Record<string, string[]> = {
    P: ["G"],
    S1: ["P"],
    S2: ["P"],
    S1a: ["S1"],
    Q: [],
};

function input(overrides: Partial<SpaceSearchInput>): SpaceSearchInput {
    return {
        directParentIds: [],
        activeSpaceId: null,
        parentsOf: (id) => parents[id],
        getRoomIdsInSpace: (id) => rooms[id] ?? [],
        getSubspaceIds: (id) => subs[id] ?? [],
        ...overrides,
    };
}

describe("resolveSpaceSearchScope", () => {
    it("returns null when the room is in no space (Home / DM)", () => {
        expect(resolveSpaceSearchScope(input({}))).toBeNull();
    });

    it("covers the direct parent and every nested sub-space, recursively", () => {
        const scope = resolveSpaceSearchScope(
            input({ directParentIds: ["S1"] }),
        );
        expect(scope?.spaceId).toBe("S1");
        expect(new Set(scope?.roomIds)).toEqual(
            new Set(["!s1Room", "!shared", "!deep"]),
        );
    });

    it("excludes rooms of the grandparent and of sibling branches", () => {
        const scope = resolveSpaceSearchScope(
            input({ directParentIds: ["P"] }),
        );
        const ids = new Set(scope?.roomIds);
        expect(ids).toEqual(
            new Set(["!pRoom", "!s1Room", "!shared", "!deep", "!s2Room"]),
        );
        expect(ids.has("!gRoom")).toBe(false);
        expect(ids.has("!qRoom")).toBe(false);
    });

    it("prefers the parent on the path of the active space", () => {
        // The room sits in both Q and P. The user is viewing S1, whose path is
        // G > P > S1, so P wins over the listed-first Q.
        const scope = resolveSpaceSearchScope(
            input({
                directParentIds: ["Q", "P"],
                activeSpaceId: "S1",
            }),
        );
        expect(scope?.spaceId).toBe("P");
    });

    it("prefers the active space itself when it is a direct parent", () => {
        const scope = resolveSpaceSearchScope(
            input({
                directParentIds: ["Q", "S2"],
                activeSpaceId: "S2",
            }),
        );
        expect(scope?.spaceId).toBe("S2");
    });

    it("falls back to the first direct parent when none is on the active path", () => {
        const scope = resolveSpaceSearchScope(
            input({
                directParentIds: ["Q", "S2"],
                activeSpaceId: "G",
            }),
        );
        // G's path is just G (no parents of G are on the list), so neither
        // candidate is on it and the first one is used.
        expect(scope?.spaceId).toBe("Q");
    });
});

describe("resolveSpaceSearchRooms", () => {
    const lookups = {
        getRoomIdsInSpace: (id: string) => rooms[id] ?? [],
        getSubspaceIds: (id: string) => subs[id] ?? [],
    };

    it("covers the space and every nested sub-space, recursively", () => {
        const scope = resolveSpaceSearchRooms(
            "P",
            lookups.getRoomIdsInSpace,
            lookups.getSubspaceIds,
        );
        expect(scope.spaceId).toBe("P");
        expect(new Set(scope.roomIds)).toEqual(
            new Set(["!pRoom", "!s1Room", "!shared", "!deep", "!s2Room"]),
        );
    });

    it("excludes the parent space's own rooms", () => {
        const scope = resolveSpaceSearchRooms(
            "S1",
            lookups.getRoomIdsInSpace,
            lookups.getSubspaceIds,
        );
        expect(new Set(scope.roomIds)).toEqual(
            new Set(["!s1Room", "!shared", "!deep"]),
        );
    });

    it("returns no rooms for an empty space", () => {
        const scope = resolveSpaceSearchRooms(
            "Empty",
            lookups.getRoomIdsInSpace,
            lookups.getSubspaceIds,
        );
        expect(scope.roomIds).toEqual([]);
    });

    it("terminates on a space cycle", () => {
        const cyc: Record<string, string[]> = { A: ["B"], B: ["A"] };
        const scope = resolveSpaceSearchRooms(
            "A",
            (id) => (id === "B" ? ["!b"] : ["!a"]),
            (id) => cyc[id] ?? [],
        );
        expect(new Set(scope.roomIds)).toEqual(new Set(["!a", "!b"]));
    });
});

describe("search scopes", () => {
    it("offers only the scopes that apply, always with every room", () => {
        expect(availableScopes(true, true)).toEqual(["room", "space", "all"]);
        expect(availableScopes(true, false)).toEqual(["room", "all"]);
        expect(availableScopes(false, true)).toEqual(["space", "all"]);
        expect(availableScopes(false, false)).toEqual(["all"]);
    });

    it("keeps the chosen scope while it applies, else falls back", () => {
        expect(resolveActiveScope("all", true, true)).toBe("all");
        expect(resolveActiveScope("space", true, true)).toBe("space");
        expect(resolveActiveScope("space", true, false)).toBe("room");
        expect(resolveActiveScope("space", false, false)).toBe("all");
    });
});
