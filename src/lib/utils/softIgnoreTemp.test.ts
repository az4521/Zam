import { describe, expect, it } from "vitest";
import {
    MAX_TIMER_DELAY_MS,
    SOFT_IGNORE_EXPIRY_KEY,
    expiryTimerDelay,
    ignoreExpiresAt,
    isUserSoftIgnored,
    nextIgnoreExpiry,
    parseIgnoreExpiries,
    parseSoftIgnore,
    withExpiredIgnores,
    withUserIgnored,
    withUserIgnoredUntil,
} from "./softIgnore";

const ALICE = "@alice:example.org";
const BOB = "@bob:example.org";
const NOW = 1_800_000_000_000;

describe("temporary ignores", () => {
    it("keeps the MSC shape: the person is a plain ignore entry", () => {
        const c = withUserIgnoredUntil({ enabled: true }, ALICE, NOW + 1000);
        expect(c).toMatchObject({
            enabled: true,
            users: { [ALICE]: "ignore" },
        });
        expect(isUserSoftIgnored(parseSoftIgnore(c), ALICE)).toBe(true);
        expect(parseIgnoreExpiries(c)).toEqual({ [ALICE]: NOW + 1000 });
    });

    it("stores the end time under the namespaced key only", () => {
        const c = withUserIgnoredUntil(undefined, ALICE, NOW);
        expect(Object.keys(c as object).sort()).toEqual(
            [SOFT_IGNORE_EXPIRY_KEY, "enabled", "users"].sort(),
        );
        expect(SOFT_IGNORE_EXPIRY_KEY.startsWith("moe.crafty.zam.")).toBe(true);
    });

    it("a plain ignore clears the end time", () => {
        const timed = withUserIgnoredUntil({}, ALICE, NOW + 1000);
        const forever = withUserIgnored(timed, ALICE, true);
        expect(parseIgnoreExpiries(forever)).toEqual({});
        expect(SOFT_IGNORE_EXPIRY_KEY in (forever as object)).toBe(false);
    });

    it("unignoring removes the entry and the end time", () => {
        const timed = withUserIgnoredUntil({}, ALICE, NOW + 1000);
        const off = withUserIgnored(timed, ALICE, false);
        expect(parseSoftIgnore(off).ignoredUsers.has(ALICE)).toBe(false);
        expect(parseIgnoreExpiries(off)).toEqual({});
    });

    it("ignores malformed end times", () => {
        const c = {
            [SOFT_IGNORE_EXPIRY_KEY]: {
                [ALICE]: "soon",
                [BOB]: -5,
                "@cat:x": NaN,
            },
        };
        expect(parseIgnoreExpiries(c)).toEqual({});
    });

    it("reports the end time only while the person is ignored", () => {
        const c = withUserIgnoredUntil({}, ALICE, NOW + 5);
        expect(ignoreExpiresAt(c, ALICE)).toBe(NOW + 5);
        expect(ignoreExpiresAt(c, BOB)).toBeNull();
        const stale = {
            users: {},
            [SOFT_IGNORE_EXPIRY_KEY]: { [ALICE]: NOW + 5 },
        };
        expect(ignoreExpiresAt(stale, ALICE)).toBeNull();
    });

    it("finds the nearest end time among those still in force", () => {
        let c = withUserIgnoredUntil({}, ALICE, NOW + 500);
        c = withUserIgnoredUntil(c, BOB, NOW + 100);
        expect(nextIgnoreExpiry(c)).toBe(NOW + 100);
        expect(nextIgnoreExpiry({})).toBeNull();
    });

    it("ends only the expired ignores and keeps the rest", () => {
        let c = withUserIgnoredUntil({ enabled: true }, ALICE, NOW - 1);
        c = withUserIgnoredUntil(c, BOB, NOW + 1000);
        const out = withExpiredIgnores(c, NOW) as Record<string, unknown>;
        const parsed = parseSoftIgnore(out);
        expect(parsed.ignoredUsers.has(ALICE)).toBe(false);
        expect(parsed.ignoredUsers.has(BOB)).toBe(true);
        expect(parseIgnoreExpiries(out)).toEqual({ [BOB]: NOW + 1000 });
        expect(out.enabled).toBe(true);
    });

    it("returns the same object when nothing has expired", () => {
        const c = withUserIgnoredUntil({}, ALICE, NOW + 1000);
        expect(withExpiredIgnores(c, NOW)).toBe(c);
        expect(withExpiredIgnores(undefined, NOW)).toBeUndefined();
    });

    it("a second sweep after the first changes nothing (idempotent)", () => {
        const c = withUserIgnoredUntil({}, ALICE, NOW - 1);
        const once = withExpiredIgnores(c, NOW);
        expect(withExpiredIgnores(once, NOW)).toBe(once);
    });

    it("keeps an allowed exception for an ignored server when it ends", () => {
        const server = "example.org";
        const c = {
            servers: { [server]: "ignore" },
            users: { [ALICE]: "allow" },
            [SOFT_IGNORE_EXPIRY_KEY]: { [ALICE]: NOW - 1 },
        };
        const out = withExpiredIgnores(c, NOW);
        expect(parseSoftIgnore(out).allowedUsers.has(ALICE)).toBe(true);
    });
});

describe("expiryTimerDelay", () => {
    it("waits until the end time", () => {
        expect(expiryTimerDelay(NOW + 1000, NOW)).toBe(1000);
    });

    it("does not go negative for an end time already past", () => {
        expect(expiryTimerDelay(NOW - 1000, NOW)).toBe(0);
    });

    it("never exceeds the setTimeout limit", () => {
        const week = 7 * 24 * 3_600_000;
        expect(expiryTimerDelay(NOW + 30 * week, NOW)).toBe(MAX_TIMER_DELAY_MS);
    });
});
