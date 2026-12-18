// Glue between room widgets and the rest of the app: the template variables a
// widget URL is filled with, and how a widget's navigation request is carried
// out. Shared by WidgetFrame and WidgetModalDialog.

import { getLocale } from "$lib/i18n";
import { settingsState } from "$lib/stores/settings.svelte";
import { buildWidgetUrl, type RoomWidget } from "$lib/utils/widgets";
import { widgetUrlContext } from "$lib/matrix/widgetHost";
import { bundleRunnerUrl } from "$lib/utils/widgetBundle";
import {
    fetchOpenIdToken,
    getRoom,
    getRoomIdForAlias,
} from "$lib/matrix/client";
import { createJitsiJwt, jitsiConferenceUrl } from "$lib/utils/jitsiWidget";
import { navigateToRoom, setActiveSpace } from "$lib/stores/rooms.svelte";
import {
    assertWidgetRoomJoined,
    widgetLinkTarget,
} from "$lib/utils/widgetNavigation";

/** The app's base theme as a widget theme. Amoled is a dark theme. */
export function currentWidgetTheme(): "light" | "dark" {
    return settingsState.theme === "light" ? "light" : "dark";
}

/**
 * The widget's URL with its `$placeholders` filled in for the current user
 * and room, or null when there is no signed-in client to fill them from.
 * Used for the iframe and for the "open in browser" link.
 */
export function templatedWidgetUrl(
    roomId: string,
    w: RoomWidget,
    jitsiJwt?: string | null,
): string | null {
    const ctx = widgetUrlContext(roomId, currentWidgetTheme(), getLocale());
    if (!ctx) return null;
    return buildWidgetUrl(
        w,
        ctx,
        location.origin + location.pathname,
        jitsiJwt,
    );
}

/**
 * The login JWT for a Jitsi widget on an openidtoken-jwt server: the user's
 * Matrix OpenID token wrapped the way Element's wrapper does (see
 * utils/jitsiWidget). The caller has the user's OpenID approval already.
 * Throws when there is no client or the homeserver refuses the token.
 */
export async function createJitsiWidgetJwt(
    roomId: string,
    w: RoomWidget,
): Promise<string> {
    const ctx = widgetUrlContext(roomId, currentWidgetTheme(), getLocale());
    const domain = jitsiConferenceUrl(w)?.host;
    if (!ctx || !domain) throw new Error("not a Jitsi widget");
    const token = (await fetchOpenIdToken()) as {
        access_token?: unknown;
        matrix_server_name?: unknown;
    };
    if (
        typeof token.access_token !== "string" ||
        typeof token.matrix_server_name !== "string"
    ) {
        throw new Error("homeserver returned no OpenID token");
    }
    return createJitsiJwt({
        domain,
        roomId: ctx.roomId,
        displayName: ctx.displayName,
        openId: {
            access_token: token.access_token,
            matrix_server_name: token.matrix_server_name,
        },
    });
}

/**
 * The local runner url a bundle widget's frame loads, or null when there is no
 * signed-in client. It takes the same values as templatedWidgetUrl but never
 * reads the widget's state url. `launch` is launch data for the widget (see
 * utils/widgetLaunch), passed in the query so it opens straight to it.
 */
export function bundleFrameUrl(
    roomId: string,
    w: RoomWidget,
    launch?: Record<string, unknown>,
): string | null {
    const ctx = widgetUrlContext(roomId, currentWidgetTheme(), getLocale());
    if (!ctx) return null;
    return bundleRunnerUrl(location.origin, {
        widgetId: w.id,
        parentUrl: location.origin + location.pathname,
        roomId: ctx.roomId,
        userId: ctx.userId,
        deviceId: ctx.deviceId || null,
        theme: ctx.theme,
        lang: ctx.language,
        ...(launch ? { launch: JSON.stringify(launch) } : {}),
    });
}

/**
 * Carries out a navigation a widget asked for. Only rooms the user has already
 * joined are shown; an alias is resolved first, and a space focuses the space.
 * Rejects when the link is refused, so the widget gets an error back.
 */
export async function navigateWidgetLink(uri: string): Promise<void> {
    const target = widgetLinkTarget(uri);
    const roomId =
        target.kind === "alias"
            ? (await getRoomIdForAlias(target.alias)).roomId
            : target.roomId;
    const room = getRoom(roomId);
    assertWidgetRoomJoined(room?.getMyMembership());
    if (room?.isSpaceRoom()) {
        setActiveSpace(roomId);
        return;
    }
    navigateToRoom(roomId, target.eventId);
}
