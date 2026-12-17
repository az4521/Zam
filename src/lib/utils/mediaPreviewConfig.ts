// Matrix v1.20 media preview configuration (MSC4278), account data type
// `m.media_preview_config`. Stored as global account data and as room account
// data. Each property resolves on its own: room value, else global value, else
// "on". Pure functions only; the store and client wrappers live elsewhere.

export type MediaPreviewsValue = "off" | "private" | "on";
export type InviteAvatarsValue = "off" | "on";

export const MEDIA_PREVIEW_CONFIG_TYPE = "m.media_preview_config";

const MEDIA_PREVIEWS_VALUES: readonly MediaPreviewsValue[] = [
    "off",
    "private",
    "on",
];
const INVITE_AVATARS_VALUES: readonly InviteAvatarsValue[] = ["off", "on"];

/** Join rules whose rooms count as private for `media_previews: "private"`. */
const PRIVATE_JOIN_RULES: ReadonlySet<string> = new Set([
    "invite",
    "knock",
    "restricted",
    "knock_restricted",
]);

function isPlainObject(v: unknown): v is Record<string, unknown> {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** The value of `media_previews` in a config content: undefined when the key is
 *  absent (or null), "off" when present but not a known value. */
export function parseMediaPreviews(v: unknown): MediaPreviewsValue | undefined {
    if (v === undefined || v === null) return undefined;
    return MEDIA_PREVIEWS_VALUES.includes(v as MediaPreviewsValue)
        ? (v as MediaPreviewsValue)
        : "off";
}

/** The value of `invite_avatars` in a config content: undefined when the key
 *  is absent (or null), "off" when present but not a known value. */
export function parseInviteAvatars(v: unknown): InviteAvatarsValue | undefined {
    if (v === undefined || v === null) return undefined;
    return INVITE_AVATARS_VALUES.includes(v as InviteAvatarsValue)
        ? (v as InviteAvatarsValue)
        : "off";
}

/** Resolves both properties. Non-object content counts as empty. Room values
 *  win per property, then the global value, then "on". */
export function resolveMediaPreviewConfig(
    globalContent: unknown,
    roomContent: unknown,
): { mediaPreviews: MediaPreviewsValue; inviteAvatars: InviteAvatarsValue } {
    const global = isPlainObject(globalContent) ? globalContent : {};
    const room = isPlainObject(roomContent) ? roomContent : {};
    return {
        mediaPreviews:
            parseMediaPreviews(room["media_previews"]) ??
            parseMediaPreviews(global["media_previews"]) ??
            "on",
        inviteAvatars:
            parseInviteAvatars(room["invite_avatars"]) ??
            parseInviteAvatars(global["invite_avatars"]) ??
            "on",
    };
}

/** Whether a join rule counts as private. Any other, unknown or missing rule
 *  counts as public. */
export function isPrivateJoinRule(rule: unknown): boolean {
    return typeof rule === "string" && PRIVATE_JOIN_RULES.has(rule);
}

/** Whether media should be shown in a room with this setting and join rule. */
export function mediaPreviewAllowed(
    value: MediaPreviewsValue,
    joinRule: unknown,
): boolean {
    if (value === "on") return true;
    if (value === "private") return isPrivateJoinRule(joinRule);
    return false;
}

/** A copy of `existing` (unknown keys kept) with `key` set to `value`, or
 *  removed when `value` is null. Non-object `existing` starts from empty. */
export function withMediaPreviewOverride(
    existing: unknown,
    key: "media_previews" | "invite_avatars",
    value: string | null,
): Record<string, unknown> {
    const next: Record<string, unknown> = isPlainObject(existing)
        ? { ...existing }
        : {};
    if (value === null) delete next[key];
    else next[key] = value;
    return next;
}
