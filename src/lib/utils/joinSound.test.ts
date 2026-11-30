import { describe, expect, it } from "vitest";
import {
    JOIN_SOUND_CHOICE_KEY,
    JOIN_SOUND_MEMBERSHIP_KEY,
    chosenJoinSound,
    chosenJoinSoundName,
    copiedSoundName,
    joinSoundApplicationData,
    parseJoinSound,
    planPeerJoinSounds,
    rememberHeardSound,
    withJoinSoundChoice,
    type HeardSound,
} from "./joinSound";
import { withSound, withoutSound } from "./soundboard";

const MXC = "mxc://example.org/abc";
const MXC2 = "mxc://example.org/def";

describe("join sound choice", () => {
    const pack = withSound(
        {},
        { name: "tada", mxcUrl: MXC, emoji: "🎉" },
        "My Sounds",
    );

    it("is unset by default", () => {
        expect(chosenJoinSoundName(pack)).toBeNull();
        expect(chosenJoinSound(pack)).toBeNull();
        expect(chosenJoinSound(undefined)).toBeNull();
    });

    it("resolves the chosen sound", () => {
        const content = withJoinSoundChoice(pack, "tada");
        expect(content[JOIN_SOUND_CHOICE_KEY]).toBe("tada");
        expect(chosenJoinSound(content)).toMatchObject({
            name: "tada",
            mxcUrl: MXC,
            emoji: "🎉",
        });
    });

    it("falls back to none when the sound was removed", () => {
        const content = withoutSound(withJoinSoundChoice(pack, "tada"), "tada");
        expect(chosenJoinSoundName(content)).toBe("tada");
        expect(chosenJoinSound(content)).toBeNull();
    });

    it("survives sound edits and clears", () => {
        const content = withSound(
            withJoinSoundChoice(pack, "tada"),
            { name: "boo", mxcUrl: MXC2 },
            "My Sounds",
        );
        expect(chosenJoinSoundName(content)).toBe("tada");
        const cleared = withJoinSoundChoice(content, null);
        expect(JOIN_SOUND_CHOICE_KEY in cleared).toBe(false);
        expect(Object.keys(cleared.sounds ?? {})).toEqual(["tada", "boo"]);
    });
});

describe("membership application data", () => {
    it("round-trips", () => {
        const data = joinSoundApplicationData({
            name: "tada",
            mxcUrl: MXC,
            emoji: "🎉",
        });
        expect(parseJoinSound(data)).toEqual({
            mxcUrl: MXC,
            shortcode: "tada",
            emoji: "🎉",
        });
    });

    it("is empty without a sound", () => {
        expect(joinSoundApplicationData(null)).toEqual({});
        expect(parseJoinSound({})).toBeNull();
    });

    it("rejects non-mxc and malformed data", () => {
        expect(
            parseJoinSound({
                [JOIN_SOUND_MEMBERSHIP_KEY]: { url: "https://x/y" },
            }),
        ).toBeNull();
        expect(parseJoinSound({ [JOIN_SOUND_MEMBERSHIP_KEY]: "x" })).toBeNull();
        expect(parseJoinSound(null)).toBeNull();
        expect(parseJoinSound([])).toBeNull();
    });

    it("tolerates a missing shortcode and a bad emoji", () => {
        expect(
            parseJoinSound({
                type: "m.call",
                [JOIN_SOUND_MEMBERSHIP_KEY]: { url: MXC, emoji: "a b" },
            }),
        ).toEqual({ mxcUrl: MXC, shortcode: "" });
    });
});

describe("planPeerJoinSounds", () => {
    const sound = { mxcUrl: MXC, shortcode: "tada" };

    it("is silent on the first snapshot", () => {
        expect(
            planPeerJoinSounds(
                null,
                [{ id: "@a:x:D", userId: "@a:x", joinSound: sound }],
                "@me:x",
                true,
            ),
        ).toEqual({ custom: [], fallback: false });
    });

    it("plays a joiner's custom sound", () => {
        expect(
            planPeerJoinSounds(
                [],
                [{ id: "@a:x:D", userId: "@a:x", joinSound: sound }],
                "@me:x",
                true,
            ),
        ).toEqual({
            custom: [{ userId: "@a:x", mxcUrl: MXC }],
            fallback: false,
        });
    });

    it("falls back without a sound or when custom sounds are off", () => {
        const next = [{ id: "@a:x:D", userId: "@a:x", joinSound: sound }];
        expect(planPeerJoinSounds([], next, "@me:x", false)).toEqual({
            custom: [],
            fallback: true,
        });
        expect(
            planPeerJoinSounds(
                [],
                [{ id: "@b:x:D", userId: "@b:x" }],
                "@me:x",
                true,
            ),
        ).toEqual({ custom: [], fallback: true });
    });

    it("ignores members already there and our own devices", () => {
        expect(
            planPeerJoinSounds(
                ["@a:x:D"],
                [
                    { id: "@a:x:D", userId: "@a:x", joinSound: sound },
                    { id: "@me:x:E", userId: "@me:x", joinSound: sound },
                ],
                "@me:x",
                true,
            ),
        ).toEqual({ custom: [], fallback: false });
    });

    it("counts a user on two devices once, preferring a device with a sound", () => {
        expect(
            planPeerJoinSounds(
                [],
                [
                    { id: "@a:x:D1", userId: "@a:x", joinSound: null },
                    { id: "@a:x:D2", userId: "@a:x", joinSound: sound },
                ],
                "@me:x",
                true,
            ),
        ).toEqual({
            custom: [{ userId: "@a:x", mxcUrl: MXC }],
            fallback: false,
        });
    });

    it("caps custom sounds and blips for the rest", () => {
        const next = ["a", "b", "c"].map((n) => ({
            id: `@${n}:x:D`,
            userId: `@${n}:x`,
            joinSound: sound,
        }));
        const plan = planPeerJoinSounds([], next, "@me:x", true, 2);
        expect(plan.custom.map((c) => c.userId)).toEqual(["@a:x", "@b:x"]);
        expect(plan.fallback).toBe(true);
    });
});

describe("heard sounds", () => {
    const heard = (mxcUrl: string, at: number): HeardSound => ({
        mxcUrl,
        name: "x",
        userId: "@a:x",
        at,
    });

    it("keeps the newest first, deduplicated and capped", () => {
        let list: HeardSound[] = [];
        list = rememberHeardSound(list, heard(MXC, 1));
        list = rememberHeardSound(list, heard(MXC2, 2));
        list = rememberHeardSound(list, heard(MXC, 3));
        expect(list.map((s) => s.at)).toEqual([3, 2]);
        expect(rememberHeardSound(list, heard("mxc://e/z", 4), 2)).toHaveLength(
            2,
        );
    });

    it("cleans copied names", () => {
        expect(copiedSoundName("air horn!")).toBe("air_horn");
        expect(copiedSoundName("🎉")).toBe("sound");
    });
});
