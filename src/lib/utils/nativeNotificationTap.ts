export type NativeNotificationTapAction =
    "open" | "reply" | "invite" | "markread";

export interface NativeNotificationTap {
    id: string;
    action: NativeNotificationTapAction;
    roomId: string;
    userId?: string;
    eventId?: string;
    joinCall?: boolean;
    replyText?: string;
    replyDraft?: boolean;
    acceptInvite?: boolean;
}

const VALID_ACTIONS = new Set<NativeNotificationTapAction>([
    "open",
    "reply",
    "invite",
    "markread",
]);

function optionalNonEmptyString(value: unknown): string | undefined {
    return typeof value === "string" && value.length > 0 ? value : undefined;
}

/**
 * Strictly parse a tap payload coming from the native PushDecrypt bridge.
 * Returns null when malformed or missing required fields.
 */
export function parseNativeNotificationTap(
    raw: unknown,
): NativeNotificationTap | null {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const r = raw as Record<string, unknown>;
    const id =
        typeof r.id === "string" && r.id.length > 0
            ? r.id
            : typeof r.id === "number" && Number.isFinite(r.id)
              ? String(r.id)
              : null;
    if (!id) return null;
    if (
        typeof r.action !== "string" ||
        !VALID_ACTIONS.has(r.action as NativeNotificationTapAction)
    ) {
        return null;
    }
    if (typeof r.roomId !== "string" || r.roomId.length === 0) return null;
    const userId = optionalNonEmptyString(r.userId);
    const eventId = optionalNonEmptyString(r.eventId);
    const replyText = typeof r.replyText === "string" ? r.replyText : undefined;
    return {
        id,
        action: r.action as NativeNotificationTapAction,
        roomId: r.roomId,
        ...(userId !== undefined ? { userId } : {}),
        ...(eventId !== undefined ? { eventId } : {}),
        ...(typeof r.joinCall === "boolean" ? { joinCall: r.joinCall } : {}),
        ...(replyText !== undefined ? { replyText } : {}),
        ...(typeof r.replyDraft === "boolean"
            ? { replyDraft: r.replyDraft }
            : {}),
        ...(typeof r.acceptInvite === "boolean"
            ? { acceptInvite: r.acceptInvite }
            : {}),
    };
}

/**
 * Whether this tap intends to open the app UI (and thus switch accounts /
 * boot directly into the target account), as opposed to a silent background
 * action such as mark-read or sending a quick reply.
 */
export function isUiOpeningTap(tap: NativeNotificationTap): boolean {
    if (tap.action === "open") return true;
    if (tap.action === "invite") return tap.acceptInvite === true;
    if (tap.action === "reply") return tap.replyDraft === true;
    return false;
}

/**
 * The account to boot directly on cold start / reload when a UI-opening tap
 * targets an account signed in on this device other than the active one.
 */
export function tapBootAccount(
    tap: NativeNotificationTap | null,
    signedIn: readonly string[],
    activeUserId: string | null,
): string | null {
    if (!tap || !isUiOpeningTap(tap)) return null;
    const userId = tap.userId;
    if (!userId || userId === activeUserId) return null;
    return signedIn.includes(userId) ? userId : null;
}

/**
 * The room ID to pass as `preferredRoomId` to initial sync for `targetUserId`
 * when a UI-opening tap is pending for that account (or unattributed).
 */
export function tapPreferredRoomId(
    tap: NativeNotificationTap | null,
    targetUserId: string | null,
): string | null {
    if (!tap || !isUiOpeningTap(tap)) return null;
    if (tap.userId && tap.userId !== targetUserId) return null;
    return tap.roomId;
}
