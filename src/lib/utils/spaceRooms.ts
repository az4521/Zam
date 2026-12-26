// Which rooms sit under a space, including those we only know of through a
// sub-space we have not joined. No SDK imports.

export interface SpaceRoomsLookup {
    /** Whether we are joined to this space. */
    isJoinedSpace: (id: string) => boolean;
    /** Child ids from the space's own m.space.child state (rooms and spaces). */
    childIdsOf: (id: string) => readonly string[];
    /** The space's last /hierarchy listing, when one has been read. */
    listingOf: (
        id: string,
    ) => readonly { roomId: string; isSpace?: boolean }[] | undefined;
}

/**
 * The child ids of `spaceId`, plus those of every sub-space under it that we
 * are NOT in. We hold no child state for such a space, so its rooms come from
 * its /hierarchy listing; without them a room joined there would look like it
 * is in no space at all. Joined sub-spaces are listed but not walked into:
 * they answer for themselves. Cycle-safe, each id once.
 */
export function spaceRoomIds(
    spaceId: string,
    lookup: SpaceRoomsLookup,
): string[] {
    const out = new Set<string>();
    const visited = new Set<string>();
    const walk = (id: string) => {
        if (visited.has(id)) return;
        visited.add(id);
        for (const child of lookup.childIdsOf(id)) out.add(child);
        const listing = lookup.listingOf(id) ?? [];
        if (!lookup.isJoinedSpace(id))
            for (const entry of listing) out.add(entry.roomId);
        for (const entry of listing)
            if (entry.isSpace && !lookup.isJoinedSpace(entry.roomId))
                walk(entry.roomId);
    };
    walk(spaceId);
    return [...out];
}
