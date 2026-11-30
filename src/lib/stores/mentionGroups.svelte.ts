/**
 * Cached mention groups per room. getMentionGroups walks the room's parent
 * spaces, and it is read for every rendered message and every composer token,
 * so the merged result is memoized per room. The cache is dropped whenever
 * roomsTick moves (every completed sync bumps it, and so do mention-group and
 * space state changes) or the client changes, so a read never serves a stale
 * merge. Plain Maps, not $state: reactivity comes from reading roomsTick here.
 */
import { getMentionGroups } from "$lib/matrix/client";
import { readOwner } from "$lib/matrix/runtime";
import type { MentionGroup } from "$lib/utils/mentionGroups";
import { roomsState } from "$lib/stores/rooms.svelte";

let cacheTick = -1;
let cacheGeneration = -1;
const groupCache = new Map<string, MentionGroup[]>();
const handleCache = new Map<string, string[]>();

/** Drop the caches when the tick or the client generation has moved on. */
function syncCache(): void {
    const tick = roomsState.roomsTick;
    const generation = readOwner().generation;
    if (tick === cacheTick && generation === cacheGeneration) return;
    cacheTick = tick;
    cacheGeneration = generation;
    groupCache.clear();
    handleCache.clear();
}

/**
 * The mention groups that apply in a room (its own, then its parent spaces').
 * The returned array is shared between callers: do not mutate it.
 */
export function mentionGroupsFor(roomId: string): MentionGroup[] {
    syncCache();
    let groups = groupCache.get(roomId);
    if (!groups) {
        groups = getMentionGroups(roomId);
        groupCache.set(roomId, groups);
    }
    return groups;
}

/** The handles of `mentionGroupsFor(roomId)`, in the same order. Shared, do not mutate. */
export function mentionGroupHandlesFor(roomId: string): string[] {
    syncCache();
    let handles = handleCache.get(roomId);
    if (!handles) {
        handles = mentionGroupsFor(roomId).map((g) => g.handle);
        handleCache.set(roomId, handles);
    }
    return handles;
}
