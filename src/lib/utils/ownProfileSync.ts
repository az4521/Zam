/**
 * Whether one of our own member events suggests the server profile changed
 * (an avatar or name set on another device or client) and should be fetched
 * again. Events from before the last fetch (minus clock skew) cannot carry a
 * newer profile, so per-room nicknames set earlier never trigger a refetch.
 */
export const OWN_PROFILE_EVENT_SKEW_MS = 60_000;

export interface OwnMemberEventInput {
    type: string;
    stateKey: string | null | undefined;
    ts: number;
    content: Record<string, unknown> | null | undefined;
}

export interface KnownOwnProfile {
    displayName: string | null;
    avatarMxc: string | null;
    fetchedAt: number;
}

function nonEmpty(value: unknown): string | null {
    return typeof value === "string" && value ? value : null;
}

export function ownMemberSuggestsProfileChange(
    ev: OwnMemberEventInput,
    ownUserId: string | null,
    profile: KnownOwnProfile | null,
): boolean {
    if (!ownUserId || !profile) return false;
    if (ev.type !== "m.room.member" || ev.stateKey !== ownUserId) return false;
    if (ev.content?.membership !== "join") return false;
    if (ev.ts < profile.fetchedAt - OWN_PROFILE_EVENT_SKEW_MS) return false;
    return (
        nonEmpty(ev.content.avatar_url) !== profile.avatarMxc ||
        nonEmpty(ev.content.displayname) !== profile.displayName
    );
}
