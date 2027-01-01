import { describe, expect, it } from "vitest";
import {
    isMembershipLineVisible,
    membershipLineKind,
    membershipReason,
    type MembershipChangeInput,
} from "./membershipLines";

const ALICE = "@alice:example.org";
const BOB = "@bob:example.org";

function change(
    membership: string | undefined,
    prev: string | undefined,
    sender: string = ALICE,
    stateKey: string = ALICE,
    extra: Record<string, unknown> = {},
): MembershipChangeInput {
    return {
        stateKey,
        sender,
        content: membership === undefined ? {} : { membership, ...extra },
        prevContent: prev === undefined ? undefined : { membership: prev },
    };
}

describe("membershipLineKind", () => {
    it("reports a join from invite, leave, or no prior state", () => {
        expect(membershipLineKind(change("join", "invite"))).toBe("join");
        expect(membershipLineKind(change("join", "leave"))).toBe("join");
        expect(membershipLineKind(change("join", undefined))).toBe("join");
    });

    it("hides a join to join (displayname or avatar change)", () => {
        expect(membershipLineKind(change("join", "join"))).toBeNull();
    });

    it("reports a self leave from a joined room as leave", () => {
        expect(membershipLineKind(change("leave", "join"))).toBe("leave");
    });

    it("reports someone else removing a member as kick", () => {
        expect(membershipLineKind(change("leave", "join", BOB, ALICE))).toBe(
            "kick",
        );
    });

    it("reports a ban from joined, left or invited as ban", () => {
        expect(membershipLineKind(change("ban", "join", BOB, ALICE))).toBe(
            "ban",
        );
        expect(membershipLineKind(change("ban", "leave", BOB, ALICE))).toBe(
            "ban",
        );
        expect(membershipLineKind(change("ban", "invite", BOB, ALICE))).toBe(
            "ban",
        );
    });

    it("hides a ban repeated over a ban", () => {
        expect(membershipLineKind(change("ban", "ban", BOB, ALICE))).toBeNull();
    });

    it("hides unban, which is a leave from a ban", () => {
        expect(
            membershipLineKind(change("leave", "ban", BOB, ALICE)),
        ).toBeNull();
    });

    it("hides invites, declined invites and withdrawn invites", () => {
        expect(
            membershipLineKind(change("invite", undefined, BOB, ALICE)),
        ).toBeNull();
        expect(membershipLineKind(change("leave", "invite"))).toBeNull();
        expect(
            membershipLineKind(change("leave", "invite", BOB, ALICE)),
        ).toBeNull();
    });

    it("hides knocks and a leave with no prior membership", () => {
        expect(membershipLineKind(change("knock", undefined))).toBeNull();
        expect(membershipLineKind(change("leave", undefined))).toBeNull();
    });

    it("hides events without a state key or membership", () => {
        expect(
            membershipLineKind({
                stateKey: undefined,
                sender: ALICE,
                content: { membership: "join" },
                prevContent: undefined,
            }),
        ).toBeNull();
        expect(membershipLineKind(change(undefined, "join"))).toBeNull();
    });
});

describe("isMembershipLineVisible", () => {
    const yes = () => true;
    const lines = (
        showJoins: boolean,
        showLeaves: boolean,
        hideReadOnlyJoins = true,
    ) => ({ showJoins, showLeaves, hideReadOnlyJoins });
    const both = lines(true, true);
    const joinsOnly = lines(true, false);
    const leavesOnly = lines(false, true);
    const neither = lines(false, false);

    it("shows a join only when joins are on", () => {
        expect(isMembershipLineVisible("join", both, yes)).toBe(true);
        expect(isMembershipLineVisible("join", joinsOnly, yes)).toBe(true);
        expect(isMembershipLineVisible("join", leavesOnly, yes)).toBe(false);
        expect(isMembershipLineVisible("join", neither, yes)).toBe(false);
    });

    it("shows leave, kick and ban only when leaves are on", () => {
        for (const kind of ["leave", "kick", "ban"] as const) {
            expect(isMembershipLineVisible(kind, both, yes)).toBe(true);
            expect(isMembershipLineVisible(kind, leavesOnly, yes)).toBe(true);
            expect(isMembershipLineVisible(kind, joinsOnly, yes)).toBe(false);
            expect(isMembershipLineVisible(kind, neither, yes)).toBe(false);
        }
    });
});

describe("joins of people who may not post", () => {
    const settings = {
        showJoins: true,
        showLeaves: true,
        hideReadOnlyJoins: true,
    };
    const no = () => false;

    it("hides the join, and only the join", () => {
        expect(isMembershipLineVisible("join", settings, no)).toBe(false);
        for (const kind of ["leave", "kick", "ban"] as const)
            expect(isMembershipLineVisible(kind, settings, no)).toBe(true);
    });

    it("shows it with the setting off", () => {
        expect(
            isMembershipLineVisible(
                "join",
                { ...settings, hideReadOnlyJoins: false },
                no,
            ),
        ).toBe(true);
    });
});

describe("membershipReason", () => {
    it("returns a trimmed non-empty reason", () => {
        expect(membershipReason({ reason: "  spam  " })).toBe("spam");
    });

    it("drops empty, blank and non-string reasons", () => {
        expect(membershipReason({ reason: "" })).toBeUndefined();
        expect(membershipReason({ reason: "   " })).toBeUndefined();
        expect(membershipReason({ reason: 3 })).toBeUndefined();
        expect(membershipReason({})).toBeUndefined();
        expect(membershipReason(undefined)).toBeUndefined();
    });
});
