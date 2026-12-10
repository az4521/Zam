// Pinned rooms: rooms the user pins to the space rail (GitHub issue #78).
//
// Synced as account data under `moe.crafty.pinned_rooms`, content
// `{ rooms: string[] }`, oldest pin first. Other clients ignore the type, so the
// list is only ever read and written by Zam. Account data is untrusted, so the
// parser keeps only well-formed, unique room ids and drops everything else.
//
// Ids that no longer name a joined room are kept in storage (a room can be
// rejoined later) and are only skipped when the rail is drawn.

export const PINNED_ROOMS_TYPE = "moe.crafty.pinned_rooms";

/** Upper bound on a room id's length, per the Matrix spec (255 bytes). */
const MAX_ROOM_ID_LENGTH = 255;

function isRoomIdLike(value: string): boolean {
    return (
        value.length > 1 &&
        value.length <= MAX_ROOM_ID_LENGTH &&
        value.startsWith("!") &&
        !/\s/.test(value)
    );
}

/** The pinned room ids from raw account data, in stored order. */
export function parsePinnedRooms(content: unknown): string[] {
    if (!content || typeof content !== "object" || Array.isArray(content))
        return [];
    const rooms = (content as { rooms?: unknown }).rooms;
    if (!Array.isArray(rooms)) return [];
    const out: string[] = [];
    const seen = new Set<string>();
    for (const value of rooms) {
        if (typeof value !== "string" || !isRoomIdLike(value)) continue;
        if (seen.has(value)) continue;
        seen.add(value);
        out.push(value);
    }
    return out;
}

export function isRoomPinned(
    pinned: readonly string[],
    roomId: string,
): boolean {
    return pinned.includes(roomId);
}

/** Pin the room if it is not pinned, unpin it if it is. A new pin goes last. */
export function togglePinned(
    pinned: readonly string[],
    roomId: string,
): string[] {
    return pinned.includes(roomId)
        ? pinned.filter((id) => id !== roomId)
        : [...pinned, roomId];
}

/** What the rail needs to know about a room id: null when we have no such room. */
export interface PinnableRoomInfo {
    joined: boolean;
    isSpace: boolean;
}

/**
 * The pinned ids that the rail should draw, in pin order. A room is drawn only
 * while we are joined to it and it is not a space: leaving a room, or an id
 * whose room we never had, is skipped silently and stays stored.
 */
export function railPinnedRoomIds(
    pinned: readonly string[],
    lookup: (roomId: string) => PinnableRoomInfo | null,
): string[] {
    return pinned.filter((id) => {
        const info = lookup(id);
        return info !== null && info.joined && !info.isSpace;
    });
}

/** Element-wise equality, used to skip publishing an unchanged list. */
export function samePinnedRooms(
    a: readonly string[],
    b: readonly string[],
): boolean {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    return a.every((id, i) => id === b[i]);
}
