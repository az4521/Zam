import { describe, expect, it, vi } from "vitest";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { IndexedDBStore } from "matrix-js-sdk";
import { guardMemberClears } from "./memberClearGuard";

const ROOM = "!room:example.org";

async function storeWithMembers() {
    vi.stubGlobal("IDBKeyRange", IDBKeyRange);
    const store = new IndexedDBStore({
        indexedDB: new IDBFactory() as never,
        dbName: "test",
    });
    await store.startup();
    await store.setOutOfBandMembers(ROOM, [
        {
            type: "m.room.member",
            room_id: ROOM,
            state_key: "@a:example.org",
            sender: "@a:example.org",
            event_id: "$a",
            origin_server_ts: 1,
            content: { membership: "join" },
        } as never,
    ]);
    const degraded = vi.fn();
    store.on("degraded", degraded);
    return { store, degraded };
}

const clearTwice = (store: IndexedDBStore) =>
    Promise.all([
        store.clearOutOfBandMembers(ROOM),
        store.clearOutOfBandMembers(ROOM),
    ]);

describe("guardMemberClears", () => {
    // If this fails after an SDK update, the guard may no longer be needed.
    it("is needed: the SDK drops its database on a second clear", async () => {
        const { store, degraded } = await storeWithMembers();
        await store.clearOutOfBandMembers(ROOM);
        await store.clearOutOfBandMembers(ROOM);
        expect(degraded).toHaveBeenCalled();
    });

    it("keeps the database when a room is cleared twice at once", async () => {
        const { store, degraded } = await storeWithMembers();
        guardMemberClears(store);
        await clearTwice(store);
        expect(degraded).not.toHaveBeenCalled();
        expect(await store.getOutOfBandMembers(ROOM)).toBeNull();
    });

    it("keeps clearing after one clear failed", async () => {
        const clear = vi
            .fn<(roomId: string) => Promise<void>>()
            .mockRejectedValueOnce(new Error("no"))
            .mockResolvedValue();
        const store = {
            getOutOfBandMembers: async () => [{}],
            clearOutOfBandMembers: clear,
        };
        guardMemberClears(store);
        await expect(store.clearOutOfBandMembers(ROOM)).rejects.toThrow("no");
        await store.clearOutOfBandMembers(ROOM);
        expect(clear).toHaveBeenCalledTimes(2);
    });
});
