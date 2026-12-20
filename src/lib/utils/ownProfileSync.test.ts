import { describe, expect, it } from "vitest";
import {
    OWN_PROFILE_EVENT_SKEW_MS,
    ownMemberSuggestsProfileChange,
} from "./ownProfileSync";

const me = "@me:hs";
const profile = {
    displayName: "Me",
    avatarMxc: "mxc://hs/new",
    fetchedAt: 1_000_000,
};
const ev = (
    content: Record<string, unknown>,
    over: Partial<{ ts: number; stateKey: string; type: string }> = {},
) => ({
    type: "m.room.member",
    stateKey: me,
    ts: profile.fetchedAt + 10,
    content: { membership: "join", ...content },
    ...over,
});

describe("ownMemberSuggestsProfileChange", () => {
    it("ignores an event that matches the known profile", () => {
        expect(
            ownMemberSuggestsProfileChange(
                ev({ displayname: "Me", avatar_url: "mxc://hs/new" }),
                me,
                profile,
            ),
        ).toBe(false);
    });

    it("flags a newer event with a different avatar or name", () => {
        expect(
            ownMemberSuggestsProfileChange(
                ev({ displayname: "Me", avatar_url: "mxc://hs/other" }),
                me,
                profile,
            ),
        ).toBe(true);
        expect(
            ownMemberSuggestsProfileChange(
                ev({ displayname: "Other", avatar_url: "mxc://hs/new" }),
                me,
                profile,
            ),
        ).toBe(true);
    });

    it("treats an empty avatar as none", () => {
        expect(
            ownMemberSuggestsProfileChange(
                ev({ displayname: "Me", avatar_url: "" }),
                me,
                { ...profile, avatarMxc: null },
            ),
        ).toBe(false);
    });

    it("ignores events from before the last fetch", () => {
        expect(
            ownMemberSuggestsProfileChange(
                ev(
                    { displayname: "Old nick" },
                    { ts: profile.fetchedAt - OWN_PROFILE_EVENT_SKEW_MS - 1 },
                ),
                me,
                profile,
            ),
        ).toBe(false);
    });

    it("ignores other users, non-joins and an unknown profile", () => {
        expect(
            ownMemberSuggestsProfileChange(
                ev({ displayname: "X" }, { stateKey: "@you:hs" }),
                me,
                profile,
            ),
        ).toBe(false);
        expect(
            ownMemberSuggestsProfileChange(
                ev({ membership: "leave" }),
                me,
                profile,
            ),
        ).toBe(false);
        expect(
            ownMemberSuggestsProfileChange(ev({ displayname: "X" }), me, null),
        ).toBe(false);
    });
});
