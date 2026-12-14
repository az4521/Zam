// Who a message in an encrypted room is encrypted for, from the room's
// /members answer: the same rule as the SDK's getEncryptionTargetMembers.
// Used by the hidden push page (pushReplyHeadless.ts), so no app imports.

export interface MemberEvent {
    state_key?: unknown;
    content?: { membership?: unknown };
}

/**
 * Joined members, plus invited ones unless history is visible only from
 * joining (they could not read the message anyway).
 */
export function encryptionTargets(
    members: MemberEvent[],
    historyVisibility: unknown,
): string[] {
    const withInvited = historyVisibility !== "joined";
    const out = new Set<string>();
    for (const m of members) {
        const userId = m?.state_key;
        const membership = m?.content?.membership;
        if (typeof userId !== "string" || !userId) continue;
        if (membership === "join" || (withInvited && membership === "invite"))
            out.add(userId);
    }
    return [...out];
}
