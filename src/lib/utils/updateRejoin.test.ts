import { describe, it, expect } from "vitest";
import {
    UPDATE_REJOIN_APK_MAX_AGE_MS,
    UPDATE_REJOIN_MAX_AGE_MS,
    UPDATE_REJOIN_WAIT_MS,
    buildUpdateRejoinRecord,
    nextUpdateRejoinStep,
    parseUpdateRejoinRecord,
    type UpdateRejoinRecord,
    type UpdateRejoinSnapshot,
    type UpdateRejoinStepInput,
} from "./updateRejoin";

const NOW = 1_700_000_000_000;

const snapshot: UpdateRejoinSnapshot = {
    userId: "@me:example.org",
    roomId: "!call:example.org",
    inCall: true,
    micMuted: true,
    deafened: false,
    mutedByDeafen: false,
};

const record: UpdateRejoinRecord = {
    userId: "@me:example.org",
    roomId: "!call:example.org",
    micMuted: true,
    deafened: true,
    mutedByDeafen: false,
    at: NOW,
};

/** Boot happens 5 s after the save: the record is fresh and the room is loaded. */
const ok: UpdateRejoinStepInput = {
    record,
    bootAt: NOW + 5_000,
    now: NOW + 5_000,
    userId: "@me:example.org",
    roomJoined: true,
    othersInCall: true,
    alreadyInCall: false,
};

describe("buildUpdateRejoinRecord", () => {
    it("records the call, account and mute/deafen state", () => {
        expect(buildUpdateRejoinRecord(snapshot, NOW)).toEqual({
            userId: "@me:example.org",
            roomId: "!call:example.org",
            micMuted: true,
            deafened: false,
            mutedByDeafen: false,
            at: NOW,
        });
    });

    it("records nothing outside a call or without an account", () => {
        expect(
            buildUpdateRejoinRecord({ ...snapshot, inCall: false }, NOW),
        ).toBeNull();
        expect(
            buildUpdateRejoinRecord({ ...snapshot, roomId: null }, NOW),
        ).toBeNull();
        expect(
            buildUpdateRejoinRecord({ ...snapshot, userId: null }, NOW),
        ).toBeNull();
    });
});

describe("parseUpdateRejoinRecord", () => {
    it("round-trips a record", () => {
        expect(parseUpdateRejoinRecord(JSON.stringify(record))).toEqual(record);
    });

    it("rejects absent, non-JSON and malformed records", () => {
        expect(parseUpdateRejoinRecord(null)).toBeNull();
        expect(parseUpdateRejoinRecord("")).toBeNull();
        expect(parseUpdateRejoinRecord("{nope")).toBeNull();
        expect(parseUpdateRejoinRecord("null")).toBeNull();
        expect(
            parseUpdateRejoinRecord(JSON.stringify({ ...record, userId: "" })),
        ).toBeNull();
        expect(
            parseUpdateRejoinRecord(JSON.stringify({ ...record, roomId: 3 })),
        ).toBeNull();
        expect(
            parseUpdateRejoinRecord(JSON.stringify({ ...record, at: "x" })),
        ).toBeNull();
        expect(
            parseUpdateRejoinRecord(
                JSON.stringify({ ...record, deafened: "yes" }),
            ),
        ).toBeNull();
    });
});

describe("parseUpdateRejoinRecord maxAgeMs", () => {
    it("keeps a usable per-record age and ignores a bad one", () => {
        expect(
            parseUpdateRejoinRecord(
                JSON.stringify({ ...record, maxAgeMs: 600_000 }),
            )?.maxAgeMs,
        ).toBe(600_000);
        expect(
            parseUpdateRejoinRecord(
                JSON.stringify({ ...record, maxAgeMs: "soon" }),
            )?.maxAgeMs,
        ).toBeUndefined();
        expect(
            parseUpdateRejoinRecord(JSON.stringify({ ...record, maxAgeMs: -1 }))
                ?.maxAgeMs,
        ).toBeUndefined();
    });

    it("writes the age only when given", () => {
        const snap = { ...snapshot };
        expect(buildUpdateRejoinRecord(snap, NOW)).not.toHaveProperty(
            "maxAgeMs",
        );
        expect(
            buildUpdateRejoinRecord(snap, NOW, UPDATE_REJOIN_APK_MAX_AGE_MS)
                ?.maxAgeMs,
        ).toBe(UPDATE_REJOIN_APK_MAX_AGE_MS);
    });
});

describe("nextUpdateRejoinStep", () => {
    it("rejoins a fresh record once the room and its call members are loaded", () => {
        expect(nextUpdateRejoinStep(ok)).toBe("rejoin");
    });

    it("waits while the room or its call members have not loaded yet", () => {
        expect(
            nextUpdateRejoinStep({
                ...ok,
                roomJoined: false,
                othersInCall: false,
            }),
        ).toBe("wait");
        expect(nextUpdateRejoinStep({ ...ok, othersInCall: false })).toBe(
            "wait",
        );
        expect(
            nextUpdateRejoinStep({
                ...ok,
                roomJoined: false,
                now: NOW + 5_000 + UPDATE_REJOIN_WAIT_MS - 1,
            }),
        ).toBe("wait");
    });

    it("gives up after the wait, falling back to the crash offer", () => {
        expect(
            nextUpdateRejoinStep({
                ...ok,
                roomJoined: false,
                now: NOW + 5_000 + UPDATE_REJOIN_WAIT_MS,
            }),
        ).toBe("none");
        expect(
            nextUpdateRejoinStep({
                ...ok,
                othersInCall: false,
                now: NOW + 5_000 + UPDATE_REJOIN_WAIT_MS + 500,
            }),
        ).toBe("none");
    });

    it("measures age to boot, not to the end of the wait", () => {
        // Saved long before boot: stale, so no waiting at all.
        expect(
            nextUpdateRejoinStep({
                ...ok,
                bootAt: NOW + UPDATE_REJOIN_MAX_AGE_MS + 1,
                roomJoined: false,
                now: NOW + UPDATE_REJOIN_MAX_AGE_MS + 1,
            }),
        ).toBe("none");
        // Booted just inside the limit, the room arrives after the limit has
        // passed: still rejoins, because the age was judged at boot.
        expect(
            nextUpdateRejoinStep({
                ...ok,
                bootAt: NOW + UPDATE_REJOIN_MAX_AGE_MS,
                now: NOW + UPDATE_REJOIN_MAX_AGE_MS + 10_000,
            }),
        ).toBe("rejoin");
    });

    it("drops stale, future or foreign records at once", () => {
        expect(nextUpdateRejoinStep({ ...ok, record: null })).toBe("none");
        expect(
            nextUpdateRejoinStep({
                ...ok,
                bootAt: NOW + UPDATE_REJOIN_MAX_AGE_MS + 1,
                roomJoined: false,
            }),
        ).toBe("none");
        expect(
            nextUpdateRejoinStep({ ...ok, bootAt: NOW - 1, roomJoined: false }),
        ).toBe("none");
        expect(
            nextUpdateRejoinStep({
                ...ok,
                userId: "@other:example.org",
                roomJoined: false,
            }),
        ).toBe("none");
        expect(
            nextUpdateRejoinStep({ ...ok, userId: null, roomJoined: false }),
        ).toBe("none");
    });

    it("never rejoins over a call this session is already in", () => {
        expect(
            nextUpdateRejoinStep({
                ...ok,
                alreadyInCall: true,
                roomJoined: false,
            }),
        ).toBe("none");
    });

    it("honours a longer per-record age (APK install)", () => {
        const apk: UpdateRejoinRecord = {
            ...record,
            maxAgeMs: UPDATE_REJOIN_APK_MAX_AGE_MS,
        };
        const later = NOW + UPDATE_REJOIN_MAX_AGE_MS + 60_000;
        expect(
            nextUpdateRejoinStep({
                ...ok,
                record: apk,
                bootAt: later,
                now: later,
            }),
        ).toBe("rejoin");
        expect(
            nextUpdateRejoinStep({
                ...ok,
                record: apk,
                bootAt: NOW + UPDATE_REJOIN_APK_MAX_AGE_MS + 1,
                now: NOW + UPDATE_REJOIN_APK_MAX_AGE_MS + 1,
            }),
        ).toBe("none");
        // Without the field the default still applies.
        expect(
            nextUpdateRejoinStep({
                ...ok,
                bootAt: later,
                now: later,
            }),
        ).toBe("none");
    });
});
