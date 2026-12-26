// Who each of this session's own room keys was shared with when it was made.
//
// The engine keeps that only for the key a room uses right now, and keyBackfill
// needs it for older keys too. A record is written when the first message of a
// new key is encrypted, from this session's own view of the room, and it is
// never changed afterwards.

import { openSharedDb } from "./sharedIdb";

const DB_NAME = "zam-room-key-recipients";
const STORE = "keys";

/** Older records are dropped: by then the key is out of use for long. */
const MAX_AGE_MS = 60 * 24 * 60 * 60_000;
export const MAX_RECORDS = 500;

export interface RoomKeyRecipients {
    roomId: string;
    /** When the key was made, by this device's clock. */
    at: number;
    /** The user ids it was shared with. */
    users: string[];
}

function openDb(): Promise<IDBDatabase> {
    return openSharedDb(DB_NAME, 1, (db) => {
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    });
}

const recordKey = (userId: string, sessionId: string) => [userId, sessionId];

/** Every record of one account. */
const accountRange = (userId: string) =>
    IDBKeyRange.bound([userId], [userId, []]);

/**
 * The index of a megolm message within its key, or null when the ciphertext is
 * not one. A megolm message is a version byte (3), then the index as protobuf
 * field 1 (tag 0x08, a varint).
 */
export function megolmMessageIndex(ciphertext: unknown): number | null {
    if (typeof ciphertext !== "string") return null;
    let head: string;
    try {
        head = atob(ciphertext.slice(0, 12));
    } catch {
        return null;
    }
    if (head.charCodeAt(0) !== 3 || head.charCodeAt(1) !== 8) return null;
    let index = 0;
    for (let i = 0; i < 5; i++) {
        const byte = head.charCodeAt(2 + i);
        if (Number.isNaN(byte)) return null;
        index += (byte & 0x7f) * 2 ** (7 * i);
        if (byte < 0x80) return index;
    }
    return null;
}

/** Store a new key's recipients. A key that already has a record keeps it. */
export async function saveRoomKeyRecipients(
    userId: string,
    sessionId: string,
    record: RoomKeyRecipients,
): Promise<void> {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        const kept: { key: IDBValidKey; at: number }[] = [];
        const cursorReq = store.openCursor(accountRange(userId));
        cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (cursor) {
                const { at } = cursor.value as RoomKeyRecipients;
                if (record.at - at > MAX_AGE_MS) cursor.delete();
                else kept.push({ key: cursor.primaryKey, at });
                cursor.continue();
                return;
            }
            kept.sort((a, b) => a.at - b.at);
            // At least 0: a negative end would count from the back.
            const excess = Math.max(0, kept.length - MAX_RECORDS + 1);
            for (const old of kept.slice(0, excess)) store.delete(old.key);
            const key = recordKey(userId, sessionId);
            const existing = store.get(key);
            existing.onsuccess = () => {
                if (existing.result === undefined) store.put(record, key);
            };
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

/** The record of one key, or null when there is none. */
export async function loadRoomKeyRecipients(
    userId: string,
    sessionId: string,
): Promise<RoomKeyRecipients | null> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const req = db
            .transaction(STORE)
            .objectStore(STORE)
            .get(recordKey(userId, sessionId));
        req.onsuccess = () =>
            resolve((req.result as RoomKeyRecipients | undefined) ?? null);
        req.onerror = () => reject(req.error);
    });
}

/** Forget an account that leaves this device. Never throws. */
export async function clearRoomKeyRecipients(userId: string): Promise<void> {
    if (typeof indexedDB === "undefined") return;
    try {
        const db = await openDb();
        db.transaction(STORE, "readwrite")
            .objectStore(STORE)
            .delete(accountRange(userId));
    } catch (e) {
        console.warn("[key-backfill] couldn't clear the recipient records", e);
    }
}
