import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { cryptoStoreExists } from "./cryptoStoreExists";
import { cryptoDbNames } from "./pendingCryptoWipe";

let seq = 0;

function uniquePrefix(): string {
    seq += 1;
    return `matrix-client:%40alice%3Aexample.org:DEV${seq}-${Date.now()}:crypto`;
}

function createDb(name: string, storeName?: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(name, 1);
        req.onupgradeneeded = () => {
            if (storeName) req.result.createObjectStore(storeName);
        };
        req.onsuccess = () => {
            req.result.close();
            resolve();
        };
        req.onerror = () => reject(req.error);
    });
}

describe("cryptoStoreExists", () => {
    it("returns false when the primary database does not exist and leaves no database behind", async () => {
        const prefix = uniquePrefix();
        const primaryDb = cryptoDbNames(prefix)[0];

        await expect(cryptoStoreExists(prefix)).resolves.toBe(false);

        const dbs = await indexedDB.databases();
        expect(dbs.some((d) => d.name === primaryDb)).toBe(false);
    });

    it("returns false and leaves no database behind when IDBFactory.databases is absent", async () => {
        const prefix = uniquePrefix();
        const primaryDb = cryptoDbNames(prefix)[0];
        const withoutList = {
            open: indexedDB.open.bind(indexedDB),
        } as unknown as IDBFactory;

        await expect(cryptoStoreExists(prefix, withoutList)).resolves.toBe(
            false,
        );

        const dbs = await indexedDB.databases();
        expect(dbs.some((d) => d.name === primaryDb)).toBe(false);
    });

    it("returns false when the primary database exists with 0 object stores", async () => {
        const prefix = uniquePrefix();
        const primaryDb = cryptoDbNames(prefix)[0];
        await createDb(primaryDb);

        await expect(cryptoStoreExists(prefix)).resolves.toBe(false);
    });

    it("returns true when the primary database exists with an object store", async () => {
        const prefix = uniquePrefix();
        const primaryDb = cryptoDbNames(prefix)[0];
        await createDb(primaryDb, "core");

        await expect(cryptoStoreExists(prefix)).resolves.toBe(true);
    });

    it("returns false when no IDBFactory is available", async () => {
        const prefix = uniquePrefix();
        await expect(cryptoStoreExists(prefix, null)).resolves.toBe(false);
    });
});
