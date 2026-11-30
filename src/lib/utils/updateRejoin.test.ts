import { describe, it, expect } from "vitest";
import {
    UPDATE_REJOIN_MAX_AGE_MS,
    buildUpdateRejoinRecord,
    parseUpdateRejoinRecord,
    shouldRejoinAfterUpdate,
    type UpdateRejoinRecord,
    type UpdateRejoinSnapshot,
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

const ok = {
    record,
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

describe("shouldRejoinAfterUpdate", () => {
    it("rejoins a fresh record for the same account", () => {
        expect(shouldRejoinAfterUpdate(ok)).toBe(true);
    });

    it("does not rejoin without a record", () => {
        expect(shouldRejoinAfterUpdate({ ...ok, record: null })).toBe(false);
    });

    it("only rejoins for the same account", () => {
        expect(
            shouldRejoinAfterUpdate({ ...ok, userId: "@other:example.org" }),
        ).toBe(false);
        expect(shouldRejoinAfterUpdate({ ...ok, userId: null })).toBe(false);
    });

    it("expires quickly, so a later launch never joins a call", () => {
        expect(
            shouldRejoinAfterUpdate({
                ...ok,
                now: NOW + UPDATE_REJOIN_MAX_AGE_MS,
            }),
        ).toBe(true);
        expect(
            shouldRejoinAfterUpdate({
                ...ok,
                now: NOW + UPDATE_REJOIN_MAX_AGE_MS + 1,
            }),
        ).toBe(false);
        expect(shouldRejoinAfterUpdate({ ...ok, now: NOW + 3_600_000 })).toBe(
            false,
        );
    });

    it("distrusts a record from the future (clock moved back)", () => {
        expect(shouldRejoinAfterUpdate({ ...ok, now: NOW - 1 })).toBe(false);
    });

    it("does not rejoin a room we left or a call nobody else is in", () => {
        expect(shouldRejoinAfterUpdate({ ...ok, roomJoined: false })).toBe(
            false,
        );
        expect(shouldRejoinAfterUpdate({ ...ok, othersInCall: false })).toBe(
            false,
        );
    });

    it("does not rejoin over a call this session is already in", () => {
        expect(shouldRejoinAfterUpdate({ ...ok, alreadyInCall: true })).toBe(
            false,
        );
    });
});
