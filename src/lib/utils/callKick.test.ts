import { describe, expect, it } from "vitest";
import {
    CALL_KICK_MAX_AGE_MS,
    callKickKey,
    callMembershipRemovedBy,
    canDisconnectFromVoice,
    disconnectFromVoiceLevel,
    isDeviceCallMemberStateKey,
    isLiveCallKick,
    kickCoversDevice,
    parseCallKickContent,
} from "./callKick";
import { normalizePowerLevels } from "./powerLevels";

const CREATOR = "@creator:hs";
const ME = "@me:hs";
const OTHER = "@other:hs";

/** Shorthand: a power-levels result with the given kick level and events map. */
const levels = (kick: number, events: Record<string, number> = {}) => ({
    events,
    kick,
});

describe("disconnectFromVoiceLevel", () => {
    it("uses the room kick level when there is no entry", () => {
        expect(disconnectFromVoiceLevel({}, 50)).toBe(50);
    });

    it("uses an explicit entry, higher or lower than kick", () => {
        expect(disconnectFromVoiceLevel({ "com.zam.call.kick": 75 }, 50)).toBe(
            75,
        );
        expect(disconnectFromVoiceLevel({ "com.zam.call.kick": 0 }, 50)).toBe(
            0,
        );
    });

    it("ignores a non-number entry", () => {
        expect(
            disconnectFromVoiceLevel(
                { "com.zam.call.kick": "x" as unknown as number },
                50,
            ),
        ).toBe(50);
    });

    it("does not read prototype keys as an entry", () => {
        expect(disconnectFromVoiceLevel({}, 50)).toBe(50);
        expect(
            disconnectFromVoiceLevel(
                Object.create({ "com.zam.call.kick": 0 }) as Record<
                    string,
                    number
                >,
                50,
            ),
        ).toBe(50);
    });
});

describe("canDisconnectFromVoice", () => {
    it("with no power levels event, a member cannot disconnect a member", () => {
        const pl = normalizePowerLevels(null, CREATOR);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 0 },
                { userId: OTHER, rank: 0 },
                pl,
            ),
        ).toBe(false);
    });

    it("with no power levels event, the creator can disconnect a member", () => {
        const pl = normalizePowerLevels(null, CREATOR);
        expect(
            canDisconnectFromVoice(
                { userId: CREATOR, rank: Number.POSITIVE_INFINITY },
                { userId: OTHER, rank: 0 },
                pl,
            ),
        ).toBe(true);
    });

    it("with no entry, level 0 is refused and 50 is allowed against 0", () => {
        const pl = normalizePowerLevels({ events: {} }, CREATOR);
        expect(pl.kick).toBe(50);
        // kick level 50 is the fallback: a 0 actor is refused
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 0 },
                { userId: OTHER, rank: 0 },
                pl,
            ),
        ).toBe(false);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 50 },
                { userId: OTHER, rank: 0 },
                pl,
            ),
        ).toBe(true);
    });

    it("an explicit entry higher than kick raises the bar", () => {
        const l = levels(50, { "com.zam.call.kick": 75 });
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 50 },
                { userId: OTHER, rank: 0 },
                l,
            ),
        ).toBe(false);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 75 },
                { userId: OTHER, rank: 0 },
                l,
            ),
        ).toBe(true);
    });

    it("an explicit entry lower than kick lowers the bar", () => {
        const l = levels(50, { "com.zam.call.kick": 10 });
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 10 },
                { userId: OTHER, rank: 0 },
                l,
            ),
        ).toBe(true);
    });

    it("an explicit entry of 0 still needs the actor to outrank the target", () => {
        const l = levels(50, { "com.zam.call.kick": 0 });
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 0 },
                { userId: OTHER, rank: 0 },
                l,
            ),
        ).toBe(false);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 1 },
                { userId: OTHER, rank: 0 },
                l,
            ),
        ).toBe(true);
    });

    it("uses a custom kick level when there is no entry", () => {
        const l = levels(30);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 29 },
                { userId: OTHER, rank: 0 },
                l,
            ),
        ).toBe(false);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 30 },
                { userId: OTHER, rank: 0 },
                l,
            ),
        ).toBe(true);
    });

    it("an immutable creator outranks everyone", () => {
        expect(
            canDisconnectFromVoice(
                { userId: CREATOR, rank: Number.POSITIVE_INFINITY },
                { userId: OTHER, rank: 100 },
                levels(50),
            ),
        ).toBe(true);
    });

    it("always lets you disconnect your own other devices", () => {
        const l = levels(50, { "com.zam.call.kick": 100 });
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 0 },
                { userId: ME, rank: 0 },
                l,
            ),
        ).toBe(true);
    });

    it("refuses a target at the same rank or higher", () => {
        const l = levels(50);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 50 },
                { userId: OTHER, rank: 50 },
                l,
            ),
        ).toBe(false);
        expect(
            canDisconnectFromVoice(
                { userId: ME, rank: 50 },
                { userId: OTHER, rank: 100 },
                l,
            ),
        ).toBe(false);
    });
});

describe("parseCallKickContent", () => {
    it("accepts a user-wide kick", () => {
        expect(parseCallKickContent({ user_id: "@a:x", call_id: "" })).toEqual({
            user_id: "@a:x",
            call_id: "",
        });
    });

    it("keeps a device id and reason when given", () => {
        expect(
            parseCallKickContent({
                user_id: "@a:x",
                device_id: "DEV",
                reason: "loud",
            }),
        ).toEqual({ user_id: "@a:x", device_id: "DEV", reason: "loud" });
    });

    it("rejects a missing or non-user id", () => {
        expect(parseCallKickContent({})).toBeNull();
        expect(parseCallKickContent({ user_id: "a:x" })).toBeNull();
        expect(parseCallKickContent({ user_id: 5 })).toBeNull();
    });

    it("rejects an empty or non-string device id", () => {
        expect(
            parseCallKickContent({ user_id: "@a:x", device_id: "" }),
        ).toBeNull();
        expect(
            parseCallKickContent({ user_id: "@a:x", device_id: 1 }),
        ).toBeNull();
    });
});

describe("isLiveCallKick", () => {
    const now = 1_000_000_000;

    it("accepts a kick sent just now", () => {
        expect(isLiveCallKick(now - 1000, now)).toBe(true);
    });

    it("rejects history older than the live window", () => {
        expect(isLiveCallKick(now - CALL_KICK_MAX_AGE_MS - 1, now)).toBe(false);
    });

    it("tolerates small skew but not a far-future timestamp", () => {
        expect(isLiveCallKick(now + 10_000, now)).toBe(true);
        expect(isLiveCallKick(now + 10 * 60_000, now)).toBe(false);
    });
});

describe("kickCoversDevice", () => {
    it("covers every device when no device id is given", () => {
        expect(kickCoversDevice({ user_id: "@a:x" }, "@a:x", "D1")).toBe(true);
    });

    it("covers only the named device", () => {
        const kick = { user_id: "@a:x", device_id: "D1" };
        expect(kickCoversDevice(kick, "@a:x", "D1")).toBe(true);
        expect(kickCoversDevice(kick, "@a:x", "D2")).toBe(false);
    });

    it("never covers another user", () => {
        expect(kickCoversDevice({ user_id: "@a:x" }, "@b:x", "D1")).toBe(false);
    });
});

describe("callKickKey", () => {
    it("separates rooms, users and devices", () => {
        expect(callKickKey("!r", "@a:x", "D1")).not.toBe(
            callKickKey("!s", "@a:x", "D1"),
        );
        expect(callKickKey("!r", "@a:x", "D1")).not.toBe(
            callKickKey("!r", "@a:x", "D2"),
        );
        expect(callKickKey("!r", "@a:x")).toBe(
            callKickKey("!r", "@a:x", undefined),
        );
    });
});

describe("isDeviceCallMemberStateKey", () => {
    it("matches the underscore-prefixed legacy key", () => {
        expect(
            isDeviceCallMemberStateKey("_@a:hs_DEV_m.call", "@a:hs", "DEV"),
        ).toBe(true);
    });

    it("matches the MSC3757 key without the prefix", () => {
        expect(
            isDeviceCallMemberStateKey("@a:hs_DEV_m.call", "@a:hs", "DEV"),
        ).toBe(true);
    });

    it("does not match another device whose id starts the same", () => {
        expect(
            isDeviceCallMemberStateKey("_@a:hs_DEV2_m.call", "@a:hs", "DEV"),
        ).toBe(false);
    });

    it("does not match another user", () => {
        expect(
            isDeviceCallMemberStateKey("_@ab:hs_DEV_m.call", "@a:hs", "DEV"),
        ).toBe(false);
    });
});

describe("callMembershipRemovedBy", () => {
    const now = 1_000_000_000;
    const removal = {
        stateKey: "_@me:hs_DEV_m.call",
        sender: "@mod:hs",
        content: {},
        ts: now - 1000,
    };

    it("names the moderator who emptied our membership", () => {
        expect(callMembershipRemovedBy(removal, "@me:hs", "DEV", now)).toBe(
            "@mod:hs",
        );
    });

    it("ignores our own leave", () => {
        expect(
            callMembershipRemovedBy(
                { ...removal, sender: "@me:hs" },
                "@me:hs",
                "DEV",
                now,
            ),
        ).toBeNull();
    });

    it("ignores another device's membership", () => {
        expect(
            callMembershipRemovedBy(removal, "@me:hs", "OTHER", now),
        ).toBeNull();
    });

    it("ignores a membership that is still filled", () => {
        expect(
            callMembershipRemovedBy(
                { ...removal, content: { device_id: "DEV" } },
                "@me:hs",
                "DEV",
                now,
            ),
        ).toBeNull();
    });

    it("ignores an old removal a sync replays", () => {
        expect(
            callMembershipRemovedBy(
                { ...removal, ts: now - CALL_KICK_MAX_AGE_MS - 1 },
                "@me:hs",
                "DEV",
                now,
            ),
        ).toBeNull();
    });
});
