export type QuickActionMode =
    "create-dm" | "create-room" | "create-space" | "join-room";

interface QuickActionScope {
    /** The menu belongs to this space; unset on Home. */
    spaceId?: string;
    /** Whether we may add rooms to that space. */
    canAddToSpace: boolean;
    /** The "Add a space" menu of the space bar. */
    compact?: boolean;
}

/** What the "create or join" part of a menu offers, in display order. */
export function quickActionModes({
    spaceId,
    canAddToSpace,
    compact = false,
}: QuickActionScope): QuickActionMode[] {
    if (compact) return ["create-space", "join-room"];
    if (!spaceId)
        return ["create-dm", "create-room", "create-space", "join-room"];
    return canAddToSpace ? ["create-room", "create-space"] : [];
}
