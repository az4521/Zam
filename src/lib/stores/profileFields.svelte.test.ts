import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("which profile is fetched first", () => {
    const AGE = 5 * 60_000;
    const rows = (name: string, n: number) =>
        Array.from({ length: n }, (_, i) => `@${name}${i}:example.org`);

    afterEach(() => vi.doUnmock("$lib/matrix/profileCacheStore"));

    /**
     * A store of its own per test (hence the dynamic imports: requests that
     * hang would hold places in the next test), a server that answers on
     * demand, and an empty disk cache whose reads end within one `flush`
     * unless a test replaces `disk.read`.
     */
    async function setup() {
        vi.resetModules();
        const disk = { read: async (): Promise<null> => null };
        vi.doMock("$lib/matrix/profileCacheStore", () => ({
            readProfileRecord: () => disk.read(),
            writeProfileRecord: async () => {},
            touchProfileRecord: async () => {},
            deleteProfileRecord: async () => {},
        }));
        const store = await import("./profileFields.svelte");
        const { runSessionTeardown } =
            await import("$lib/utils/sessionCleanup");
        const started: string[] = [];
        const answers = new Map<string, () => void>();
        net.fetch = (userId) => {
            started.push(userId);
            return new Promise((resolve) =>
                answers.set(userId, () => resolve({ "m.biography": userId })),
            );
        };
        const answer = async (userId: string) => {
            answers.get(userId)!();
            await flush();
        };
        return { ...store, runSessionTeardown, started, answer, disk };
    }

    it("fetches a card at once, as a fifth request", async () => {
        const s = await setup();
        const ids = rows("row", 14);
        s.requestVisibleProfiles(ids, AGE);
        await flush();
        expect(s.started).toHaveLength(4);

        // One that already waits as a row, and is fetched only once.
        s.requestProfile(ids[13], 60_000, "card");
        expect(s.started.slice(4)).toEqual([ids[13]]);

        // The extra place is one: a second card waits, but goes next.
        s.requestProfile("@card2:example.org", 60_000, "card");
        await flush();
        expect(s.started).toHaveLength(5);
        await s.answer(s.started[0]);
        expect(s.started.slice(5)).toEqual(["@card2:example.org"]);

        // Rows do not use the fifth place.
        await s.answer(s.started[1]);
        expect(s.started).toHaveLength(6);
        await s.answer(s.started[2]);
        expect(s.started).toHaveLength(7);
    });

    it("moves a row up while its disk copy is still being read", async () => {
        const s = await setup();
        const ids = rows("row", 14);
        s.requestVisibleProfiles(ids, AGE);
        s.requestProfile(ids[13], 60_000, "card");
        await flush();
        expect(s.started).toHaveLength(5);
        expect(s.started).toContain(ids[13]);
    });

    it("drops waiting rows that are no longer visible", async () => {
        const s = await setup();
        const old = rows("old", 10);
        s.requestVisibleProfiles(old, AGE);
        await flush();
        expect(s.started).toHaveLength(4);
        s.requestProfile(old[8]); // also asked for by the timeline

        const shown = rows("new", 2);
        s.requestVisibleProfiles(shown, AGE);
        await flush();
        for (const id of s.started.slice(0, 4)) await s.answer(id);
        expect(s.started.slice(4)).toEqual([old[8], ...shown]);
    });

    it("does not fetch a row that left before its disk read ended", async () => {
        const s = await setup();
        const [gone, back] = rows("row", 2);
        s.requestVisibleProfiles([gone, back], AGE);
        s.requestVisibleProfiles([], AGE);
        s.requestVisibleProfiles([back], AGE);
        await flush();
        expect(s.started).toEqual([back]);
    });

    it("forgets everything waiting when the session ends", async () => {
        const s = await setup();
        const ids = rows("row", 8);
        s.requestVisibleProfiles(ids, AGE);
        await flush();
        expect(s.started).toHaveLength(4);
        s.requestProfile("@loading:example.org");
        s.runSessionTeardown();
        owner.current = {
            client: {},
            generation: owner.current.generation + 1,
        };
        expect(s.isVisibleRow(ids[7])).toBe(false);
        // The next session asks for the same user while the old read runs.
        s.requestProfile("@loading:example.org");
        for (const id of s.started.slice(0, 4)) await s.answer(id);
        expect(s.started.slice(4)).toEqual(["@loading:example.org"]);
    });

    it("a read of the last session does not end one of this session", async () => {
        const s = await setup();
        const user = "@loading:example.org";
        const reads: (() => void)[] = [];
        s.disk.read = () =>
            new Promise((resolve) => reads.push(() => resolve(null)));
        s.requestProfile(user);
        s.runSessionTeardown();
        owner.current = {
            client: {},
            generation: owner.current.generation + 1,
        };
        s.requestProfile(user);
        reads[0]();
        await flush();
        // Still being read: joins that read instead of starting another.
        s.requestProfile(user, 60_000, "card");
        expect(reads).toHaveLength(2);
        expect(s.started).toEqual([]);
        reads[1]();
        await flush();
        expect(s.started).toEqual([user]);
    });
});
