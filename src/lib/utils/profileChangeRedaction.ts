/**
 * Pure selection and confirmation rules for redacting superseded `m.room.member`
 * state events after the user changes their avatar, global display name, or
 * per-room/space nickname.
 */

export interface OwnMemberSnapshot {
    roomId: string;
    eventId: string;
    sender: string;
    membership: string;
    avatarUrl?: string | null;
    displayName?: string | null;
    redacted: boolean;
    canSendRedaction: boolean;
}

export type ProfileChange =
    | { kind: "avatar"; next: string | null }
    | { kind: "displayname"; next: string | null };

/**
 * Pick the rooms whose current own `m.room.member` event will be superseded
 * by `change`, returning `Map<roomId, oldEventId>`. Only joined, non-redacted
 * events authored by `ownUserId` that actually had a different non-empty value
 * and can be redacted by `ownUserId` are included.
 */
export function selectSupersededMemberCandidates(
    rooms: readonly OwnMemberSnapshot[],
    ownUserId: string,
    change: ProfileChange,
): Map<string, string> {
    const candidates = new Map<string, string>();
    if (!ownUserId) return candidates;
    const normalizedNext = change.next || null;
    for (const room of rooms) {
        if (
            room.membership !== "join" ||
            room.sender !== ownUserId ||
            room.redacted ||
            !room.canSendRedaction ||
            !room.eventId
        ) {
            continue;
        }
        const prev =
            change.kind === "avatar"
                ? room.avatarUrl || null
                : room.displayName || null;
        if (!prev || prev === normalizedNext) continue;
        candidates.set(room.roomId, room.eventId);
    }
    return candidates;
}

/**
 * Decide whether an incoming room state event confirms that a pending old
 * `m.room.member` event has been replaced and can now be redacted. Returns the
 * `oldEventId` to redact, or `null` when it does not apply or matches the
 * candidate itself (never redact the current state event).
 */
export function shouldRedactReplacedMember(
    pendingOldEventId: string | undefined,
    incoming: {
        type: string;
        stateKey?: string | null;
        eventId?: string | null;
        membership?: string | null;
    },
    ownUserId: string,
): string | null {
    if (!pendingOldEventId || !ownUserId) return null;
    if (incoming.type !== "m.room.member") return null;
    if (incoming.stateKey !== ownUserId) return null;
    if (incoming.membership !== "join") return null;
    if (!incoming.eventId || incoming.eventId === pendingOldEventId)
        return null;
    return pendingOldEventId;
}
