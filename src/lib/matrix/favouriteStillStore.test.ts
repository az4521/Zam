import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
    deleteFavouriteStillCache,
    deleteFavouriteStills,
    listStoredStillUrls,
    readFavouriteStills,
    writeFavouriteStill,
} from "./favouriteStillStore";
import { FAVOURITE_STILL_MAX_COUNT } from "$lib/utils/favouriteStillRules";

// One account per test: fake-indexeddb keeps state for the whole file.
let seq = 0;
const acct = () => `@me${++seq}:example.org`;
const plain = (n: number, fill = 7) => new Uint8Array(n).fill(fill);

function rawDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open("zam-favourite-stills", 1);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

function rawRows(db: IDBDatabase, store: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
        const req = db
            .transaction(store, "readonly")
            .objectStore(store)
            .getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

describe("favourite still store", () => {
    it("round-trips a still for one account", async () => {
        const me = acct();
        const bytes = plain(64, 9);
        await writeFavouriteStill(
            me,
            "https://k/a.webp",
            "image/webp",
            bytes,
            240,
            120,
            1,
        );
        const got = await readFavouriteStills(me);
        expect(got).toHaveLength(1);
        expect(got[0]).toMatchObject({
            url: "https://k/a.webp",
            mime: "image/webp",
            width: 240,
            height: 120,
        });
        expect(Array.from(got[0].bytes)).toEqual(Array.from(bytes));
    });

    it("keeps accounts apart", async () => {
        const a = acct();
        const b = acct();
        await writeFavouriteStill(
            a,
            "https://k/a.webp",
            "image/webp",
            plain(8),
            1,
            1,
            1,
        );
        expect(await readFavouriteStills(b)).toEqual([]);
        expect(await listStoredStillUrls(b)).toEqual([]);
    });

    it("stores ciphertext, not the image bytes", async () => {
        const me = acct();
        const bytes = new Uint8Array(256).map((_, i) => i);
        await writeFavouriteStill(
            me,
            "https://k/enc.jpg",
            "image/jpeg",
            bytes,
            10,
            10,
            1,
        );
        const db = await rawDb();
        const rows = (await rawRows(db, "stills")).filter((r) =>
            r.key.startsWith(`${me}\u0000`),
        );
        db.close();
        expect(rows).toHaveLength(1);
        const stored = new Uint8Array(rows[0].data);
        expect(stored.length).toBeGreaterThan(bytes.length); // GCM tag added
        expect(Array.from(stored.slice(0, 32))).not.toEqual(
            Array.from(bytes.slice(0, 32)),
        );
    });

    it("evicts the least recently used past the count cap", async () => {
        const me = acct();
        for (let i = 0; i <= FAVOURITE_STILL_MAX_COUNT; i++) {
            await writeFavouriteStill(
                me,
                `https://k/${i}.webp`,
                "image/webp",
                plain(4),
                1,
                1,
                i,
            );
        }
        const urls = await listStoredStillUrls(me);
        expect(urls).toHaveLength(FAVOURITE_STILL_MAX_COUNT);
        expect(urls).not.toContain("https://k/0.webp");
        expect(urls).toContain(`https://k/${FAVOURITE_STILL_MAX_COUNT}.webp`);
    });

    it("deletes named stills and leaves the rest", async () => {
        const me = acct();
        await writeFavouriteStill(
            me,
            "https://k/a",
            "image/webp",
            plain(4),
            1,
            1,
            1,
        );
        await writeFavouriteStill(
            me,
            "https://k/b",
            "image/webp",
            plain(4),
            1,
            1,
            1,
        );
        await deleteFavouriteStills(me, ["https://k/a"]);
        expect(await listStoredStillUrls(me)).toEqual(["https://k/b"]);
    });

    it("sign-out drops the account's stills and its key", async () => {
        const me = acct();
        const other = acct();
        await writeFavouriteStill(
            me,
            "https://k/a",
            "image/webp",
            plain(4),
            1,
            1,
            1,
        );
        await writeFavouriteStill(
            other,
            "https://k/a",
            "image/webp",
            plain(4),
            1,
            1,
            1,
        );
        await deleteFavouriteStillCache(me);
        expect(await readFavouriteStills(me)).toEqual([]);
        expect(await listStoredStillUrls(other)).toEqual(["https://k/a"]);
        // The key is gone too: a fresh write makes a new one and still works.
        await writeFavouriteStill(
            me,
            "https://k/c",
            "image/webp",
            plain(4, 3),
            1,
            1,
            2,
        );
        const got = await readFavouriteStills(me);
        expect(got.map((g) => g.url)).toEqual(["https://k/c"]);
    });

    it("a corrupt record is a miss and is removed", async () => {
        const me = acct();
        await writeFavouriteStill(
            me,
            "https://k/good",
            "image/webp",
            plain(4),
            1,
            1,
            1,
        );
        await writeFavouriteStill(
            me,
            "https://k/bad",
            "image/webp",
            plain(4),
            1,
            1,
            1,
        );
        const db = await rawDb();
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction("stills", "readwrite");
            tx.objectStore("stills").put({
                key: `${me}\u0000https://k/bad`,
                account: me,
                iv: new Uint8Array(12),
                data: new Uint8Array(20).buffer,
                mime: "image/webp",
                width: 1,
                height: 1,
                used: 1,
                bytes: 20,
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
        db.close();
        const got = await readFavouriteStills(me);
        expect(got.map((g) => g.url)).toEqual(["https://k/good"]);
        expect(await listStoredStillUrls(me)).toEqual(["https://k/good"]);
    });
});

describe("favourite still store: sign-out race", () => {
    it("a write that finishes after sign-out stores nothing", async () => {
        const me = acct();
        const pending = writeFavouriteStill(
            me,
            "https://k/late",
            "image/webp",
            plain(4),
            1,
            1,
            1,
        );
        await deleteFavouriteStillCache(me);
        await pending;
        expect(await listStoredStillUrls(me)).toEqual([]);
        expect(await readFavouriteStills(me)).toEqual([]);
    });
});
