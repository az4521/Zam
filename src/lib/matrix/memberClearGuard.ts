/** The part of the SDK's store this touches. */
interface MemberStore {
    getOutOfBandMembers(roomId: string): Promise<unknown[] | null>;
    clearOutOfBandMembers(roomId: string): Promise<void>;
}

/**
 * Keep the saved sync when a room's stored members are cleared twice.
 *
 * The SDK's IndexedDB backend builds the range to delete from the keys it
 * finds, so clearing a room with no stored members throws, and the store
 * answers any failure by deleting the whole saved sync and keeping the session
 * in memory. The next start is then a full sync. Checking first is not enough:
 * two clears of one room at once (its cached and its live Room object, or the
 * SDK's own clear when a room is left) can both see the stored copy. So clears
 * run one at a time, and only for a room that still has one.
 *
 * Found and first fixed in Zami by leonsilicon (GPL-3.0-or-later):
 * https://github.com/leonsilicon/Zami
 */
export function guardMemberClears(store: MemberStore): void {
    const clear = store.clearOutOfBandMembers.bind(store);
    let queue: Promise<void> = Promise.resolve();
    store.clearOutOfBandMembers = (roomId) => {
        const cleared = queue.then(async () => {
            if (await store.getOutOfBandMembers(roomId)) await clear(roomId);
        });
        queue = cleared.catch(() => {});
        return cleared;
    };
}
