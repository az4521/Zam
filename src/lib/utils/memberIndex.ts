// Lookups over a room's joined members for the composer, which asks for every
// `@word` of the draft on each key. Everything is lowercased once, up front.

export interface MemberIndex<M> {
    /** Whether `name` is part of a user id or somebody's whole display name. */
    names(name: string): boolean;
    /** The first `limit` members, in order, with `query` in their id or display
     *  name. `exceptId` is left out. */
    search(query: string, limit: number, exceptId: string | null): M[];
}

export function createMemberIndex<
    M extends { userId: string; rawDisplayName?: string },
>(members: readonly M[]): MemberIndex<M> {
    const ids = members.map((m) => m.userId.toLowerCase());
    const displayNames = members.map((m) =>
        (m.rawDisplayName ?? "").toLowerCase(),
    );
    // One string to search. A typed token holds no line break, so a match
    // cannot run from one id into the next.
    const allIds = ids.join("\n");
    const displayNameSet = new Set(displayNames);
    return {
        names(name) {
            if (members.length === 0) return false;
            const wanted = name.toLowerCase();
            return allIds.includes(wanted) || displayNameSet.has(wanted);
        },
        search(query, limit, exceptId) {
            const wanted = query.toLowerCase();
            const found: M[] = [];
            for (let i = 0; i < members.length && found.length < limit; i++) {
                if (members[i].userId === exceptId) continue;
                if (ids[i].includes(wanted) || displayNames[i].includes(wanted))
                    found.push(members[i]);
            }
            return found;
        },
    };
}
