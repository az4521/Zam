/**
 * The unread state to SHOW for a room, given its real one. With "hide unread
 * dots for muted rooms" on, a muted room shows as read, unless it has mentions
 * or the user marked it unread themselves.
 */
export function shownUnread<T extends { unread: boolean; highlight: number }>(
    info: T,
    room: { hideMuted: boolean; muted: boolean; markedUnread: boolean },
): T {
    if (!info.unread || info.highlight > 0) return info;
    if (!room.hideMuted || !room.muted || room.markedUnread) return info;
    return { ...info, unread: false };
}
