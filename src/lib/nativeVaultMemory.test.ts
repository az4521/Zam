import { describe, expect, it } from "vitest";
import { createMemoryVault } from "./nativeVaultMemory";

type Call = (method: string, args: unknown) => Promise<unknown>;

function makeCall(): Call {
    const vault = createMemoryVault();
    return async (method, args) => {
        const text = await vault(method, JSON.stringify(args));
        return JSON.parse(text);
    };
}

describe("createMemoryVault", () => {
    it("stores kv entries and deletes them", async () => {
        const call = makeCall();
        expect(await call("kvGet", { key: "a" })).toEqual({ value: null });
        await call("kvSet", { key: "a", value: "1" });
        expect(await call("kvGet", { key: "a" })).toEqual({ value: "1" });
        await call("kvDelete", { key: "a" });
        expect(await call("kvGet", { key: "a" })).toEqual({ value: null });
    });

    it("reports info for absent, begun and completed dbs", async () => {
        const call = makeCall();
        expect(await call("mirrorInfo", { db: "d" })).toEqual({
            exists: false,
            complete: false,
            schema: null,
            count: 0,
        });

        await call("mirrorBegin", { db: "d", schema: "S1" });
        await call("mirrorApply", {
            db: "d",
            ops: [
                { t: "put", s: "x", k: "1", v: "a" },
                { t: "put", s: "x", k: "2", v: "b" },
                { t: "put", s: "y", k: "1", v: "c" },
            ],
        });
        expect(await call("mirrorInfo", { db: "d" })).toEqual({
            exists: true,
            complete: false,
            schema: "S1",
            count: 3,
        });

        await call("mirrorComplete", { db: "d" });
        expect(await call("mirrorInfo", { db: "d" })).toMatchObject({
            complete: true,
        });

        // mirrorSetSchema keeps records and the complete flag.
        await call("mirrorSetSchema", { db: "d", schema: "S2" });
        expect(await call("mirrorInfo", { db: "d" })).toEqual({
            exists: true,
            complete: true,
            schema: "S2",
            count: 3,
        });
    });

    it("mirrorBegin wipes old records and marks the db incomplete", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "d", schema: "S" });
        await call("mirrorApply", {
            db: "d",
            ops: [{ t: "put", s: "x", k: "1", v: "a" }],
        });
        await call("mirrorComplete", { db: "d" });
        await call("mirrorBegin", { db: "d", schema: "S" });
        expect(await call("mirrorInfo", { db: "d" })).toEqual({
            exists: true,
            complete: false,
            schema: "S",
            count: 0,
        });
    });

    it("applies ops in order with put, del and clear", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "d", schema: "S" });
        const r = await call("mirrorApply", {
            db: "d",
            ops: [
                { t: "put", s: "x", k: "a", v: "1" },
                { t: "put", s: "x", k: "a", v: "2" },
                { t: "put", s: "x", k: "b", v: "3" },
                { t: "del", s: "x", k: "b" },
                { t: "put", s: "y", k: "z", v: "9" },
            ],
        });
        expect(r).toEqual({ applied: 5 });
        expect(
            await call("mirrorRead", {
                db: "d",
                store: "x",
                after: null,
                limit: 10,
            }),
        ).toEqual({
            records: [{ k: "a", v: "2" }],
            next: null,
        });

        await call("mirrorApply", { db: "d", ops: [{ t: "clear", s: "x" }] });
        expect(
            await call("mirrorRead", {
                db: "d",
                store: "x",
                after: null,
                limit: 10,
            }),
        ).toEqual({
            records: [],
            next: null,
        });
        // Other stores survive a clear of one store.
        expect(
            await call("mirrorRead", {
                db: "d",
                store: "y",
                after: null,
                limit: 10,
            }),
        ).toEqual({
            records: [{ k: "z", v: "9" }],
            next: null,
        });
    });

    it("applies ops for a db with no dbs row (records only)", async () => {
        const call = makeCall();
        await call("mirrorApply", {
            db: "orphan",
            ops: [{ t: "put", s: "x", k: "1", v: "a" }],
        });
        expect(await call("mirrorInfo", { db: "orphan" })).toEqual({
            exists: false,
            complete: false,
            schema: null,
            count: 0,
        });
        expect(
            await call("mirrorRead", {
                db: "orphan",
                store: "x",
                after: null,
                limit: 5,
            }),
        ).toEqual({
            records: [{ k: "1", v: "a" }],
            next: null,
        });
    });

    it("paginates mirrorRead in plain string order", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "d", schema: "S" });
        // Insert out of order; "10" < "2" under string comparison.
        const keys = ["2", "10", "b", "a", "1", "B"];
        await call("mirrorApply", {
            db: "d",
            ops: keys.map((k) => ({ t: "put", s: "x", k, v: `v${k}` })),
        });

        const seen: string[] = [];
        let after: string | null = null;
        let pages = 0;
        for (;;) {
            const page = (await call("mirrorRead", {
                db: "d",
                store: "x",
                after,
                limit: 2,
            })) as { records: { k: string; v: string }[]; next: string | null };
            pages++;
            seen.push(...page.records.map((r) => r.k));
            if (page.next === null) break;
            expect(page.records).toHaveLength(2);
            after = page.next;
        }
        // Three full pages set next; the empty fourth page ends the walk.
        expect(pages).toBe(4);
        expect(seen).toEqual(
            [...keys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
        );
        expect(seen).toEqual(["1", "10", "2", "B", "a", "b"]);
    });

    it("returns next null when fewer rows than limit came back", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "d", schema: "S" });
        await call("mirrorApply", {
            db: "d",
            ops: [{ t: "put", s: "x", k: "a", v: "1" }],
        });
        expect(
            await call("mirrorRead", {
                db: "d",
                store: "x",
                after: "a",
                limit: 5,
            }),
        ).toEqual({
            records: [],
            next: null,
        });
        expect(
            await call("mirrorRead", {
                db: "d",
                store: "x",
                after: null,
                limit: 1,
            }),
        ).toEqual({
            records: [{ k: "a", v: "1" }],
            next: "a",
        });
    });

    it("clamps the read limit to 1..2000", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "d", schema: "S" });
        const ops = [];
        for (let i = 0; i < 2100; i++) {
            ops.push({
                t: "put",
                s: "x",
                k: String(i).padStart(5, "0"),
                v: "v",
            });
        }
        await call("mirrorApply", { db: "d", ops });

        const zero = (await call("mirrorRead", {
            db: "d",
            store: "x",
            after: null,
            limit: 0,
        })) as {
            records: unknown[];
        };
        expect(zero.records).toHaveLength(1);

        const big = (await call("mirrorRead", {
            db: "d",
            store: "x",
            after: null,
            limit: 99999,
        })) as {
            records: unknown[];
            next: string | null;
        };
        expect(big.records).toHaveLength(2000);
        expect(big.next).not.toBe(null);
    });

    it("drops a db and its records", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "d", schema: "S" });
        await call("mirrorApply", {
            db: "d",
            ops: [{ t: "put", s: "x", k: "1", v: "a" }],
        });
        await call("mirrorDrop", { db: "d" });
        expect(await call("mirrorInfo", { db: "d" })).toEqual({
            exists: false,
            complete: false,
            schema: null,
            count: 0,
        });
        expect(
            await call("mirrorRead", {
                db: "d",
                store: "x",
                after: null,
                limit: 5,
            }),
        ).toEqual({
            records: [],
            next: null,
        });
    });

    it("lists dbs with their complete flag", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "b", schema: "S" });
        await call("mirrorComplete", { db: "b" });
        await call("mirrorBegin", { db: "a", schema: "S" });
        expect(await call("mirrorList", {})).toEqual({
            dbs: [
                { db: "a", complete: false },
                { db: "b", complete: true },
            ],
        });
    });

    it("returns errors instead of throwing", async () => {
        const vault = createMemoryVault();
        const unknown = JSON.parse(await vault("nope", "{}"));
        expect(unknown).toEqual({ error: "unknown method nope" });

        const badJson = JSON.parse(await vault("kvGet", "{not json"));
        expect(typeof badJson.error).toBe("string");

        const missing = JSON.parse(await vault("kvGet", "{}"));
        expect(missing).toEqual({ error: "key must be a string" });
    });

    it("rejects a bad op without applying any of the batch", async () => {
        const call = makeCall();
        await call("mirrorBegin", { db: "d", schema: "S" });
        const bad = await call("mirrorApply", {
            db: "d",
            ops: [
                { t: "put", s: "x", k: "1", v: "a" },
                { t: "explode", s: "x" },
            ],
        });
        expect(bad).toEqual({ error: "unknown op explode" });
        expect(await call("mirrorInfo", { db: "d" })).toMatchObject({
            count: 0,
        });
    });
});
