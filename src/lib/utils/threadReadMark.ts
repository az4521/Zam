/**
 * Whether a threaded read receipt may also settle the room's folded unread
 * count. The server's room count includes every thread's replies, so once the
 * main timeline and every other thread are read, the stale room count is
 * safe to suppress (see localRead.ts). Pure so the rule can be tested without
 * the SDK.
 */
export function shouldMarkRoomReadAfterThread(input: {
    /** The main timeline's newest notification event is covered by our receipt (or there is none). */
    mainRead: boolean;
    /** For each other thread in the room, whether its latest event is read (or it has none). */
    otherThreadsRead: boolean[];
}): boolean {
    return input.mainRead && input.otherThreadsRead.every(Boolean);
}
