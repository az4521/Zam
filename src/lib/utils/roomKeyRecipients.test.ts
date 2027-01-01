import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory, IDBKeyRange as FakeKeyRange } from "fake-indexeddb";
import {
    clearRoomKeyRecipients,
    loadRoomKeyRecipients,
    MAX_RECORDS,
    megolmMessageIndex,
    saveRoomKeyRecipients,
} from "./roomKeyRecipients";
import { openSharedDb } from "./sharedIdb";

const message = (...bytes: number[]) =>
    btoa(String.fromCharCode(3, 8, ...bytes, 0x12, 0x10, 1, 2, 3, 4, 5, 6, 7));

describe("megolmMessageIndex", () => {
    it("reads the index of a message", () => {
        expect(megolmMessageIndex(message(0))).toBe(0);
        expect(megolmMessageIndex(message(5))).toBe(5);
        expect(megolmMessageIndex(message(0xac, 0x02))).toBe(300);
    });

    it("reads nothing from other text", () => {
        expect(megolmMessageIndex(undefined)).toBeNull();
        expect(megolmMessageIndex("")).toBeNull();
        expect(megolmMessageIndex("not base64!")).toBeNull();
        expect(megolmMessageIndex(btoa("\x04\x08\x00abcdef"))).toBeNull();
    });
});

describe("recipient records", () => {
    const DAY = 24 * 60 * 60_000;
    const at = 1_000 * DAY;
    const record = { roomId: "!r", at, users: ["@a:x", "@b:x"] };

    beforeEach(() => {
        globalThis.indexedDB = new IDBFactory();
        globalThis.IDBKeyRange = FakeKeyRange;
    });

    it("keeps the first record of a key", async () => {
        await saveRoomKeyRecipients("@a:x", "S1", record);
        await saveRoomKeyRecipients("@a:x", "S1", {
            ...record,
            users: ["@a:x", "@late:x"],
        });
        expect(await loadRoomKeyRecipients("@a:x", "S1")).toEqual(record);
    });

    it("drops old records and leaves other accounts alone", async () => {
        const old = { ...record, at: at - 61 * DAY };
        await saveRoomKeyRecipients("@a:x", "OLD", old);
        await saveRoomKeyRecipients("@b:x", "OLD", old);
        await saveRoomKeyRecipients("@a:x", "S1", record);
        expect(await loadRoomKeyRecipients("@a:x", "OLD")).toBeNull();
        expect(await loadRoomKeyRecipients("@b:x", "OLD")).toEqual(old);
    });

    it("drops the oldest only past the limit", async () => {
        const save = (i: number) =>
            saveRoomKeyRecipients("@a:x", `S${i}`, { ...record, at: at + i });
        await save(0);
        // One transaction for the bulk: a save reads every record.
        const db = await openSharedDb("zam-room-key-recipients", 1, () => {});
        const tx = db.transaction("keys", "readwrite");
        for (let i = 1; i < MAX_RECORDS - 2; i++)
            tx.objectStore("keys").put({ ...record, at: at + i }, [
                "@a:x",
                `S${i}`,
            ]);
        await new Promise((resolve) => (tx.oncomplete = resolve));
        await save(MAX_RECORDS - 2);
        await save(MAX_RECORDS - 1);
        expect(await loadRoomKeyRecipients("@a:x", "S0")).not.toBeNull();
        await saveRoomKeyRecipients("@a:x", "NEW", {
            ...record,
            at: at + MAX_RECORDS,
        });
        expect(await loadRoomKeyRecipients("@a:x", "S0")).toBeNull();
        expect(await loadRoomKeyRecipients("@a:x", "S1")).not.toBeNull();
        expect(await loadRoomKeyRecipients("@a:x", "NEW")).not.toBeNull();
    });

    it("clears one account", async () => {
        await saveRoomKeyRecipients("@a:x", "S1", record);
        await saveRoomKeyRecipients("@b:x", "S2", record);
        await clearRoomKeyRecipients("@a:x");
        expect(await loadRoomKeyRecipients("@a:x", "S1")).toBeNull();
        expect(await loadRoomKeyRecipients("@b:x", "S2")).toEqual(record);
    });
});
