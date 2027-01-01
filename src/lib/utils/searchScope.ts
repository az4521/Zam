// Which rooms a message search covers, resolved from the space graph. Pure: the
// caller injects the lookups, so the walk can be unit-tested without the SDK.
import { collectSpaceDescendantRoomIds } from "./spaceDescendants";
import { spacePathIds } from "./spaceTree";

/** This room, its space, or every joined room. */
export type SearchScope = "room" | "space" | "all";

/** The scopes to offer, narrowest first. */
export function availableScopes(
    hasRoom: boolean,
    hasSpace: boolean,
): SearchScope[] {
    const out: SearchScope[] = [];
    if (hasRoom) out.push("room");
    if (hasSpace) out.push("space");
    out.push("all");
    return out;
}

/** The chosen scope, or the narrowest other one when it no longer applies. */
export function resolveActiveScope(
    chosen: SearchScope,
    hasRoom: boolean,
    hasSpace: boolean,
): SearchScope {
    const scopes = availableScopes(hasRoom, hasSpace);
    if (scopes.includes(chosen)) return chosen;
    return hasRoom ? "room" : "all";
}

export interface SpaceSearchInput {
    /** Joined spaces whose m.space.child list names the current room directly. */
    directParentIds: readonly string[];
    /** The space the user is viewing (roomsState.activeSpaceId), or null. */
    activeSpaceId: string | null;
    /** Joined parents of a space, for walking up from the active space. */
    parentsOf: (id: string) => readonly string[] | undefined;
    /** Joined, non-space rooms that a space lists directly. */
    getRoomIdsInSpace: (spaceId: string) => string[];
    /** Joined sub-spaces a space lists directly. */
    getSubspaceIds: (spaceId: string) => string[];
}

export interface SpaceSearchScope {
    /** The space the search is anchored on: the room's direct parent. */
    spaceId: string;
    /** Every joined room in that space and in its nested sub-spaces. */
    roomIds: string[];
}

/**
 * The "This space" search scope for a room: the room's direct parent space
 * (preferring one on the path of the space the user is viewing, otherwise the
 * first listed) and every joined room below it, recursively. Rooms of the
 * parent's own parents are never included. Null when the room is in no space
 * (Home, DMs), in which case the space scope does not apply.
 */
export function resolveSpaceSearchScope(
    input: SpaceSearchInput,
): SpaceSearchScope | null {
    const parents = input.directParentIds;
    if (parents.length === 0) return null;

    const onActivePath = new Set<string>();
    if (input.activeSpaceId) {
        onActivePath.add(input.activeSpaceId);
        for (const id of spacePathIds(input.activeSpaceId, input.parentsOf)) {
            onActivePath.add(id);
        }
    }
    const spaceId = parents.find((p) => onActivePath.has(p)) ?? parents[0];

    return {
        spaceId,
        roomIds: collectSpaceDescendantRoomIds(
            spaceId,
            input.getRoomIdsInSpace,
            input.getSubspaceIds,
        ),
    };
}

/**
 * The search scope for a space picked directly (the space overview's Search
 * button), not derived from a room: the space itself and every joined room
 * below it, recursively. Pure, like resolveSpaceSearchScope.
 */
export function resolveSpaceSearchRooms(
    spaceId: string,
    getRoomIdsInSpace: (spaceId: string) => string[],
    getSubspaceIds: (spaceId: string) => string[],
): SpaceSearchScope {
    return {
        spaceId,
        roomIds: collectSpaceDescendantRoomIds(
            spaceId,
            getRoomIdsInSpace,
            getSubspaceIds,
        ),
    };
}
