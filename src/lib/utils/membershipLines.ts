/**
 * Room membership changes shown as compact lines in the timeline.
 *
 * Only real membership transitions show: a join (anything but join to join),
 * a leave, a kick (someone else's leave) and a ban. A display name or avatar
 * change (join to join), an invite, a knock, and the leave or unban that
 * follows a ban or invite stay hidden, as they were before these lines.
 */

export type MembershipLineKind = "join" | "leave" | "kick" | "ban";

export interface MembershipLineSettings {
    showJoins: boolean;
    showLeaves: boolean;
    /** Leave out joins of people who may not post in the room. */
    hideReadOnlyJoins: boolean;
}

export interface MembershipChangeInput {
    /** The state key: the user whose membership changed. */
    stateKey: string | null | undefined;
    sender: string | null | undefined;
    content: Record<string, unknown> | null | undefined;
    /** `unsigned.prev_content`, when the server sent it. */
    prevContent: Record<string, unknown> | null | undefined;
}

function membershipOf(content: Record<string, unknown> | null | undefined) {
    const m = content?.membership;
    return typeof m === "string" ? m : undefined;
}

/** The line kind for a membership change, or null when it shows no line. */
export function membershipLineKind(
    change: MembershipChangeInput,
): MembershipLineKind | null {
    if (!change.stateKey) return null;
    const cur = membershipOf(change.content);
    const prev = membershipOf(change.prevContent);
    if (cur === "join") return prev === "join" ? null : "join";
    if (cur === "leave") {
        // Only leaving a room one was in. From an invite it is a declined or
        // withdrawn invite, and from a ban it is an unban: both stay hidden.
        if (prev !== "join") return null;
        return change.sender === change.stateKey ? "leave" : "kick";
    }
    if (cur === "ban") return prev === "ban" ? null : "ban";
    return null;
}

/** Whether a line of this kind is switched on. `canPost`: whether the person
 *  may post in the room now, asked only when it matters. */
export function isMembershipLineVisible(
    kind: MembershipLineKind,
    settings: MembershipLineSettings,
    canPost: () => boolean,
): boolean {
    if (kind !== "join") return settings.showLeaves;
    return settings.showJoins && (!settings.hideReadOnlyJoins || canPost());
}

/** The moderator's reason on a kick or ban, when it is a non-empty string. */
export function membershipReason(
    content: Record<string, unknown> | null | undefined,
): string | undefined {
    const r = content?.reason;
    if (typeof r !== "string") return undefined;
    const trimmed = r.trim();
    return trimmed === "" ? undefined : trimmed;
}
