// Pure helpers for showing an open Matrix room widget in rich presence (MSC4544
// `m.rpc`). The entry names the widget and nothing else: never the room, its ID,
// the widget URL or its origin, since the profile is public. The URL is used
// only to fetch the widget site's icon.

import type { RpcActivity } from "$lib/utils/richPresence";

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const MAX_NAME = 128;
const MXC = /^mxc:\/\/[^/\s]+\/[^/\s]+$/;

/** The largest favicon accepted from a widget site, in bytes. */
export const MAX_ICON_BYTES = 256 * 1024;

/** Where a widget's icon can come from, in the order they are tried. */
export type WidgetIconSource = "origin" | "generic";

/**
 * A stable short id for one widget in one room: FNV-1a over `roomId|widgetId`,
 * as 8 hex digits. Hashing keeps the room ID off the profile.
 */
export function widgetPresenceKey(roomId: string, widgetId: string): string {
    const s = `${roomId}|${widgetId}`;
    let h = FNV_OFFSET;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, FNV_PRIME) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
}

/**
 * The https origin of a widget URL, or null when it has none we can fetch from
 * (not a URL, or not https, so no plain-text fetch of a page's icon).
 */
export function widgetOrigin(widgetUrl: string): string | null {
    try {
        const u = new URL(widgetUrl);
        if (u.protocol !== "https:") return null;
        return u.origin;
    } catch {
        return null;
    }
}

/** The icon address a widget site serves at its root, or null. */
export function widgetFaviconUrl(widgetUrl: string): string | null {
    const origin = widgetOrigin(widgetUrl);
    return origin ? new URL("/favicon.ico", origin).href : null;
}

/**
 * Which icon sources to try, in order, for a widget that has no avatar of its
 * own. An mxc avatar needs no fetch, so the list is empty then: the avatar is
 * already on the entry. A bundle widget's url is the shared Zam fallback page,
 * so its origin favicon is Zam's, not the widget's: the origin is skipped.
 */
export function widgetIconSources(
    avatarUrl: string | null,
    widgetUrl: string,
    isBundle: boolean,
): WidgetIconSource[] {
    if (avatarUrl && MXC.test(avatarUrl)) return [];
    const sources: WidgetIconSource[] = [];
    if (!isBundle && widgetFaviconUrl(widgetUrl)) sources.push("origin");
    sources.push("generic");
    return sources;
}

/**
 * Whether a fetched favicon may be used: a successful image type, and a body
 * no bigger than MAX_ICON_BYTES. `ok` is the HTTP status check.
 */
export function isAcceptableIcon(
    ok: boolean,
    contentType: string | null,
    size: number,
): boolean {
    if (!ok) return false;
    if (!contentType || !contentType.toLowerCase().startsWith("image/"))
        return false;
    return size > 0 && size <= MAX_ICON_BYTES;
}

/**
 * The activity entry for an open widget, or null when the widget has no name
 * to show (then nothing is published). Only the widget's own name, an icon
 * (an mxc URL: the widget's avatar, else an uploaded icon) and the timestamps
 * leave the client.
 */
export function widgetPresenceEntry(
    widget: { name: string; avatarUrl: string | null; iconUrl?: string | null },
    key: string,
    since: number,
    expiry: number,
    details: string,
): RpcActivity | null {
    const name = widget.name.trim().slice(0, MAX_NAME);
    if (!name) return null;
    const entry: RpcActivity = {
        kind: "activity",
        id: `widget-${key}`,
        name,
        details,
        largeIconTooltip: name,
        since,
        expiry,
        buttons: [],
    };
    const icon = [widget.avatarUrl, widget.iconUrl ?? null].find(
        (u): u is string => !!u && MXC.test(u),
    );
    if (icon) entry.largeIconUrl = icon;
    return entry;
}
