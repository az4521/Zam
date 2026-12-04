import { cryptoDbNames } from "./pendingCryptoWipe";

/**
 * True when the primary rust-crypto IndexedDB store for `prefix` already
 * exists and has at least one object store. Never creates an empty database.
 * Headless push decrypt must bail out if the store is missing so it never
 * mints a fresh identity keypair over a missing/uninitialized account store.
 */
export async function cryptoStoreExists(
    prefix: string,
    idb?: IDBFactory | null,
): Promise<boolean> {
    const factory =
        idb === undefined
            ? typeof indexedDB !== "undefined"
                ? indexedDB
                : null
            : idb;
    if (!factory) return false;
    const primaryDb = cryptoDbNames(prefix)[0];

    if (typeof factory.databases === "function") {
        try {
            const list = await factory.databases();
            if (
                Array.isArray(list) &&
                !list.some((db) => db.name === primaryDb)
            ) {
                return false;
            }
        } catch {
            // Fall through to the versionless open probe when databases() fails.
        }
    }

    return await new Promise<boolean>((resolve) => {
        try {
            const req = factory.open(primaryDb);
            req.onupgradeneeded = (e) => {
                if (e.oldVersion === 0) {
                    req.transaction?.abort();
                }
            };
            req.onsuccess = () => {
                const db = req.result;
                const hasStores = db.objectStoreNames.length > 0;
                db.close();
                resolve(hasStores);
            };
            req.onerror = () => resolve(false);
            req.onblocked = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}
