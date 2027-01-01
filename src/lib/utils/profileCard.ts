// Pure geometry/summary helpers for the user profile card popout.

export interface AnchorRect {
    top: number;
    left: number;
    right: number;
    bottom: number;
}

export interface Size {
    width: number;
    height: number;
}

const MARGIN = 8;

/** Where a card goes relative to its anchor. */
export type PopoutPlacement = "beside" | "below";

/**
 * Position a popout card beside its anchor: to the right when it fits, flipped
 * to the left otherwise, top-aligned with the anchor. With "below" it drops
 * down from the anchor instead, left edges aligned. Either way it is clamped
 * so the card stays inside the viewport (with an 8px margin).
 */
export function popoutPosition(
    anchor: AnchorRect,
    card: Size,
    viewport: Size,
    gap = MARGIN,
    placement: PopoutPlacement = "beside",
): { left: number; top: number } {
    const below = placement === "below";
    let left = below ? anchor.left : anchor.right + gap;
    if (left + card.width > viewport.width - MARGIN) {
        left = below
            ? viewport.width - MARGIN - card.width
            : anchor.left - card.width - gap;
    }
    left = Math.max(MARGIN, left);

    let top = below ? anchor.bottom + gap : anchor.top;
    if (top + card.height > viewport.height - MARGIN) {
        top = viewport.height - MARGIN - card.height;
    }
    top = Math.max(MARGIN, top);

    return { left, top };
}

/**
 * Sort mutual rooms by name (case-insensitive) and cap the list for display,
 * reporting how many were folded into a "+N more" line.
 */
export function summarizeMutualRooms<T extends { name: string }>(
    rooms: T[],
    max = 3,
): { shown: T[]; moreCount: number } {
    const sorted = [...rooms].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
    );
    return {
        shown: sorted.slice(0, max),
        moreCount: Math.max(0, sorted.length - max),
    };
}

export interface ProfileIdentityInput {
    userId: string;
    memberDisplayName?: string | null;
    memberAvatarSrc?: string | null;
    extendedDisplayName?: string | null;
    extendedAvatarSrc?: string | null;
    fetchedDisplayName?: string | null;
    fetchedAvatarSrc?: string | null;
    knownDisplayName?: string | null;
    knownAvatarSrc?: string | null;
}

function firstNonBlank(
    values: readonly (string | null | undefined)[],
): string | null {
    for (const v of values) {
        if (typeof v !== "string") continue;
        const trimmed = v.trim();
        if (trimmed) return trimmed;
    }
    return null;
}

function firstNonEmpty(
    values: readonly (string | null | undefined)[],
): string | null {
    for (const v of values) {
        if (typeof v === "string" && v.length > 0) return v;
    }
    return null;
}

/**
 * Resolve a profile card's display name and avatar URL in priority order:
 * room member -> extended profile -> fetched global profile -> known SDK user
 * -> fallback (`userId` / `null`).
 */
export function resolveProfileIdentity(input: ProfileIdentityInput): {
    displayName: string;
    avatarSrc: string | null;
} {
    const displayName =
        firstNonBlank([
            input.memberDisplayName,
            input.extendedDisplayName,
            input.fetchedDisplayName,
            input.knownDisplayName,
        ]) ?? input.userId;
    const avatarSrc = firstNonEmpty([
        input.memberAvatarSrc,
        input.extendedAvatarSrc,
        input.fetchedAvatarSrc,
        input.knownAvatarSrc,
    ]);
    return { displayName, avatarSrc };
}
