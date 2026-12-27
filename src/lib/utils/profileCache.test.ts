import { describe, expect, it } from "vitest";
import {
    PROFILE_CACHE_MAX_ENTRY_SIZE,
    PROFILE_CACHE_TOUCH_MS,
    asStoredProfile,
    canonicalJson,
    evictionOrder,
    fitsCache,
    needsTouch,
    refreshedProfile,
    sameProfile,
} from "./profileCache";

describe("canonicalJson / sameProfile", () => {
    it("ignores key order at every depth", () => {
        expect(
            sameProfile(
                { a: 1, nested: { y: 2, x: [{ q: 1, p: 2 }] } },
                { nested: { x: [{ p: 2, q: 1 }], y: 2 }, a: 1 },
            ),
        ).toBe(true);
        expect(canonicalJson({ b: 1, a: 2 })).toBe('{"a":2,"b":1}');
    });

    it("sees a changed value", () => {
        expect(sameProfile({ "m.pronouns": "a" }, { "m.pronouns": "b" })).toBe(
            false,
        );
    });

    it("treats a missing profile as empty", () => {
        expect(sameProfile(undefined, {})).toBe(true);
        expect(sameProfile(null, { k: 1 })).toBe(false);
    });
});

describe("refreshedProfile", () => {
    it("takes the fresh answer whole, so a deleted field disappears", () => {
        const previous = {
            "m.pronouns": [{ summary: "she/her" }],
            "m.biography": "hello",
        };
        const fresh = { "m.biography": "hello" };
        const out = refreshedProfile(previous, fresh);
        expect(out.changed).toBe(true);
        expect(out.profile).toEqual({ "m.biography": "hello" });
        expect("m.pronouns" in out.profile).toBe(false);
    });

    it("reports no change for an identical answer", () => {
        const out = refreshedProfile({ a: 1 }, { a: 1 });
        expect(out.changed).toBe(false);
        expect(out.profile).toEqual({ a: 1 });
    });

    it("counts a first sight as a change", () => {
        expect(refreshedProfile(undefined, { a: 1 }).changed).toBe(true);
    });
});

describe("asStoredProfile", () => {
    it("keeps plain objects only", () => {
        expect(asStoredProfile({ a: 1 })).toEqual({ a: 1 });
        expect(asStoredProfile(["x"])).toBeNull();
        expect(asStoredProfile("text")).toBeNull();
        expect(asStoredProfile(null)).toBeNull();
        expect(asStoredProfile(undefined)).toBeNull();
    });
});

describe("fitsCache", () => {
    it("accepts a normal profile and refuses an oversized one", () => {
        expect(fitsCache({ "m.biography": "short" })).toBe(true);
        expect(
            fitsCache({
                "m.biography": "x".repeat(PROFILE_CACHE_MAX_ENTRY_SIZE + 1),
            }),
        ).toBe(false);
    });
});

describe("evictionOrder", () => {
    const rec = (n: number) => ({ key: `u${n}`, used: n });

    it("evicts nothing within the cap", () => {
        expect(evictionOrder([rec(1), rec(2)], 2)).toEqual([]);
    });

    it("evicts the least recently used past the cap", () => {
        const records = [rec(5), rec(1), rec(9), rec(3)];
        expect(evictionOrder(records, 2)).toEqual(["u1", "u3"]);
    });

    it("does not mutate its input", () => {
        const records = [rec(3), rec(1)];
        evictionOrder(records, 1);
        expect(records.map((r) => r.key)).toEqual(["u3", "u1"]);
    });
});

describe("needsTouch", () => {
    it("restamps only after the touch interval", () => {
        const now = 10_000_000_000;
        expect(needsTouch(now - PROFILE_CACHE_TOUCH_MS + 1, now)).toBe(false);
        expect(needsTouch(now - PROFILE_CACHE_TOUCH_MS, now)).toBe(true);
    });
});
