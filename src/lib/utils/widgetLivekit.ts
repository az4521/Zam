/**
 * Checks a widget's MSC4533 LiveKit token request before the driver fetches a
 * token. Pure, so it is testable without the SDK. A widget may only get a token
 * for its own room, for a LiveKit service the homeserver advertises, for the
 * user's own member, and for a slot in its own reverse-domain namespace.
 */
import { isAdvertisedServiceUrl } from "$lib/utils/voiceCall";

/** A reverse-domain namespace, then `#`, then the slot's id. */
export const WIDGET_SLOT_ID =
    /^[a-z0-9-]+(\.[a-z0-9-]+)+#[A-Za-z0-9._~-]{1,128}$/;

/** The fields of a get_token request the check reads; anything else is ignored. */
export interface WidgetTokenRequest {
    room_id?: unknown;
    url?: unknown;
    slot_id?: unknown;
    member_id?: unknown;
    server_name?: unknown;
}

export interface WidgetTokenContext {
    widgetRoomId: string;
    userId: string;
    deviceId: string;
    advertisedUrls: string[];
}

export type WidgetTokenCheck =
    { ok: true; memberId: string } | { ok: false; reason: string };

/** Namespaces Zam's own slots use, which no widget may take a token for. */
function isReservedNamespace(ns: string): boolean {
    return (
        ns === "m" ||
        ns.startsWith("m.") ||
        ns.startsWith("org.matrix.") ||
        ns === "moe.crafty.zam" ||
        ns.startsWith("moe.crafty.zam.")
    );
}

/** The server part of a user id (`@alice:example.org` gives `example.org`). */
function serverPartOf(userId: string): string | null {
    const i = userId.indexOf(":");
    if (i < 0) return null;
    return userId.slice(i + 1);
}

export function checkWidgetTokenRequest(
    req: WidgetTokenRequest,
    ctx: WidgetTokenContext,
): WidgetTokenCheck {
    if (req.room_id !== ctx.widgetRoomId) {
        return { ok: false, reason: "The token request is for another room." };
    }
    if (
        typeof req.url !== "string" ||
        !isAdvertisedServiceUrl(req.url, ctx.advertisedUrls)
    ) {
        return {
            ok: false,
            reason: "The token request is for an unknown call server.",
        };
    }

    const ownMember = `${ctx.userId}:${ctx.deviceId}`;
    const givenMember = req.member_id;
    if (
        givenMember !== undefined &&
        givenMember !== null &&
        givenMember !== ""
    ) {
        if (givenMember !== ownMember) {
            return {
                ok: false,
                reason: "The token request is for another member.",
            };
        }
    }
    const memberId = ownMember;

    if (typeof req.slot_id !== "string" || !WIDGET_SLOT_ID.test(req.slot_id)) {
        return { ok: false, reason: "The token request has an invalid slot." };
    }
    const ns = req.slot_id.slice(0, req.slot_id.indexOf("#"));
    if (isReservedNamespace(ns)) {
        return {
            ok: false,
            reason: "The token request is for a slot Zam reserves.",
        };
    }

    if (req.server_name !== undefined && req.server_name !== null) {
        if (
            typeof req.server_name !== "string" ||
            req.server_name !== serverPartOf(ctx.userId)
        ) {
            return {
                ok: false,
                reason: "The token request is for another homeserver.",
            };
        }
    }

    return { ok: true, memberId };
}
