import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
    dropMirror,
    flushMirror,
    installIdbMirrorHook,
    restoreMissingDatabases,
    startMirroring,
    stopMirroring,
} from "./idbMirror";
import {
    mirrorInfo,
    mirrorList,
    mirrorRead,
    setVaultBackendForTests,
} from "./nativeVault";
import { createMemoryVault } from "./nativeVaultMemory";
import { decodeIdbValue, encodeIdbValue } from "./utils/idbValueCodec";

let seq = 0;
let used: string[] = [];

/** A fresh db name per test: fake-indexeddb keeps state across tests. */
function freshName(): string {
    seq++;
    const name = `idbmirror-test-${seq}`;
    used.push(name);
    return name;
}

beforeEach(() => {
    setVaultBackendForTests(createMemoryVault());
    installIdbMirrorHook();
});

afterEach(async () => {
    stopMirroring(used);
    for (const name of used) {
        await new Promise<void>((resolve) => {
            const req = indexedDB.deleteDatabase(name);
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
            req.onblocked = () => resolve();
        });
    }
    used = [];
    setVaultBackendForTests(null);
});

/** Stores: "inline" (keyPath id, index byName), "outline" (out-of-line keys). */
function createTestDb(name: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(name, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            const inline = db.createObjectStore("inline", { keyPath: "id" });
            inline.createIndex("byName", "name", { unique: false });
            db.createObjectStore("outline");
        };
        req.onsuccess = () => {
            req.result.close();
            resolve();
        };
        req.onerror = () => reject(req.error);
    });
}

function withDb<T>(
    name: string,
    fn: (db: IDBDatabase) => Promise<T>,
): Promise<T> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(name);
        req.onerror = () => reject(req.error);
        req.onsuccess = async () => {
            const db = req.result;
            try {
                resolve(await fn(db));
            } catch (e) {
                reject(e);
            } finally {
                db.close();
            }
        };
    });
}

function txDone(tx: IDBTransaction): Promise<void> {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error("aborted"));
    });
}

/** Run writes in one readwrite transaction (goes through the hook). */
function write(
    name: string,
    fn: (tx: IDBTransaction) => void | Promise<void>,
): Promise<void> {
    return withDb(name, async (db) => {
        const stores = Array.from(
            { length: db.objectStoreNames.length },
            (_, i) => db.objectStoreNames.item(i) as string,
        );
        const tx = db.transaction(stores, "readwrite");
        const done = txDone(tx);
        await fn(tx);
        await done;
    });
}

/** Every record of a live db, store by store, as [key, value] pairs. */
function readLive(
    name: string,
): Promise<Record<string, [IDBValidKey, unknown][]>> {
    return withDb(name, async (db) => {
        const out: Record<string, [IDBValidKey, unknown][]> = {};
        const names = Array.from(
            { length: db.objectStoreNames.length },
            (_, i) => db.objectStoreNames.item(i) as string,
        );
        for (const store of names) {
            const tx = db.transaction(store, "readonly");
            const rows: [IDBValidKey, unknown][] = [];
            const req = tx.objectStore(store).openCursor();
            req.onsuccess = () => {
                const cur = req.result;
                if (!cur) return;
                rows.push([cur.primaryKey, cur.value]);
                cur.continue();
            };
            await txDone(tx);
            out[store] = rows;
        }
        return out;
    });
}

/** Every mirrored record of a db, decoded the same way the live read is. */
async function readVault(
    name: string,
    stores: string[],
): Promise<Record<string, [unknown, unknown][]>> {
    const out: Record<string, [unknown, unknown][]> = {};
    for (const store of stores) {
        const rows: [unknown, unknown][] = [];
        let after: string | null = null;
        for (;;) {
            const page = await mirrorRead(name, store, after, 500);
            for (const r of page.records) {
                rows.push([decodeIdbValue(r.k), decodeIdbValue(r.v)]);
            }
            if (page.next === null) break;
            after = page.next;
        }
        out[store] = rows;
    }
    return out;
}

/**
 * IndexedDB yields keys in key order (1, 2, 10) while the vault yields them in
 * string order (1, 10, 2). Sort both sides by encoded key before comparing.
 *
 * Values are compared in encoded form: fake-indexeddb's structured clones come
 * from another realm, so instanceof and toStrictEqual reject identical typed
 * arrays. The codec's round trip is tested separately.
 */
function sortedRows(rows: [unknown, unknown][]): [string, string][] {
    return rows
        .map(
            ([k, v]) =>
                [encodeIdbValue(k), encodeIdbValue(v)] as [string, string],
        )
        .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

async function expectMirrorMatchesLive(name: string): Promise<void> {
    const live = await readLive(name);
    const vault = await readVault(name, Object.keys(live));
    const normalised: Record<string, [string, string][]> = {};
    const liveNormalised: Record<string, [string, string][]> = {};
    for (const store of Object.keys(live)) {
        normalised[store] = sortedRows(vault[store]);
        liveNormalised[store] = sortedRows(live[store]);
    }
    expect(normalised).toEqual(liveNormalised);
}

describe("idbMirror", () => {
    it("dumps a db, then mirrors incremental put, delete, clear and cursor changes", async () => {
        const name = freshName();
        await createTestDb(name);
        await write(name, (tx) => {
            const inline = tx.objectStore("inline");
            inline.put({
                id: 1,
                name: "alice",
                blob: new Uint8Array([1, 2, 3]),
            });
            inline.put({ id: 2, name: "bob", when: new Date(1000) });
            inline.put({ id: 3, name: "carol" });
            const outline = tx.objectStore("outline");
            outline.put("v-a", "a");
            outline.put("v-b", "b");
            outline.put("v-c", "c");
        });

        startMirroring([name]);
        await flushMirror();

        const info = await mirrorInfo(name);
        expect(info.complete).toBe(true);
        expect(info.count).toBe(6);
        expect(info.schema).toContain('"byName"');
        await expectMirrorMatchesLive(name);

        // Incremental: put (new + overwrite), delete by key, out-of-line delete.
        await write(name, (tx) => {
            tx.objectStore("inline").put({ id: 4, name: "dave" });
            tx.objectStore("inline").put({ id: 1, name: "alicia" });
            tx.objectStore("inline").delete(2);
            tx.objectStore("outline").delete("c");
        });
        await flushMirror();
        await expectMirrorMatchesLive(name);

        // Cursor update rewrites the current record.
        await write(name, async (tx) => {
            const cursorReq = tx.objectStore("inline").openCursor(3);
            await new Promise<void>((resolve, reject) => {
                cursorReq.onsuccess = () => {
                    const cur = cursorReq.result;
                    if (!cur) return resolve();
                    const v = { ...(cur.value as object), name: "carl" };
                    cur.update(v);
                    resolve();
                };
                cursorReq.onerror = () => reject(cursorReq.error);
            });
        });
        await flushMirror();
        await expectMirrorMatchesLive(name);

        // Store clear empties the mirrored store only.
        await write(name, (tx) => {
            tx.objectStore("outline").clear();
        });
        await flushMirror();
        await expectMirrorMatchesLive(name);
        expect((await readVault(name, ["outline"])).outline).toEqual([]);
        expect((await readVault(name, ["inline"])).inline.length).toBe(3);
    });

    it("re-dumps when the schema changes", async () => {
        const name = freshName();
        await createTestDb(name);
        startMirroring([name]);
        await flushMirror();
        expect((await mirrorInfo(name)).schema).not.toContain("extra");

        // Version 2 adds a store: the connection is closed on versionchange.
        await new Promise<void>((resolve, reject) => {
            const req = indexedDB.open(name, 2);
            req.onupgradeneeded = () => {
                req.result.createObjectStore("extra", { autoIncrement: true });
            };
            req.onsuccess = () => {
                req.result.close();
                resolve();
            };
            req.onerror = () => reject(req.error);
        });
        await write(name, (tx) => {
            tx.objectStore("extra").add("first");
        });
        await flushMirror();

        const info = await mirrorInfo(name);
        expect(info.complete).toBe(true);
        expect(info.schema).toContain('"extra"');
        await expectMirrorMatchesLive(name);
    });

    it("restores a deleted db with an identical schema and records", async () => {
        const name = freshName();
        await createTestDb(name);
        await write(name, (tx) => {
            tx.objectStore("inline").put({
                id: 1,
                name: "alice",
                blob: new Uint8Array([9, 8]),
            });
            tx.objectStore("inline").put({ id: 2, name: "bob" });
            tx.objectStore("outline").put({ nested: [1, 2, { x: NaN }] }, "k1");
            tx.objectStore("outline").put(-0, "k2");
            tx.objectStore("outline").put(new Date(5), new Date(6));
        });
        startMirroring([name]);
        await flushMirror();
        const liveBefore = await readLive(name);
        const schemaBefore = await withDb(name, async (db) => {
            const tx = db.transaction("inline", "readonly");
            const st = tx.objectStore("inline");
            const ix = st.index("byName");
            return {
                keyPath: st.keyPath,
                autoIncrement: st.autoIncrement,
                index: [ix.name, ix.keyPath, ix.unique, ix.multiEntry],
                version: db.version,
            };
        });

        // Stop first so the deletion itself is not mirrored, then delete.
        stopMirroring([name]);
        await new Promise<void>((resolve, reject) => {
            const req = indexedDB.deleteDatabase(name);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });

        const restored = await restoreMissingDatabases([name]);
        expect(restored).toEqual([name]);

        const liveAfter = await readLive(name);
        expect(liveAfter).toStrictEqual(liveBefore);
        // The stored Uint8Array comes back as a Uint8Array with the same bytes.
        const blob = (liveAfter.inline[0][1] as { blob: Uint8Array }).blob;
        // Cross-realm: check the tag, not instanceof.
        expect(Object.prototype.toString.call(blob)).toBe(
            "[object Uint8Array]",
        );
        expect(Array.from(blob)).toEqual([9, 8]);

        await withDb(name, async (db) => {
            const tx = db.transaction("inline", "readonly");
            const st = tx.objectStore("inline");
            const ix = st.index("byName");
            expect({
                keyPath: st.keyPath,
                autoIncrement: st.autoIncrement,
                index: [ix.name, ix.keyPath, ix.unique, ix.multiEntry],
                version: db.version,
            }).toStrictEqual(schemaBefore);
            await txDone(tx);
        });
    });

    it("restore skips an existing db and an incomplete mirror", async () => {
        const existing = freshName();
        await createTestDb(existing);
        await write(existing, (tx) => {
            tx.objectStore("outline").put("x", "1");
        });
        startMirroring([existing]);
        await flushMirror();
        // The db exists: nothing is restored even though the mirror is complete.
        expect(await restoreMissingDatabases([existing])).toEqual([]);

        const incomplete = freshName();
        // A begin without complete: missing db, incomplete mirror.
        const { mirrorBegin } = await import("./nativeVault");
        await mirrorBegin(
            incomplete,
            JSON.stringify({
                version: 1,
                stores: [
                    {
                        name: "s",
                        keyPath: null,
                        autoIncrement: false,
                        indexes: [],
                    },
                ],
            }),
        );
        expect(await restoreMissingDatabases([incomplete])).toEqual([]);
        const databases = await indexedDB.databases();
        expect(databases.some((d) => d.name === incomplete)).toBe(false);
    });

    it("startMirroring with verify false does not dump the existing db", async () => {
        const name = freshName();
        await createTestDb(name);
        await write(name, (tx) => {
            tx.objectStore("outline").put("x", "1");
        });
        startMirroring([name], { verify: false });
        await flushMirror();
        // No verification ran, so nothing was dumped without a captured change.
        expect((await mirrorInfo(name)).complete).toBe(false);
        expect((await mirrorInfo(name)).exists).toBe(false);
    });

    it("missing detection does not create the database", async () => {
        const name = freshName();
        // Complete mirror with an unparseable schema: detection runs first,
        // then restore fails. The db must not be left behind.
        const { mirrorBegin, mirrorComplete } = await import("./nativeVault");
        await mirrorBegin(name, "not json");
        await mirrorComplete(name);
        expect(await restoreMissingDatabases([name])).toEqual([]);
        const databases = await indexedDB.databases();
        expect(databases.some((d) => d.name === name)).toBe(false);
    });

    it("dropMirror removes the vault copy", async () => {
        const name = freshName();
        await createTestDb(name);
        await write(name, (tx) => {
            tx.objectStore("outline").put("x", "1");
        });
        startMirroring([name]);
        await flushMirror();
        expect((await mirrorInfo(name)).exists).toBe(true);

        await dropMirror([name]);
        expect((await mirrorInfo(name)).exists).toBe(false);
        expect((await mirrorList()).map((e) => e.db)).not.toContain(name);
    });

    it("writes to a non-mirrored db leave the vault untouched", async () => {
        const mirroredName = freshName();
        const other = freshName();
        await createTestDb(mirroredName);
        await createTestDb(other);
        startMirroring([mirroredName]);
        await flushMirror();
        const before = await mirrorList();

        await write(other, (tx) => {
            tx.objectStore("inline").put({ id: 1, name: "x" });
            tx.objectStore("outline").put("v", "k");
        });
        await write(other, (tx) => {
            tx.objectStore("outline").clear();
        });
        await flushMirror();

        expect(await mirrorList()).toEqual(before);
        expect((await mirrorInfo(other)).exists).toBe(false);
    });

    it("round-trips Uint8Array values through a flush", async () => {
        const name = freshName();
        await createTestDb(name);
        startMirroring([name]);
        await flushMirror();
        const bytes = new Uint8Array(4096);
        for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 7) & 0xff;
        await write(name, (tx) => {
            tx.objectStore("outline").put(bytes, "bytes");
        });
        await flushMirror();
        const vault = await readVault(name, ["outline"]);
        const stored = vault.outline.find(
            ([k]) => k === "bytes",
        )?.[1] as Uint8Array;
        expect(stored).toBeInstanceOf(Uint8Array);
        expect(Array.from(stored)).toEqual(Array.from(bytes));
    });

    it("add of an autoIncrement key marks the generated key", async () => {
        const name = freshName();
        await new Promise<void>((resolve, reject) => {
            const req = indexedDB.open(name, 1);
            req.onupgradeneeded = () => {
                req.result.createObjectStore("auto", { autoIncrement: true });
            };
            req.onsuccess = () => {
                req.result.close();
                resolve();
            };
            req.onerror = () => reject(req.error);
        });
        startMirroring([name]);
        await flushMirror();
        await write(name, (tx) => {
            tx.objectStore("auto").add("one");
            tx.objectStore("auto").add("two");
        });
        await flushMirror();
        await expectMirrorMatchesLive(name);
    });

    it("reads a multi-page dump and incremental keyed reads back", async () => {
        const name = freshName();
        await createTestDb(name);
        // 1200 records force several dump pages (500 per page).
        await write(name, (tx) => {
            const st = tx.objectStore("outline");
            for (let i = 0; i < 1200; i++)
                st.put(`value-${i}`, `key-${String(i).padStart(4, "0")}`);
        });
        startMirroring([name]);
        await flushMirror();
        const info = await mirrorInfo(name);
        expect(info.count).toBe(1200);
        await expectMirrorMatchesLive(name);
    });

    it("dropMirror resolves while a flush is blocked, and the blocked dump leaves nothing behind", async () => {
        const name = freshName();
        await createTestDb(name);
        await write(name, (tx) => {
            tx.objectStore("outline").put("x", "1");
        });

        // Wrap the memory vault so the first mirrorApply waits on a gate.
        const base = createMemoryVault();
        let release: () => void = () => {};
        const gate = new Promise<void>((resolve) => (release = resolve));
        let reached: () => void = () => {};
        const applyReached = new Promise<void>(
            (resolve) => (reached = resolve),
        );
        let blockNextApply = true;
        setVaultBackendForTests(async (method, argsJson) => {
            if (method === "mirrorApply" && blockNextApply) {
                blockNextApply = false;
                reached();
                await gate;
            }
            return base(method, argsJson);
        });

        try {
            // Verify queues a schema dump; the flush then blocks inside it.
            startMirroring([name]);
            const flushing = flushMirror();
            await applyReached;

            // The drop must not wait behind the blocked flush.
            const TIMEOUT = Symbol("timeout");
            const outcome = await Promise.race([
                dropMirror([name]).then(() => "dropped" as const),
                new Promise<typeof TIMEOUT>((resolve) =>
                    setTimeout(() => resolve(TIMEOUT), 1_500),
                ),
            ]);
            expect(outcome).toBe("dropped");

            // Let the blocked dump write its records after the first drop.
            release();
            await flushing;
            await flushMirror();
        } finally {
            release();
        }

        // Nothing left in the vault: no dbs row and no records for this db.
        expect((await mirrorInfo(name)).exists).toBe(false);
        expect((await mirrorList()).map((e) => e.db)).not.toContain(name);
        for (const store of ["inline", "outline"]) {
            expect((await mirrorRead(name, store, null, 500)).records).toEqual(
                [],
            );
        }
    });
});
