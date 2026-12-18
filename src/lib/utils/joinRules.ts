/**
 * Pure helpers for the restricted join rule (MSC3083, room v8+): the content
 * builder, the version-support predicate, and the "can I offer this option?"
 * state helper. SDK-free so they can be unit-tested. Mirrors roomEncryption.ts's
 * getEnableEncryptionState.
 */

/** join_rule value for a space-restricted room (MSC3083). */
import { t } from "$lib/i18n";
export const RESTRICTED_JOIN_RULE = "restricted";

/** allow-entry type granting join to members of a room (=== SDK RestrictedAllowType.RoomMembership). */
export const ROOM_MEMBERSHIP_ALLOW_TYPE = "m.room_membership";

/** One entry of a restricted join rule's `allow` list. */
export interface RestrictedAllowEntry {
    type: typeof ROOM_MEMBERSHIP_ALLOW_TYPE;
    room_id: string;
}

/** `m.room.join_rules` content shape (only the fields we write). */
export interface RestrictedJoinRuleContent {
    join_rule: typeof RESTRICTED_JOIN_RULE;
    allow: RestrictedAllowEntry[];
}

/**
 * Whether a room version supports restricted joins (MSC3083, v8+). Parses the
 * leading integer of the version string; a non-numeric / unstable version
 * (e.g. "org.matrix.msc3083") → false (conservative: show the disabled hint
 * rather than send a rule the server may reject).
 */
export function roomVersionSupportsRestricted(version: string): boolean {
    const match = /^(\d+)/.exec(version.trim());
    if (!match) return false;
    return parseInt(match[1], 10) >= 8;
}

/**
 * Build the `m.room.join_rules` content for a restricted rule granting join to
 * members of the given parent spaces. De-dupes and drops falsy ids, preserving
 * first-seen order. An empty result is still returned as `{ join_rule, allow: [] }`
 * for the caller/test to reject rather than send.
 */
export function buildRestrictedJoinRuleContent(
    parentSpaceIds: string[],
): RestrictedJoinRuleContent {
    const seen = new Set<string>();
    const allow: RestrictedAllowEntry[] = [];
    for (const id of parentSpaceIds) {
        if (!id || seen.has(id)) continue;
        seen.add(id);
        allow.push({ type: ROOM_MEMBERSHIP_ALLOW_TYPE, room_id: id });
    }
    return { join_rule: RESTRICTED_JOIN_RULE, allow };
}

export interface RestrictedJoinStateInput {
    roomVersion: string;
    /** Direct parent space ids (from getDirectParentSpaceIds). */
    parentSpaceIds: string[];
    /** Whether the user may edit room state at all (canEditState). */
    canEditState: boolean;
}
export interface RestrictedJoinState {
    /** True only when the restricted option can be selected & saved right now. */
    available: boolean;
    /** Empty when available; else the one-line disabled reason. */
    reason: string;
}

/**
 * Pure gate for whether/why the "space members can join" option is offered.
 * Reason precedence: not editable → available:false, reason:"" (the whole radio
 * group is already dimmed by canEditState); no parent space → "inside a space";
 * version unsupported → version reason; else available:true.
 */
export function getRestrictedJoinState(
    input: RestrictedJoinStateInput,
): RestrictedJoinState {
    if (!input.canEditState) return { available: false, reason: "" };
    if (input.parentSpaceIds.length === 0) {
        return {
            available: false,
            reason: t("joinRules.onlyAvailableForRoomsInsideA"),
        };
    }
    if (!roomVersionSupportsRestricted(input.roomVersion)) {
        return {
            available: false,
            reason: t("joinRules.thisRoomSVersionDoesnT"),
        };
    }
    return { available: true, reason: "" };
}

/** Join-rule and parent-space metadata needed to walk restricted access up a space hierarchy. */
export interface SpaceJoinAccess {
    joinRule: string;
    allowedSpaceIds: readonly string[];
    directParentIds: readonly string[];
}

/**
 * Collect the space IDs whose members should be granted restricted join access
 * when creating a child room or sub-space inside `targetSpaceId`. Walks up
 * through restricted/knock_restricted spaces via `allowedSpaceIds` and public
 * spaces via `directParentIds`, stopping at invite/knock spaces so private
 * categories never leak access to outer space members.
 */
export function collectAllowSpaceIds(
    targetSpaceId: string,
    getSpaceAccess: (spaceId: string) => SpaceJoinAccess | null,
    maxSpaces = 20,
): string[] {
    const seen = new Set([targetSpaceId]);
    const result = [targetSpaceId];
    const queue = [targetSpaceId];
    while (queue.length && result.length < maxSpaces) {
        const cur = queue.shift()!;
        const access = getSpaceAccess(cur);
        if (!access) continue;
        let ancestors: readonly string[];
        if (
            access.joinRule === "restricted" ||
            access.joinRule === "knock_restricted"
        ) {
            ancestors = access.allowedSpaceIds;
        } else if (access.joinRule === "public") {
            ancestors = access.directParentIds;
        } else {
            ancestors = [];
        }
        for (const id of ancestors) {
            if (!id || seen.has(id)) continue;
            seen.add(id);
            result.push(id);
            if (result.length >= maxSpaces) break;
            queue.push(id);
        }
    }
    return result;
}
