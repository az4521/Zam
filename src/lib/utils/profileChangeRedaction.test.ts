import { describe, it, expect } from "vitest";
import {
    selectSupersededMemberCandidates,
    shouldRedactReplacedMember,
    type OwnMemberSnapshot,
} from "./profileChangeRedaction";

const ME = "@me:example.org";
const ALICE = "@alice:example.org";

function snap(overrides: Partial<OwnMemberSnapshot> = {}): OwnMemberSnapshot {
    return {
        roomId: "!room1:example.org",
        eventId: "$old1",
        sender: ME,
        membership: "join",
        avatarUrl: "mxc://example.org/old-avatar",
        displayName: "Old Name",
        redacted: false,
        canSendRedaction: true,
        ...overrides,
    };
}

describe("selectSupersededMemberCandidates", () => {
    it("selects joined rooms whose previous avatar differs from the new one", () => {
        const result = selectSupersededMemberCandidates(
            [
                snap({ roomId: "!a:example.org", eventId: "$a" }),
                snap({
                    roomId: "!b:example.org",
                    eventId: "$b",
                    avatarUrl: "mxc://example.org/new-avatar",
                }),
            ],
            ME,
            { kind: "avatar", next: "mxc://example.org/new-avatar" },
        );
        expect(result).toEqual(new Map([["!a:example.org", "$a"]]));
    });

    it("selects rooms when clearing an avatar or display name", () => {
        const avatarCleared = selectSupersededMemberCandidates([snap()], ME, {
            kind: "avatar",
            next: null,
        });
        expect(avatarCleared).toEqual(
            new Map([["!room1:example.org", "$old1"]]),
        );

        const nameCleared = selectSupersededMemberCandidates([snap()], ME, {
            kind: "displayname",
            next: "",
        });
        expect(nameCleared).toEqual(new Map([["!room1:example.org", "$old1"]]));
    });

    it("skips rooms that previously had no avatar or display name", () => {
        const result = selectSupersededMemberCandidates(
            [
                snap({
                    roomId: "!no-avatar:example.org",
                    avatarUrl: null,
                }),
            ],
            ME,
            { kind: "avatar", next: "mxc://example.org/new" },
        );
        expect(result.size).toBe(0);

        const nameResult = selectSupersededMemberCandidates(
            [snap({ displayName: "" })],
            ME,
            { kind: "displayname", next: "New Name" },
        );
        expect(nameResult.size).toBe(0);
    });

    it("selects rooms whose previous display name differs from the new one", () => {
        const result = selectSupersededMemberCandidates(
            [
                snap({
                    roomId: "!a:example.org",
                    eventId: "$a",
                    displayName: "A",
                }),
                snap({
                    roomId: "!b:example.org",
                    eventId: "$b",
                    displayName: "New",
                }),
            ],
            ME,
            { kind: "displayname", next: "New" },
        );
        expect(result).toEqual(new Map([["!a:example.org", "$a"]]));
    });

    it("skips rooms lacking redaction permission, already redacted, non-join, or other sender", () => {
        const result = selectSupersededMemberCandidates(
            [
                snap({
                    roomId: "!no-perm:example.org",
                    canSendRedaction: false,
                }),
                snap({ roomId: "!redacted:example.org", redacted: true }),
                snap({ roomId: "!left:example.org", membership: "leave" }),
                snap({ roomId: "!invited:example.org", membership: "invite" }),
                snap({ roomId: "!other:example.org", sender: ALICE }),
                snap({ roomId: "!no-id:example.org", eventId: "" }),
            ],
            ME,
            { kind: "avatar", next: "mxc://example.org/new" },
        );
        expect(result.size).toBe(0);
    });
});

describe("shouldRedactReplacedMember", () => {
    it("returns the old event id when a new own join member event arrives", () => {
        expect(
            shouldRedactReplacedMember(
                "$old1",
                {
                    type: "m.room.member",
                    stateKey: ME,
                    eventId: "$new1",
                    membership: "join",
                },
                ME,
            ),
        ).toBe("$old1");
    });

    it("never redacts when the incoming event is the pending candidate itself", () => {
        expect(
            shouldRedactReplacedMember(
                "$old1",
                {
                    type: "m.room.member",
                    stateKey: ME,
                    eventId: "$old1",
                    membership: "join",
                },
                ME,
            ),
        ).toBeNull();
    });

    it("ignores non-member events, other users, non-join memberships, and missing ids", () => {
        expect(
            shouldRedactReplacedMember(
                "$old1",
                {
                    type: "m.room.name",
                    stateKey: ME,
                    eventId: "$new1",
                    membership: "join",
                },
                ME,
            ),
        ).toBeNull();
        expect(
            shouldRedactReplacedMember(
                "$old1",
                {
                    type: "m.room.member",
                    stateKey: ALICE,
                    eventId: "$new1",
                    membership: "join",
                },
                ME,
            ),
        ).toBeNull();
        expect(
            shouldRedactReplacedMember(
                "$old1",
                {
                    type: "m.room.member",
                    stateKey: ME,
                    eventId: "$new1",
                    membership: "leave",
                },
                ME,
            ),
        ).toBeNull();
        expect(
            shouldRedactReplacedMember(
                "$old1",
                {
                    type: "m.room.member",
                    stateKey: ME,
                    eventId: null,
                    membership: "join",
                },
                ME,
            ),
        ).toBeNull();
        expect(
            shouldRedactReplacedMember(
                undefined,
                {
                    type: "m.room.member",
                    stateKey: ME,
                    eventId: "$new1",
                    membership: "join",
                },
                ME,
            ),
        ).toBeNull();
    });
});
