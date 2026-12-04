/**
 * Which avatars streamer mode blurs: other people's. An avatar's `id` is a
 * user ID (`@...`) for a person, or a room ID (`!...`) for a room, where a DM
 * room's avatar is its partner's picture. The user's own accounts stay sharp.
 */
export function streamerBlursAvatar(
    id: string | null | undefined,
    opts: {
        streamerMode: boolean;
        ownUserIds: ReadonlySet<string>;
        /** Only asked for room IDs, so the DM lookup runs only when needed. */
        isDmRoom: (roomId: string) => boolean;
        /** Set by callers that know the avatar is a person's or a DM's. */
        person?: boolean;
    },
): boolean {
    if (!opts.streamerMode) return false;
    if (opts.person !== undefined) return opts.person;
    if (!id) return false;
    if (id.startsWith("@")) return !opts.ownUserIds.has(id);
    if (id.startsWith("!")) return opts.isDmRoom(id);
    return false;
}
