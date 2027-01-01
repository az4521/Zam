import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    writeProfileRecord,
    readProfileRecord,
} from "$lib/matrix/profileCacheStore";

// Stand-ins for the SDK-facing pieces: the network answer per test, a runtime
// owner that a test can retire (as a sign-out or account switch does), and a
// fixed signed-in account.
const net = vi.hoisted(() => ({
    fetch: null as null | ((userId: string) => Promise<unknown>),
}));
const owner = vi.hoisted(() => ({
    current: { client: {} as object, generation: 1 },
}));

vi.mock("$lib/matrix/client", () => ({
    fetchExtendedProfile: (userId: string) => net.fetch!(userId),
}));
vi.mock("$lib/matrix/runtime", () => ({
    captureClient: () => owner.current,
    ownedClient: (o: { client: object; generation: number }) =>
        o === owner.current ? o.client : null,
}));
vi.mock("$lib/stores/auth.svelte", () => ({
    auth: { userId: "@me:example.org" },
}));

const ME = "@me:example.org";
const flush = () => new Promise((r) => setTimeout(r, 0));

import {
    getCachedProfile,
    onProfileChange,
    requestProfile,
} from "./profileFields.svelte";

let seq = 0;
const bob = () => `@bob${++seq}:example.org`;

beforeEach(() => {
    owner.current = { client: {}, generation: owner.current.generation + 1 };
});

describe("extended profile stale-while-revalidate", () => {
    it("shows the disk copy at once, before the network answers", async () => {
        const user = bob();
        await writeProfileRecord(ME, user, { "m.biography": "cached" }, 1);
        net.fetch = () => new Promise(() => {}); // never answers
        requestProfile(user);
        await vi.waitFor(() =>
            expect(getCachedProfile(user)).toEqual({ "m.biography": "cached" }),
        );
    });

    it("updates memory and disk when the refresh changes the profile", async () => {
        const user = bob();
        await writeProfileRecord(ME, user, { "m.biography": "old" }, 1);
        net.fetch = async () => ({ "m.biography": "new" });
        requestProfile(user);
        await vi.waitFor(() =>
            expect(getCachedProfile(user)).toEqual({ "m.biography": "new" }),
        );
        await vi.waitFor(async () =>
            expect((await readProfileRecord(ME, user))?.profile).toEqual({
                "m.biography": "new",
            }),
        );
    });

    it("a deleted field disappears after the refresh", async () => {
        const user = bob();
        await writeProfileRecord(
            ME,
            user,
            { "m.pronouns": [{ summary: "they/them" }], "m.biography": "b" },
            1,
        );
        net.fetch = async () => ({ "m.biography": "b" });
        requestProfile(user);
        await vi.waitFor(() => {
            const p = getCachedProfile(user);
            expect(p).toEqual({ "m.biography": "b" });
            expect("m.pronouns" in (p ?? {})).toBe(false);
        });
    });

    it("a failed refresh keeps the cached value", async () => {
        const user = bob();
        await writeProfileRecord(ME, user, { "m.biography": "kept" }, 1);
        net.fetch = async () => {
            throw new Error("offline");
        };
        requestProfile(user);
        await flush();
        await vi.waitFor(() =>
            expect(getCachedProfile(user)).toEqual({ "m.biography": "kept" }),
        );
        // The disk copy is untouched by a failure.
        expect((await readProfileRecord(ME, user))?.profile).toEqual({
            "m.biography": "kept",
        });
    });

    it("tells listeners about the disk copy and a real change only", async () => {
        const seen: unknown[] = [];
        const changed = bob();
        const same = bob();
        const stop = onProfileChange((id) =>
            seen.push([id, getCachedProfile(id)?.["m.biography"]]),
        );
        await writeProfileRecord(ME, changed, { "m.biography": "old" }, 1);
        await writeProfileRecord(ME, same, { "m.biography": "same" }, 1);
        net.fetch = async (id) => ({
            "m.biography": id === changed ? "new" : "same",
        });
        requestProfile(changed);
        await vi.waitFor(() => expect(seen).toHaveLength(2));
        requestProfile(same);
        await vi.waitFor(() => expect(seen).toHaveLength(3));
        await new Promise((r) => setTimeout(r, 20));
        stop();
        expect(seen).toEqual([
            [changed, "old"],
            [changed, "new"],
            [same, "same"],
        ]);
    });

    it("drops an answer that arrives after the account changed", async () => {
        const user = bob();
        net.fetch = () =>
            new Promise((resolve) =>
                setTimeout(
                    () => resolve({ "m.biography": "stale account" }),
                    5,
                ),
            );
        requestProfile(user);
        // Sign-out or account switch: the owner is retired before the answer.
        owner.current = {
            client: {},
            generation: owner.current.generation + 1,
        };
        await new Promise((r) => setTimeout(r, 30));
        expect(getCachedProfile(user)).toBeUndefined();
        expect(await readProfileRecord(ME, user)).toBeNull();
    });
});
