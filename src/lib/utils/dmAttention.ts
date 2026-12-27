/**
 * How many messages of a DM ask for attention: every unread one, since a DM is
 * always meant for you. The default push rule gives DMs a sound but no
 * highlight, and the device only counts the ones it was running for, so
 * without this a DM that arrived while Zam was closed showed as a plain unread
 * tick. A muted or mentions-only DM keeps its own count.
 */
export function dmAttentionCount(
    info: { unread: boolean; highlight: number; total?: number },
    setting: "default" | "all" | "mentions" | "mute",
): number {
    if (!info.unread || setting === "mute" || setting === "mentions")
        return info.highlight;
    // The server's total may be missing (a room marked unread, or a server
    // that sends none): one is then the least that can be true.
    return Math.max(info.highlight, info.total ?? 0, 1);
}

/** The most unread DMs shown as avatars on the rail. */
export const MAX_RAIL_DMS = 5;

/** Which DMs the rail shows: those asking for attention that are not already
 *  there or open, newest first. */
export function railUnreadDms<
    T extends { id: string; count: number; ts: number },
>(dms: readonly T[], skip: ReadonlySet<string>): T[] {
    return dms
        .filter((d) => d.count > 0 && !skip.has(d.id))
        .sort((a, b) => b.ts - a.ts || (a.id < b.id ? -1 : 1))
        .slice(0, MAX_RAIL_DMS);
}
