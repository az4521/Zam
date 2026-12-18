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

/**
 * Candidate spaces from `candidateSpaceIds` that may add `itemId` as a child
 * without creating duplicates, self-links, or (when `itemIsSpace`) space cycles.
 */
export function eligibleTargetSpaces(
    itemId: string,
    itemIsSpace: boolean,
    candidateSpaceIds: readonly string[],
    childIdsOf: (id: string) => readonly string[],
): string[] {
    const blocked = new Set<string>([itemId]);
    if (itemIsSpace) {
        const queue = [itemId];
        while (queue.length) {
            const cur = queue.shift()!;
            for (const c of childIdsOf(cur)) {
                if (blocked.has(c)) continue;
                blocked.add(c);
                queue.push(c);
            }
        }
    }
    return candidateSpaceIds.filter(
        (s) => !blocked.has(s) && !childIdsOf(s).includes(itemId),
    );
}

/**
 * True when a joined sub-space has no hierarchy response yet and no known local
 * children, so it should appear under Joined rather than Browse.
 */
export function isEmptyJoinedSubspace(
    joined: boolean,
    hasHierarchy: boolean,
    localChildCount: number,
): boolean {
    return joined && !hasHierarchy && localChildCount === 0;
}

export type SubspaceCategoryMode = "joined" | "browse";

export interface SubspaceShowsInContext {
    isJoined: (id: string) => boolean;
    hasHierarchy: (id: string) => boolean;
    localChildCount: (id: string) => number;
    joinedRoomCount: (id: string) => number;
    unjoinedRoomCount: (id: string) => number;
    nestedSpaceIds: (
        id: string,
        ancestors: readonly string[],
    ) => readonly string[];
}

/**
 * Decide whether a sub-space node should be shown in the `"joined"` or
 * `"browse"` category of the space room list.
 */
export function subspaceShowsIn(
    nodeId: string,
    mode: SubspaceCategoryMode,
    ancestors: readonly string[],
    ctx: SubspaceShowsInContext,
): boolean {
    if (ancestors.includes(nodeId)) return false;
    const joined = ctx.isJoined(nodeId);
    const hasHier = ctx.hasHierarchy(nodeId);
    const emptyJoined = isEmptyJoinedSubspace(
        joined,
        hasHier,
        ctx.localChildCount(nodeId),
    );
    if (mode === "browse" && !hasHier && !emptyJoined) return true;
    if (
        mode === "joined"
            ? ctx.joinedRoomCount(nodeId) > 0
            : ctx.unjoinedRoomCount(nodeId) > 0
    ) {
        return true;
    }
    const up = [...ancestors, nodeId];
    if (
        ctx
            .nestedSpaceIds(nodeId, ancestors)
            .some((c) => subspaceShowsIn(c, mode, up, ctx))
    ) {
        return true;
    }
    return (
        mode === "joined" &&
        joined &&
        (hasHier || emptyJoined) &&
        !subspaceShowsIn(nodeId, "browse", ancestors, ctx)
    );
}
