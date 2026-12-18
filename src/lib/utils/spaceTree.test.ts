import { describe, it, expect } from "vitest";
import {
    eligibleTargetSpaces,
    isEmptyJoinedSubspace,
    nestedSpaceIds,
    parentSpaceMap,
    spacePathIds,
    subspaceShowsIn,
    topLevelSpaceOf,
    type SubspaceShowsInContext,
} from "./spaceTree";

function graph(children: Record<string, string[]>) {
    const childIdsOf = (id: string) => children[id] ?? [];
    const parentsOf = (id: string) =>
        Object.keys(children).filter((p) => children[p].includes(id));
    return { childIdsOf, parentsOf };
}

describe("nestedSpaceIds", () => {
    it("marks joined descendants of top-level spaces", () => {
        const g = graph({ a: ["b", "room1"], b: ["c"], c: [], d: [] });
        expect(nestedSpaceIds(["a", "b", "c", "d"], g.childIdsOf)).toEqual(
            new Set(["b", "c"]),
        );
    });

    it("keeps a joined child whose parent is not joined top-level", () => {
        // `x` (unjoined) parents `b`: b has no joined parent, so it is top-level
        const g = graph({ x: ["b"], b: [] });
        expect(nestedSpaceIds(["b"], g.childIdsOf)).toEqual(new Set());
    });

    it("leaves a pure cycle on the rail", () => {
        const g = graph({ a: ["b"], b: ["a"] });
        expect(nestedSpaceIds(["a", "b"], g.childIdsOf)).toEqual(new Set());
    });

    it("handles a cycle below a top-level space", () => {
        const g = graph({ top: ["a"], a: ["b"], b: ["a"] });
        expect(nestedSpaceIds(["top", "a", "b"], g.childIdsOf)).toEqual(
            new Set(["a", "b"]),
        );
    });
});

describe("topLevelSpaceOf", () => {
    it("walks up to the top-level ancestor", () => {
        const g = graph({ a: ["b"], b: ["c"], c: [] });
        const nested = nestedSpaceIds(["a", "b", "c"], g.childIdsOf);
        expect(topLevelSpaceOf("c", g.parentsOf, nested)).toBe("a");
        expect(topLevelSpaceOf("a", g.parentsOf, nested)).toBe("a");
    });
});

describe("parentSpaceMap / spacePathIds", () => {
    const children: Record<string, string[]> = {
        "!top": ["!sub", "!a"],
        "!sub": ["!b", "!sub"],
        "!other": ["!b"],
    };
    const map = parentSpaceMap(
        ["!top", "!sub", "!other"],
        (id) => children[id] ?? [],
    );

    it("maps each child to every joined parent, ignoring self-children", () => {
        expect(map.get("!b")).toEqual(["!sub", "!other"]);
        expect(map.get("!sub")).toEqual(["!top"]);
        expect(map.has("!top")).toBe(false);
    });

    it("walks the first parent up to the top, outermost first", () => {
        expect(spacePathIds("!b", (id) => map.get(id))).toEqual([
            "!top",
            "!sub",
        ]);
        expect(spacePathIds("!a", (id) => map.get(id))).toEqual(["!top"]);
        expect(spacePathIds("!lone", (id) => map.get(id))).toEqual([]);
    });

    it("stops at a cycle and at maxDepth", () => {
        const cyc = new Map([
            ["!r", ["!x"]],
            ["!x", ["!y"]],
            ["!y", ["!x"]],
        ]);
        expect(spacePathIds("!r", (id) => cyc.get(id))).toEqual(["!y", "!x"]);
        expect(spacePathIds("!r", (id) => cyc.get(id), 1)).toEqual(["!x"]);
    });
});

describe("eligibleTargetSpaces", () => {
    it("excludes spaces that already contain a room", () => {
        const g = graph({ "!s1": ["!room"], "!s2": [], "!s3": ["!other"] });
        expect(
            eligibleTargetSpaces(
                "!room",
                false,
                ["!s1", "!s2", "!s3"],
                g.childIdsOf,
            ),
        ).toEqual(["!s2", "!s3"]);
    });

    it("excludes self, direct parents already containing it, and all descendants for a space", () => {
        const g = graph({
            "!top": ["!sub"],
            "!sub": ["!leaf"],
            "!leaf": ["!room"],
            "!unrelated": [],
        });
        expect(
            eligibleTargetSpaces(
                "!sub",
                true,
                ["!top", "!sub", "!leaf", "!unrelated"],
                g.childIdsOf,
            ),
        ).toEqual(["!unrelated"]);
    });

    it("handles cycles among descendants without hanging", () => {
        const g = graph({
            "!a": ["!b"],
            "!b": ["!a", "!c"],
            "!c": [],
            "!other": [],
        });
        expect(
            eligibleTargetSpaces(
                "!a",
                true,
                ["!a", "!b", "!c", "!other"],
                g.childIdsOf,
            ),
        ).toEqual(["!other"]);
    });
});

describe("subspaceShowsIn", () => {
    interface NodeSpec {
        joined?: boolean;
        hasHierarchy?: boolean;
        localChildCount?: number;
        joinedRoomCount?: number;
        unjoinedRoomCount?: number;
        nested?: string[];
    }

    function makeCtx(nodes: Record<string, NodeSpec>): SubspaceShowsInContext {
        return {
            isJoined: (id) => nodes[id]?.joined ?? false,
            hasHierarchy: (id) => nodes[id]?.hasHierarchy ?? false,
            localChildCount: (id) => nodes[id]?.localChildCount ?? 0,
            joinedRoomCount: (id) => nodes[id]?.joinedRoomCount ?? 0,
            unjoinedRoomCount: (id) => nodes[id]?.unjoinedRoomCount ?? 0,
            nestedSpaceIds: (id, ancestors) =>
                (nodes[id]?.nested ?? []).filter(
                    (c) => c !== id && !ancestors.includes(c),
                ),
        };
    }

    it("shows a brand-new empty joined sub-space with no hierarchy in joined and not browse", () => {
        expect(isEmptyJoinedSubspace(true, false, 0)).toBe(true);
        const ctx = makeCtx({
            "!sub": { joined: true, hasHierarchy: false, localChildCount: 0 },
        });
        expect(subspaceShowsIn("!sub", "joined", [], ctx)).toBe(true);
        expect(subspaceShowsIn("!sub", "browse", [], ctx)).toBe(false);
    });

    it("shows a joined sub-space with unjoined m.space.child events and no hierarchy in browse and not joined", () => {
        const ctx = makeCtx({
            "!sub": { joined: true, hasHierarchy: false, localChildCount: 2 },
        });
        expect(subspaceShowsIn("!sub", "browse", [], ctx)).toBe(true);
        expect(subspaceShowsIn("!sub", "joined", [], ctx)).toBe(false);
    });

    it("shows a parent in joined when a nested empty joined sub-space exists at depth 2", () => {
        const ctx = makeCtx({
            "!parent": {
                joined: true,
                hasHierarchy: true,
                localChildCount: 1,
                nested: ["!child"],
            },
            "!child": {
                joined: true,
                hasHierarchy: false,
                localChildCount: 0,
            },
        });
        expect(subspaceShowsIn("!parent", "joined", [], ctx)).toBe(true);
        expect(subspaceShowsIn("!parent", "browse", [], ctx)).toBe(false);
    });

    it("shows an unjoined sub-space without hierarchy in browse and not joined", () => {
        const ctx = makeCtx({
            "!sub": { joined: false, hasHierarchy: false, localChildCount: 0 },
        });
        expect(subspaceShowsIn("!sub", "browse", [], ctx)).toBe(true);
        expect(subspaceShowsIn("!sub", "joined", [], ctx)).toBe(false);
    });
});
