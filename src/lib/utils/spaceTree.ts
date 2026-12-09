// Pure helpers for the joined-space graph: which joined spaces sit under another
// joined space (shown as categories in the room list, not on the space rail),
// and which top-level space a nested one belongs to. No SDK imports.

/**
 * Joined spaces reachable as a descendant of a top-level joined space. A
 * top-level space is one no other joined space lists as a child. Spaces that
 * only parent each other in a cycle have no top-level ancestor and are NOT
 * reported as nested, so they stay reachable from the rail.
 */
export function nestedSpaceIds(
    joinedSpaceIds: readonly string[],
    childIdsOf: (id: string) => readonly string[],
): Set<string> {
    const joined = new Set(joinedSpaceIds);
    const hasParent = new Set<string>();
    for (const id of joined) {
        for (const c of childIdsOf(id)) {
            if (c !== id && joined.has(c)) hasParent.add(c);
        }
    }
    const nested = new Set<string>();
    const queue = [...joined].filter((id) => !hasParent.has(id));
    const visited = new Set(queue);
    while (queue.length) {
        const id = queue.shift()!;
        for (const c of childIdsOf(id)) {
            if (!joined.has(c) || visited.has(c)) continue;
            visited.add(c);
            nested.add(c);
            queue.push(c);
        }
    }
    return nested;
}

/**
 * The top-level ancestor of `spaceId` (itself when it is not nested), walking
 * up through joined parents. Null when no top-level ancestor is reachable.
 */
export function topLevelSpaceOf(
    spaceId: string,
    parentsOf: (id: string) => readonly string[],
    nested: ReadonlySet<string>,
): string | null {
    const queue = [spaceId];
    const seen = new Set(queue);
    while (queue.length) {
        const id = queue.shift()!;
        if (!nested.has(id)) return id;
        for (const p of parentsOf(id)) {
            if (seen.has(p)) continue;
            seen.add(p);
            queue.push(p);
        }
    }
    return null;
}

/**
 * Child id → the joined spaces that list it, in `spaceIds` order. Built once
 * so a whole list of rooms can be walked without rescanning every space.
 */
export function parentSpaceMap(
    spaceIds: readonly string[],
    childIdsOf: (id: string) => readonly string[],
): Map<string, string[]> {
    const map = new Map<string, string[]>();
    for (const space of spaceIds) {
        for (const child of childIdsOf(space)) {
            if (child === space) continue;
            const list = map.get(child);
            if (list) {
                if (!list.includes(space)) list.push(space);
            } else map.set(child, [space]);
        }
    }
    return map;
}

/**
 * The chain of joined spaces above `roomId`, outermost first ("Space >
 * Sub-space" for a room in a sub-space). Follows the first parent at each
 * step; stops at a cycle or after `maxDepth` spaces. Empty when the room is
 * in no joined space.
 */
export function spacePathIds(
    roomId: string,
    parentsOf: (id: string) => readonly string[] | undefined,
    maxDepth = 5,
): string[] {
    const path: string[] = [];
    const seen = new Set([roomId]);
    let current = roomId;
    while (path.length < maxDepth) {
        const next = (parentsOf(current) ?? []).find((p) => !seen.has(p));
        if (!next) break;
        seen.add(next);
        path.unshift(next);
        current = next;
    }
    return path;
}
