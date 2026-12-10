/**
 * Groups a widget's raw capability strings into a few permission families a
 * person can read ("Send messages as you", "See this room"), so the consent
 * dialogs do not list one checkbox per capability. Pure: reuses the parser in
 * widgets.ts, so it has no runtime SDK dependency.
 */
import {
    EventDirection,
    EventKind,
    WidgetEventCapability,
} from "matrix-widget-api";

export type WidgetPermissionGroupId =
    | "sendMessages"
    | "changeRoom"
    | "otherRooms"
    | "deviceMessages"
    | "readRoom"
    | "liveSessions"
    | "liveConnection"
    | "stayOpen"
    | "files"
    | "people"
    | "other";

export interface WidgetPermissionGroup {
    id: WidgetPermissionGroupId;
    sensitive: boolean;
    capabilities: string[];
}

/** Display order of the groups. */
const GROUP_ORDER: readonly WidgetPermissionGroupId[] = [
    "sendMessages",
    "changeRoom",
    "otherRooms",
    "deviceMessages",
    "readRoom",
    "liveSessions",
    "liveConnection",
    "stayOpen",
    "files",
    "people",
    "other",
];

const SENSITIVE: ReadonlySet<WidgetPermissionGroupId> = new Set([
    "sendMessages",
    "changeRoom",
    "otherRooms",
    "deviceMessages",
    "liveConnection",
]);

/** Capabilities classified by exact string, checked before any parsing. */
const EXACT_GROUPS: Readonly<Record<string, WidgetPermissionGroupId>> = {
    "m.sticker": "sendMessages",
    "org.matrix.msc4157.send.delayed_event": "liveSessions",
    "org.matrix.msc4157.update_delayed_event": "liveSessions",
    "org.matrix.msc4407.send.sticky_event": "liveSessions",
    "org.matrix.msc4407.receive.sticky_event": "readRoom",
    "org.matrix.msc4515.rtc_transports": "liveConnection",
    "org.matrix.msc4533.rtc_livekit_get_token": "liveConnection",
    "org.matrix.msc4533.rtc_livekit_delegate_delayed_leave": "liveConnection",
    "m.always_on_screen": "stayOpen",
    "org.matrix.msc2931.always_on_screen": "stayOpen",
    "org.matrix.msc2931.navigate": "stayOpen",
    "org.matrix.msc4039.upload_file": "files",
    "org.matrix.msc4039.download_file": "files",
    "org.matrix.msc3973.user_directory_search": "people",
};

const TIMELINE_PREFIX = "org.matrix.msc2762.timeline:";

/** The group one capability belongs to, for the room the widget runs in. */
export function capabilityGroupId(
    cap: string,
    roomId: string,
): WidgetPermissionGroupId {
    if (Object.prototype.hasOwnProperty.call(EXACT_GROUPS, cap))
        return EXACT_GROUPS[cap]!;

    if (cap.startsWith(TIMELINE_PREFIX)) {
        const target = cap.slice(TIMELINE_PREFIX.length);
        return target === roomId ? "readRoom" : "otherRooms";
    }

    const [parsed] = WidgetEventCapability.findEventCapabilities([cap]);
    if (!parsed) return "other";
    const send = parsed.direction === EventDirection.Send;
    switch (parsed.kind) {
        case EventKind.ToDevice:
            return "deviceMessages";
        case EventKind.RoomAccount:
            return "readRoom";
        case EventKind.State:
            return send ? "changeRoom" : "readRoom";
        case EventKind.Event:
            return send ? "sendMessages" : "readRoom";
        default:
            return "other";
    }
}

/**
 * Groups capabilities in display order. Empty groups are omitted, and the
 * capabilities inside a group keep their input order.
 */
export function groupCapabilities(
    caps: readonly string[],
    roomId: string,
): WidgetPermissionGroup[] {
    const buckets = new Map<WidgetPermissionGroupId, string[]>();
    for (const cap of caps) {
        const id = capabilityGroupId(cap, roomId);
        const bucket = buckets.get(id);
        if (bucket) bucket.push(cap);
        else buckets.set(id, [cap]);
    }
    const groups: WidgetPermissionGroup[] = [];
    for (const id of GROUP_ORDER) {
        const capabilities = buckets.get(id);
        if (!capabilities) continue;
        groups.push({ id, sensitive: SENSITIVE.has(id), capabilities });
    }
    return groups;
}
