import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
    deleteProfileCache,
    deleteProfileRecord,
    readProfileRecord,
    touchProfileRecord,
    writeProfileRecord,
} from "./profileCacheStore";
import { PROFILE_CACHE_MAX_USERS } from "$lib/utils/profileCache";

// One account per test keeps the shared fake database from leaking between
// cases; fake-indexeddb keeps state for the whole file.
let seq = 0;
const acct = () => `@me${++seq}:example.org`;

describe("profile cache store", () => {
    it("round-trips a profile for one account and user", async () => {
        const me = acct();
        await writeProfileRecord(me, "@bob:x", { "m.biography": "hi" }, 100);
        const rec = await readProfileRecord(me, "@bob:x");
        expect(rec?.profile).toEqual({ "m.biography": "hi" });
        expect(rec?.fetched).toBe(100);
        expect(rec?.used).toBe(100);
    });

    it("keeps accounts apart", async () => {
        const a = acct();
        const b = acct();
        await writeProfileRecord(a, "@bob:x", { k: "a" }, 1);
        expect(await readProfileRecord(b, "@bob:x")).toBeNull();
    });

    it("a later write replaces the stored fields, so deleted fields go", async () => {
        const me = acct();
        await writeProfileRecord(me, "@bob:x", { "m.pronouns": "x" }, 1);
        await writeProfileRecord(me, "@bob:x", {}, 2);
        const rec = await readProfileRecord(me, "@bob:x");
        expect(rec?.profile).toEqual({});
    });

    it("touch restamps the used time only", async () => {
        const me = acct();
        await writeProfileRecord(me, "@bob:x", { k: 1 }, 1);
        await touchProfileRecord(me, "@bob:x", 50);
        const rec = await readProfileRecord(me, "@bob:x");
        expect(rec?.used).toBe(50);
        expect(rec?.fetched).toBe(1);
    });

    it("touch of a missing record creates nothing", async () => {
        const me = acct();
        await touchProfileRecord(me, "@ghost:x", 50);
        expect(await readProfileRecord(me, "@ghost:x")).toBeNull();
    });

    it("deletes one record", async () => {
        const me = acct();
        await writeProfileRecord(me, "@bob:x", { k: 1 }, 1);
        await writeProfileRecord(me, "@cat:x", { k: 2 }, 1);
        await deleteProfileRecord(me, "@bob:x");
        expect(await readProfileRecord(me, "@bob:x")).toBeNull();
        expect(await readProfileRecord(me, "@cat:x")).not.toBeNull();
    });

    it("sign-out removes only that account's records", async () => {
        const gone = acct();
        const kept = acct();
        await writeProfileRecord(gone, "@bob:x", { k: 1 }, 1);
        await writeProfileRecord(kept, "@bob:x", { k: 2 }, 1);
        await deleteProfileCache(gone);
        expect(await readProfileRecord(gone, "@bob:x")).toBeNull();
        expect(await readProfileRecord(kept, "@bob:x")).not.toBeNull();
    });

    it("evicts the least recently used users past the cap", async () => {
        const me = acct();
        const total = PROFILE_CACHE_MAX_USERS + 5;
        for (let i = 0; i < total; i++) {
            await writeProfileRecord(me, `@u${i}:x`, { i }, i + 1);
        }
        // The first five written are the least recently used.
        for (let i = 0; i < 5; i++) {
            expect(await readProfileRecord(me, `@u${i}:x`)).toBeNull();
        }
        expect(await readProfileRecord(me, `@u${total - 1}:x`)).not.toBeNull();
    });
});
