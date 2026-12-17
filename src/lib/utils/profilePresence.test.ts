import { describe, expect, it } from "vitest";
import {
    PROFILE_PRESENCE_KEY,
    PROFILE_PRESENCE_STALE_MS,
    buildProfilePresence,
    extractRetryAfterMs,
    homeserverOf,
    isPermanentProfilePresenceError,
    parseProfilePresence,
    presenceControlsShown,
} from "./profilePresence";

const NOW = 1_700_000_000_000;
const profile = (value: unknown) => ({ [PROFILE_PRESENCE_KEY]: value });

describe("buildProfilePresence", () => {
    it("publishes live states with the write time", () => {
        expect(buildProfilePresence("online", NOW)).toEqual({
            presence: "online",
            ts: NOW,
        });
        expect(buildProfilePresence("busy", NOW)?.presence).toBe("busy");
    });

    it("deletes the field for invisible", () => {
        expect(buildProfilePresence("offline", NOW)).toBeNull();
    });
});

describe("parseProfilePresence", () => {
    it("reads a fresh value", () => {
        expect(
            parseProfilePresence(
                profile({ presence: "unavailable", ts: NOW - 1000 }),
                NOW,
            ),
        ).toEqual({ state: "unavailable", ts: NOW - 1000 });
    });

    it("reads busy", () => {
        expect(
            parseProfilePresence(profile({ presence: "busy", ts: NOW }), NOW)
                ?.state,
        ).toBe("busy");
    });

    it("ignores a stale value", () => {
        const ts = NOW - PROFILE_PRESENCE_STALE_MS - 1;
        expect(
            parseProfilePresence(profile({ presence: "online", ts }), NOW),
        ).toBeNull();
    });

    it("ignores a value dated far in the future", () => {
        expect(
            parseProfilePresence(
                profile({ presence: "online", ts: NOW + 10 * 60_000 }),
                NOW,
            ),
        ).toBeNull();
    });

    it("ignores offline, unknown states and malformed values", () => {
        for (const value of [
            { presence: "offline", ts: NOW },
            { presence: "dancing", ts: NOW },
            { presence: "online" },
            { presence: "online", ts: "now" },
            "online",
            null,
        ]) {
            expect(parseProfilePresence(profile(value), NOW)).toBeNull();
        }
    });

    it("handles a missing profile", () => {
        expect(parseProfilePresence(undefined, NOW)).toBeNull();
        expect(parseProfilePresence({}, NOW)).toBeNull();
    });
});

describe("presenceControlsShown", () => {
    it("shows the picker unless the server lacks presence and we do not share", () => {
        expect(presenceControlsShown(false, false)).toBe(true);
        expect(presenceControlsShown(true, false)).toBe(false);
        expect(presenceControlsShown(true, true)).toBe(true);
    });
});

describe("isPermanentProfilePresenceError", () => {
    it("treats unsupported extended profiles and 404/405/501/M_UNRECOGNIZED as permanent", () => {
        expect(
            isPermanentProfilePresenceError(
                new Error("Server does not support extended profiles"),
            ),
        ).toBe(true);
        expect(
            isPermanentProfilePresenceError({
                errcode: "M_UNRECOGNIZED",
                httpStatus: 400,
            }),
        ).toBe(true);
        expect(
            isPermanentProfilePresenceError({
                data: { errcode: "M_UNRECOGNIZED" },
            }),
        ).toBe(true);
        expect(isPermanentProfilePresenceError({ httpStatus: 404 })).toBe(true);
        expect(isPermanentProfilePresenceError({ status: 405 })).toBe(true);
        expect(isPermanentProfilePresenceError({ httpStatus: 501 })).toBe(true);
    });

    it("treats 429, 5xx, and network errors as transient", () => {
        expect(
            isPermanentProfilePresenceError({
                errcode: "M_LIMIT_EXCEEDED",
                httpStatus: 429,
                data: { retry_after_ms: 4000 },
            }),
        ).toBe(false);
        expect(isPermanentProfilePresenceError({ httpStatus: 502 })).toBe(
            false,
        );
        expect(isPermanentProfilePresenceError({ httpStatus: 503 })).toBe(
            false,
        );
        expect(
            isPermanentProfilePresenceError(new TypeError("Failed to fetch")),
        ).toBe(false);
        expect(isPermanentProfilePresenceError(null)).toBe(false);
    });
});

describe("extractRetryAfterMs", () => {
    it("reads retry_after_ms from top-level or data and clamps to 60s", () => {
        expect(extractRetryAfterMs({ retry_after_ms: 3500 })).toBe(3500);
        expect(extractRetryAfterMs({ data: { retry_after_ms: 12_000 } })).toBe(
            12_000,
        );
        expect(extractRetryAfterMs({ data: { retry_after_ms: 120_000 } })).toBe(
            60_000,
        );
        expect(extractRetryAfterMs({ retry_after_ms: -5 })).toBe(0);
        expect(extractRetryAfterMs(new Error("boom"))).toBe(0);
    });
});

describe("homeserverOf", () => {
    it("extracts the server name after the first colon", () => {
        expect(homeserverOf("@alice:matrix.org")).toBe("matrix.org");
        expect(homeserverOf("@bob:example.com:8448")).toBe("example.com:8448");
        expect(homeserverOf("@broken")).toBeNull();
        expect(homeserverOf("@broken:")).toBeNull();
        expect(homeserverOf(null)).toBeNull();
    });
});
