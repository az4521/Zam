import { describe, it, expect } from "vitest";
import {
    roomVersionSupportsRestricted,
    buildRestrictedJoinRuleContent,
    getRestrictedJoinState,
    collectAllowSpaceIds,
    RESTRICTED_JOIN_RULE,
    ROOM_MEMBERSHIP_ALLOW_TYPE,
    type SpaceJoinAccess,
} from "./joinRules";

describe("roomVersionSupportsRestricted", () => {
    it("is true for v8 and every later version", () => {
        for (const v of ["8", "9", "10", "11", "12"]) {
            expect(roomVersionSupportsRestricted(v)).toBe(true);
        }
    });
    it("is false for versions below 8 and empty input", () => {
        expect(roomVersionSupportsRestricted("7")).toBe(false);
        expect(roomVersionSupportsRestricted("1")).toBe(false);
        expect(roomVersionSupportsRestricted("")).toBe(false);
    });
    it("is false for a non-numeric / unstable version string", () => {
        expect(roomVersionSupportsRestricted("org.matrix.msc3083")).toBe(false);
    });
});

describe("buildRestrictedJoinRuleContent", () => {
    it("builds a single allow entry for one parent space", () => {
        expect(buildRestrictedJoinRuleContent(["!a"])).toEqual({
            join_rule: RESTRICTED_JOIN_RULE,
            allow: [{ type: ROOM_MEMBERSHIP_ALLOW_TYPE, room_id: "!a" }],
        });
    });
    it("preserves order across multiple parent spaces", () => {
        expect(buildRestrictedJoinRuleContent(["!a", "!b"]).allow).toEqual([
            { type: ROOM_MEMBERSHIP_ALLOW_TYPE, room_id: "!a" },
            { type: ROOM_MEMBERSHIP_ALLOW_TYPE, room_id: "!b" },
        ]);
    });
    it("de-dupes repeated ids", () => {
        expect(buildRestrictedJoinRuleContent(["!a", "!a"]).allow).toEqual([
            { type: ROOM_MEMBERSHIP_ALLOW_TYPE, room_id: "!a" },
        ]);
    });
    it("drops falsy ids", () => {
        expect(
            buildRestrictedJoinRuleContent(["!a", "", null as any]).allow,
        ).toEqual([{ type: ROOM_MEMBERSHIP_ALLOW_TYPE, room_id: "!a" }]);
    });
    it("returns an empty allow list for empty input", () => {
        expect(buildRestrictedJoinRuleContent([])).toEqual({
            join_rule: RESTRICTED_JOIN_RULE,
            allow: [],
        });
    });
});

describe("getRestrictedJoinState", () => {
    it("is available when editable, supported version, and a parent space exists", () => {
        expect(
            getRestrictedJoinState({
                roomVersion: "10",
                parentSpaceIds: ["!s"],
                canEditState: true,
            }),
        ).toEqual({ available: true, reason: "" });
    });
    it("is unavailable with a reason when there is no parent space", () => {
        const r = getRestrictedJoinState({
            roomVersion: "10",
            parentSpaceIds: [],
            canEditState: true,
        });
        expect(r.available).toBe(false);
        expect(r.reason).toBe("Only available for rooms inside a space");
    });
    it("is unavailable with the version reason when the room version is too old", () => {
        const r = getRestrictedJoinState({
            roomVersion: "7",
            parentSpaceIds: ["!s"],
            canEditState: true,
        });
        expect(r.available).toBe(false);
        expect(r.reason).toBe(
            "This room's version doesn't support space-restricted joining",
        );
    });
    it("is unavailable with an empty reason when the user cannot edit state", () => {
        expect(
            getRestrictedJoinState({
                roomVersion: "10",
                parentSpaceIds: ["!s"],
                canEditState: false,
            }),
        ).toEqual({ available: false, reason: "" });
    });
});

describe("collectAllowSpaceIds", () => {
    function fromMap(map: Record<string, SpaceJoinAccess>) {
        return (id: string): SpaceJoinAccess | null => map[id] ?? null;
    }

    it("returns only the target space for a top-level invite space", () => {
        const getAccess = fromMap({
            "!S": {
                joinRule: "invite",
                allowedSpaceIds: [],
                directParentIds: [],
            },
        });
        expect(collectAllowSpaceIds("!S", getAccess)).toEqual(["!S"]);
    });

    it("walks up from a restricted category into its invite parent space", () => {
        const getAccess = fromMap({
            "!C": {
                joinRule: "restricted",
                allowedSpaceIds: ["!S"],
                directParentIds: ["!S"],
            },
            "!S": {
                joinRule: "invite",
                allowedSpaceIds: [],
                directParentIds: [],
            },
        });
        expect(collectAllowSpaceIds("!C", getAccess)).toEqual(["!C", "!S"]);
    });

    it("walks 2-level nested restricted categories up to the outer space", () => {
        const getAccess = fromMap({
            "!C2": {
                joinRule: "restricted",
                allowedSpaceIds: ["!C1"],
                directParentIds: ["!C1"],
            },
            "!C1": {
                joinRule: "knock_restricted",
                allowedSpaceIds: ["!S"],
                directParentIds: ["!S"],
            },
            "!S": {
                joinRule: "invite",
                allowedSpaceIds: [],
                directParentIds: [],
            },
        });
        expect(collectAllowSpaceIds("!C2", getAccess)).toEqual([
            "!C2",
            "!C1",
            "!S",
        ]);
    });

    it("walks up from a public category via directParentIds", () => {
        const getAccess = fromMap({
            "!P": {
                joinRule: "public",
                allowedSpaceIds: [],
                directParentIds: ["!S"],
            },
            "!S": {
                joinRule: "invite",
                allowedSpaceIds: [],
                directParentIds: [],
            },
        });
        expect(collectAllowSpaceIds("!P", getAccess)).toEqual(["!P", "!S"]);
    });

    it("stops at a private invite-only category without leaking the outer space", () => {
        const getAccess = fromMap({
            "!Mod": {
                joinRule: "invite",
                allowedSpaceIds: ["!S"],
                directParentIds: ["!S"],
            },
            "!S": {
                joinRule: "invite",
                allowedSpaceIds: [],
                directParentIds: [],
            },
        });
        expect(collectAllowSpaceIds("!Mod", getAccess)).toEqual(["!Mod"]);
    });

    it("terminates cleanly and deduplicates cyclic allow graphs", () => {
        const getAccess = fromMap({
            "!A": {
                joinRule: "restricted",
                allowedSpaceIds: ["!B", "!A", ""],
                directParentIds: [],
            },
            "!B": {
                joinRule: "restricted",
                allowedSpaceIds: ["!A", "!C"],
                directParentIds: [],
            },
            "!C": {
                joinRule: "restricted",
                allowedSpaceIds: ["!A"],
                directParentIds: [],
            },
        });
        expect(collectAllowSpaceIds("!A", getAccess)).toEqual([
            "!A",
            "!B",
            "!C",
        ]);
    });

    it("returns [targetSpaceId] when the space is missing", () => {
        expect(collectAllowSpaceIds("!missing", () => null)).toEqual([
            "!missing",
        ]);
    });

    it("caps the returned list at maxSpaces", () => {
        const getAccess = fromMap({
            "!1": {
                joinRule: "restricted",
                allowedSpaceIds: ["!2", "!3"],
                directParentIds: [],
            },
            "!2": {
                joinRule: "restricted",
                allowedSpaceIds: ["!4"],
                directParentIds: [],
            },
            "!3": {
                joinRule: "restricted",
                allowedSpaceIds: ["!5"],
                directParentIds: [],
            },
        });
        expect(collectAllowSpaceIds("!1", getAccess, 3)).toEqual([
            "!1",
            "!2",
            "!3",
        ]);
    });
});
