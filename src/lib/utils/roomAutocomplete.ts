// The composer's "#room" autocomplete: which joined rooms match what was
// typed after "#", in what order, and the text a picked room inserts. Pure;
// MessageInput gathers the rooms from client.ts.

export interface RoomSuggestion {
    roomId: string;
    /** Display name. */
    name: string;
    /** Canonical alias ("#x:hs"), or null. */
    alias: string | null;
    /** Names of the joined spaces above it, outermost first. */
    path: string[];
    /** Inside the space the user is looking at (listed first). */
    inActiveSpace: boolean;
}

export const ROOM_SUGGESTION_LIMIT = 8;

/** How well `name` matches `q` (lower-cased): lower is better, -1 = no match. */
function nameScore(name: string, q: string): number {
    if (!q) return 0;
    const n = name.toLowerCase().replace(/^#+/, "");
    if (n.startsWith(q)) return 0;
    if (n.split(/[\s\-_.]+/).some((w) => w.startsWith(q))) return 1;
    if (n.includes(q)) return 2;
    return -1;
}

/**
 * Rooms matching `query`, best first: name prefix, then word start, then
 * substring, then alias. Ties keep rooms in the open space first, then the
 * input order.
 */
export function rankRoomSuggestions(
    query: string,
    rooms: readonly RoomSuggestion[],
    limit = ROOM_SUGGESTION_LIMIT,
): RoomSuggestion[] {
    const q = query.toLowerCase();
    const scored: { room: RoomSuggestion; score: number; index: number }[] = [];
    rooms.forEach((room, index) => {
        let score = nameScore(room.name, q);
        if (score === -1 && room.alias?.toLowerCase().includes(q)) score = 3;
        if (score === -1) return;
        scored.push({ room, score, index });
    });
    scored.sort(
        (a, b) =>
            a.score - b.score ||
            Number(b.room.inActiveSpace) - Number(a.room.inActiveSpace) ||
            a.index - b.index,
    );
    return scored.slice(0, limit).map((s) => s.room);
}

/**
 * The text after "#" that a picked room inserts: its name, or its alias when
 * another joined room shares that name (so the two links stay distinct).
 */
export function roomTokenLabel(
    room: RoomSuggestion,
    all: readonly RoomSuggestion[],
): string {
    const name = room.name.trim().replace(/^#+/, "");
    const aliasBody = room.alias ? room.alias.slice(1) : null;
    if (!name) return aliasBody ?? room.roomId;
    const lower = name.toLowerCase();
    const shared = all.some(
        (r) =>
            r.roomId !== room.roomId &&
            r.name.trim().replace(/^#+/, "").toLowerCase() === lower,
    );
    return shared && aliasBody ? aliasBody : name;
}
