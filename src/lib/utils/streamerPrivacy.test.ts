import { describe, expect, it } from "vitest";
import { streamerBlursAvatar } from "./streamerPrivacy";

const base = {
    streamerMode: true,
    ownUserIds: new Set(["@me:example.org"]),
    isDmRoom: (id: string) => id === "!dm:example.org",
};

describe("streamerBlursAvatar", () => {
    it("blurs nothing outside streamer mode", () => {
        expect(
            streamerBlursAvatar("@them:example.org", {
                ...base,
                streamerMode: false,
            }),
        ).toBe(false);
        expect(
            streamerBlursAvatar(null, {
                ...base,
                streamerMode: false,
                person: true,
            }),
        ).toBe(false);
    });

    it("blurs other people but not the user's own accounts", () => {
        expect(streamerBlursAvatar("@them:example.org", base)).toBe(true);
        expect(streamerBlursAvatar("@me:example.org", base)).toBe(false);
    });

    it("blurs DM rooms but not other rooms", () => {
        expect(streamerBlursAvatar("!dm:example.org", base)).toBe(true);
        expect(streamerBlursAvatar("!group:example.org", base)).toBe(false);
    });

    it("follows the caller's person flag over the id", () => {
        expect(streamerBlursAvatar(null, { ...base, person: true })).toBe(true);
        expect(
            streamerBlursAvatar("@them:example.org", {
                ...base,
                person: false,
            }),
        ).toBe(false);
    });

    it("leaves id-less avatars alone", () => {
        expect(streamerBlursAvatar(null, base)).toBe(false);
        expect(streamerBlursAvatar("", base)).toBe(false);
    });
});
