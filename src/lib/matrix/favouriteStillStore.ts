// IndexedDB side of the favourite GIF still cache (rules in utils/favouriteStillRules.ts).
// Each still is encrypted with AES-GCM under a non-extractable key kept in the
// same database, one key per account. Encrypted favourites come from encrypted
// rooms, so their pixels are never on disk in the clear.
//
// Every call is best-effort: no WebCrypto or a failed read is a miss, and a
// failed write is dropped. The network copy is always there to fall back on.
import { openSharedDb } from "$lib/utils/sharedIdb";
import {
    FAVOURITE_STILL_MAX_BYTES,
    FAVOURITE_STILL_MAX_COUNT,
    stillEvictions,
} from "$lib/utils/favouriteStillRules";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import { SvelteMap } from "svelte/reactivity";

const DB_NAME = "zam-favourite-stills";
const STILLS = "stills";
const KEYS = "keys";
const IV_BYTES = 12;
/** Bumped on sign-out and teardown. A write that began before a bump must not
 *  store anything afterwards, or it would recreate a signed-out account's rows. */
let epoch = 0;

interface StillRow {
    key: string;
    account: string;
    iv: Uint8Array<ArrayBuffer>;
    data: ArrayBuffer;
    mime: string;
    width: number;
    height: number;
    used: number;
    bytes: number;
}

interface KeyRow {
    account: string;
    key: CryptoKey;
}

export interface StoredStill {
    url: string;
    mime: string;
    width: number;
    height: number;
    bytes: Uint8Array<ArrayBuffer>;
}

function openDb(): Promise<IDBDatabase> {
    return openSharedDb(DB_NAME, 2, (db) => {
        // Version 1 could keep a video's blank first frame: start those again.
        if (db.objectStoreNames.contains(STILLS)) db.deleteObjectStore(STILLS);
        db.createObjectStore(STILLS, { keyPath: "key" });
        if (!db.objectStoreNames.contains(KEYS)) {
            db.createObjectStore(KEYS, { keyPath: "account" });
        }
    });
}

// NUL never occurs in a Matrix id or an URL, so the account prefix is unambiguous.
const recordKey = (account: string, url: string) => `${account}\u0000${url}`;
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

function subtle(): SubtleCrypto | null {
    const s = globalThis.crypto?.subtle;
    return s ?? null;
}

/** The account's key. Created on first write only; a read never makes one. */
async function accountKey(
    db: IDBDatabase,
    account: string,
    create: boolean,
    startEpoch: number,
): Promise<CryptoKey | null> {
    const existing = (await request(
        db.transaction(KEYS, "readonly").objectStore(KEYS).get(account),
    )) as KeyRow | undefined;
    if (existing) return existing.key;
    const s = subtle();
    if (!create || !s) return null;
    const key = await s.generateKey(
        { name: "AES-GCM", length: 256 },
        false, // not extractable: the page can use it, never read it out
        ["encrypt", "decrypt"],
    );
    if (startEpoch !== epoch) return null;
    const tx = db.transaction(KEYS, "readwrite");
    tx.objectStore(KEYS).put({ account, key } satisfies KeyRow);
    await done(tx);
    return key;
}

function aad(key: string): BufferSource {
    return new TextEncoder().encode(key);
}

/** Every still stored for one account, decrypted. Undecryptable rows are dropped. */
export async function readFavouriteStills(
    account: string,
): Promise<StoredStill[]> {
    try {
        const db = await openDb();
        const rows = (await request(
            db
                .transaction(STILLS, "readonly")
                .objectStore(STILLS)
                .getAll(accountRange(account)),
        )) as StillRow[];
        if (!rows.length) return [];
        const key = await accountKey(db, account, false, epoch);
        const s = subtle();
        if (!key || !s) return [];
        const out: StoredStill[] = [];
        const bad: string[] = [];
        for (const row of rows) {
            try {
                const plain = await s.decrypt(
                    {
                        name: "AES-GCM",
                        iv: row.iv,
                        additionalData: aad(row.key),
                    },
                    key,
                    row.data,
                );
                out.push({
                    url: row.key.slice(account.length + 1),
                    mime: row.mime,
                    width: row.width,
                    height: row.height,
                    bytes: new Uint8Array(plain),
                });
            } catch {
                bad.push(row.key);
            }
        }
        if (bad.length) await deleteRows(db, bad);
        if (out.length) {
            await touchRows(
                db,
                out.map((s) => recordKey(account, s.url)),
                Date.now(),
            );
        }
        return out;
    } catch {
        return [];
    }
}

/** The URLs stored for one account, without decrypting anything. */
export async function listStoredStillUrls(account: string): Promise<string[]> {
    try {
        const db = await openDb();
        const keys = (await request(
            db
                .transaction(STILLS, "readonly")
                .objectStore(STILLS)
                .getAllKeys(accountRange(account)),
        )) as string[];
        return keys.map((k) => k.slice(account.length + 1));
    } catch {
        return [];
    }
}

/**
 * Encrypt and store one still, then evict the least recently used of this
 * account beyond the caps.
 */
export async function writeFavouriteStill(
    account: string,
    url: string,
    mime: string,
    bytes: Uint8Array<ArrayBuffer>,
    width: number,
    height: number,
    now: number,
): Promise<void> {
    try {
        const s = subtle();
        if (!s) return;
        const startEpoch = epoch;
        const db = await openDb();
        const key = await accountKey(db, account, true, startEpoch);
        if (!key) return;
        const id = recordKey(account, url);
        const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
        const data = await s.encrypt(
            { name: "AES-GCM", iv, additionalData: aad(id) },
            key,
            bytes,
        );
        // No await between this check and the transaction: a sign-out that
        // starts after it runs its own transaction later.
        if (startEpoch !== epoch) return;
        const tx = db.transaction(STILLS, "readwrite");
        tx.objectStore(STILLS).put({
            key: id,
            account,
            iv,
            data,
            mime,
            width,
            height,
            used: now,
            bytes: data.byteLength,
        } satisfies StillRow);
        await done(tx);
        await pruneAccount(db, account);
    } catch {
        // Quota, private mode or no WebCrypto: the cache is optional.
    }
}

async function pruneAccount(db: IDBDatabase, account: string): Promise<void> {
    const tx = db.transaction(STILLS, "readwrite");
    const store = tx.objectStore(STILLS);
    const rows = (await request(
        store.getAll(accountRange(account)),
    )) as StillRow[];
    for (const key of stillEvictions(
        rows.map((r) => ({ key: r.key, used: r.used, bytes: r.bytes })),
        FAVOURITE_STILL_MAX_COUNT,
        FAVOURITE_STILL_MAX_BYTES,
    )) {
        store.delete(key);
    }
    await done(tx);
}

/** Restamp the used time of stored rows that were read (eviction is least
 *  recently used, so reading a still counts as using it). */
async function touchRows(
    db: IDBDatabase,
    keys: string[],
    now: number,
): Promise<void> {
    const tx = db.transaction(STILLS, "readwrite");
    const store = tx.objectStore(STILLS);
    for (const k of keys) {
        const get = store.get(k);
        get.onsuccess = () => {
            if (get.result) store.put({ ...get.result, used: now });
        };
    }
    await done(tx);
}

async function deleteRows(db: IDBDatabase, keys: string[]): Promise<void> {
    const tx = db.transaction(STILLS, "readwrite");
    for (const k of keys) tx.objectStore(STILLS).delete(k);
    await done(tx);
}

/** Drop the stills of favourites that are gone (or the named ones). */
export async function deleteFavouriteStills(
    account: string,
    urls: readonly string[],
): Promise<void> {
    if (!urls.length) return;
    try {
        const db = await openDb();
        await deleteRows(
            db,
            urls.map((u) => recordKey(account, u)),
        );
    } catch {
        // ignore
    }
}

/** Forget every still and the key of one account (sign-out, removing it). */
export async function deleteFavouriteStillCache(
    account: string,
): Promise<void> {
    epoch++;
    try {
        const db = await openDb();
        const tx = db.transaction([STILLS, KEYS], "readwrite");
        tx.objectStore(STILLS).delete(accountRange(account));
        tx.objectStore(KEYS).delete(account);
        await done(tx);
    } catch {
        // ignore
    }
}

// --- Views for the picker ---------------------------------------------------

/** A stored still as the picker shows it: an object URL it owns. */
export interface StillView {
    src: string;
    width: number;
    height: number;
}

/** The current account's stills, by favourite url. Object URLs are revoked
 *  when a still is forgotten and on session teardown, never while it is absent
 *  from this map (a tile only shows what is in here). */
export const favouriteStillViews = new SvelteMap<string, StillView>();

let viewsAccount: string | null = null;
let viewsLoad: Promise<void> | null = null;

/** Load the account's stills into the views, once per account. */
export function loadFavouriteStillViews(account: string): Promise<void> {
    if (viewsAccount === account && viewsLoad) return viewsLoad;
    if (viewsAccount !== account) forgetAllViews();
    viewsAccount = account;
    viewsLoad = readFavouriteStills(account).then((stills) => {
        if (viewsAccount !== account) return;
        for (const s of stills) {
            if (favouriteStillViews.has(s.url)) continue;
            const blob = new Blob([s.bytes], { type: s.mime });
            favouriteStillViews.set(s.url, {
                src: URL.createObjectURL(blob),
                width: s.width,
                height: s.height,
            });
        }
    });
    return viewsLoad;
}

/** Put a freshly captured still into the views and store it. */
export function rememberFavouriteStill(
    account: string,
    url: string,
    mime: string,
    bytes: Uint8Array<ArrayBuffer>,
    width: number,
    height: number,
): void {
    if (favouriteStillViews.has(url)) return;
    const blob = new Blob([bytes], { type: mime });
    favouriteStillViews.set(url, {
        src: URL.createObjectURL(blob),
        width,
        height,
    });
    void writeFavouriteStill(
        account,
        url,
        mime,
        bytes,
        width,
        height,
        Date.now(),
    );
}

/** Drop the views and stored stills of favourites that are gone. */
export function forgetFavouriteStills(
    account: string,
    urls: readonly string[],
): void {
    for (const url of urls) {
        const view = favouriteStillViews.get(url);
        if (view) URL.revokeObjectURL(view.src);
        favouriteStillViews.delete(url);
    }
    void deleteFavouriteStills(account, urls);
}

function forgetAllViews(): void {
    for (const view of favouriteStillViews.values()) {
        URL.revokeObjectURL(view.src);
    }
    favouriteStillViews.clear();
    viewsLoad = null;
}

onSessionTeardown(() => {
    epoch++;
    forgetAllViews();
    viewsAccount = null;
});
