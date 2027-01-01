// Which room emote packs a new image can be added to, for the create-image
// dialog. Pure: takes the pack objects the client already built, so it can be
// unit-tested without the Matrix client.

/** The parts of a CustomImagePack this module reads. */
export interface PackLike {
    name: string;
    roomId?: string;
    stateKey?: string;
    sourceName?: string;
    inherited?: boolean;
    editable?: boolean;
    images: readonly { shortcode: string }[];
}

export interface PackDestination {
    /** Unique per room pack: `roomId` and `stateKey` joined. */
    key: string;
    roomId: string;
    stateKey: string;
    name: string;
    sourceName: string | undefined;
    /** The name to show in the picker: `name`, plus the source name when another
     *  destination has the same name. */
    label: string;
    /** Shortcodes already in the pack. */
    takenNames: string[];
}

/**
 * The packs an image can be added to: editable room packs only, deduplicated by
 * room and state key (an empty state key is a real pack). The room's own packs
 * come before inherited ones (from spaces), each group keeping its order.
 */
export function packDestinations(
    packs: readonly PackLike[],
): PackDestination[] {
    const seen = new Set<string>();
    const out: PackDestination[] = [];
    const ordered = [
        ...packs.filter((pack) => !pack.inherited),
        ...packs.filter((pack) => pack.inherited),
    ];
    for (const pack of ordered) {
        if (pack.editable !== true) continue;
        if (!pack.roomId || pack.stateKey === undefined) continue;
        const stateKey = pack.stateKey;
        const key = `${pack.roomId}|${stateKey}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
            key,
            roomId: pack.roomId,
            stateKey,
            name: pack.name,
            sourceName: pack.sourceName,
            label: pack.name,
            takenNames: pack.images.map((image) => image.shortcode),
        });
    }
    const counts = new Map<string, number>();
    for (const dest of out) {
        counts.set(dest.name, (counts.get(dest.name) ?? 0) + 1);
    }
    for (const dest of out) {
        if ((counts.get(dest.name) ?? 0) > 1 && dest.sourceName) {
            dest.label = `${dest.name} (${dest.sourceName})`;
        }
    }
    return out;
}

/**
 * Whether a room pack is offered as a destination. A pack with images always
 * is. An empty one is when its merged content still has pack info (a display
 * name and the like), so a pack created but not yet filled can take its first
 * image. A pack cleared by a delete writes `{}`, which has neither, so it is
 * not offered.
 */
export function offersRoomPack(
    imageCount: number,
    content: { pack?: unknown } | null | undefined,
): boolean {
    if (imageCount > 0) return true;
    const info = content?.pack;
    return (
        typeof info === "object" &&
        info !== null &&
        Object.keys(info).length > 0
    );
}
