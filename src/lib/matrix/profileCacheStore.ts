// IndexedDB side of the extended-profile cache (rules in utils/profileCache.ts).
// One record per (account, user), so each account's cache is separate and
// sign-out can drop exactly one account's records.
//
// Every call is best-effort: a failed read is a miss and a failed write is
// dropped, because the network copy is always there to fall back on.
import { openSharedDb } from "$lib/utils/sharedIdb";
import {
    asStoredProfile,
    evictionOrder,
    PROFILE_CACHE_MAX_USERS,
} from "$lib/utils/profileCache";
import type { ExtendedProfile } from "$lib/utils/extendedProfile";

const DB_NAME = "zam-profile-cache";
const STORE = "profiles";

export interface StoredProfileRecord {
    profile: ExtendedProfile;
    /** When the server last answered with this profile. */
    fetched: number;
    /** When it was last opened (drives eviction). */
    used: number;
}

interface Row extends StoredProfileRecord {
    key: string;
}

function openDb(): Promise<IDBDatabase> {
    return openSharedDb(DB_NAME, 1, (db) => {
        if (!db.objectStoreNames.contains(STORE)) {
            db.createObjectStore(STORE, { keyPath: "key" });
        }
    });
}

// NUL never occurs in a Matrix id, so the account prefix is unambiguous.
const recordKey = (account: string, user: string) => `${account}\u0000${user}`;
const accountRange = (account: string) =>
    IDBKeyRange.bound(`${account}\u0000`, `${account}\u0001`, false, true);

function request<T>(req: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

function done(tx: IDBTransaction): Promise<void> {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

/** The stored profile for one user of one account, or null. */
export async function readProfileRecord(
    account: string,
    user: string,
): Promise<StoredProfileRecord | null> {
    try {
        const db = await openDb();
        const tx = db.transaction(STORE, "readonly");
        const row = (await request(
            tx.objectStore(STORE).get(recordKey(account, user)),
        )) as Row | undefined;
        const profile = asStoredProfile(row?.profile);
        if (!row || !profile) return null;
        return { profile, fetched: row.fetched, used: row.used };
    } catch {
        return null;
    }
}

/**
 * Store a profile, then evict the least recently used users of this account
 * beyond the cap.
 */
export async function writeProfileRecord(
    account: string,
    user: string,
    profile: ExtendedProfile,
    now: number,
): Promise<void> {
    try {
        const db = await openDb();
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put({
            key: recordKey(account, user),
            profile,
            fetched: now,
            used: now,
        } satisfies Row);
        await done(tx);
        await pruneAccount(db, account);
    } catch {
        // Quota or private mode: the cache is optional.
    }
}

async function pruneAccount(db: IDBDatabase, account: string): Promise<void> {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const rows = (await request(store.getAll(accountRange(account)))) as Row[];
    for (const key of evictionOrder(
        rows.map((r) => ({ key: r.key, used: r.used })),
        PROFILE_CACHE_MAX_USERS,
    )) {
        store.delete(key);
    }
    await done(tx);
}

/** Restamp a record as recently used. A missing record is left missing. */
export async function touchProfileRecord(
    account: string,
    user: string,
    now: number,
): Promise<void> {
    try {
        const db = await openDb();
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        const row = (await request(store.get(recordKey(account, user)))) as
            Row | undefined;
        if (row) store.put({ ...row, used: now });
        await done(tx);
    } catch {
        // ignore
    }
}

/** Drop one user's record, e.g. when it is too large to keep. */
export async function deleteProfileRecord(
    account: string,
    user: string,
): Promise<void> {
    try {
        const db = await openDb();
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(recordKey(account, user));
        await done(tx);
    } catch {
        // ignore
    }
}

/** Forget every cached profile of one account (sign-out, removing it). */
export async function deleteProfileCache(account: string): Promise<void> {
    try {
        const db = await openDb();
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(accountRange(account));
        await done(tx);
    } catch {
        // ignore
    }
}
