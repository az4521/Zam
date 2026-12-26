/**
 * iOS sideload push helpers (Bark, ntfy, PWA setup, deep links).
 * Strictly no em dashes anywhere.
 */

import { pushTagPayload, isValidPushTag } from "$lib/utils/pushTag";

export const IOS_BARK_APP_ID = "moe.crafty.matrix.ios.bark";
export const IOS_NTFY_APP_ID = "moe.crafty.matrix.ios.ntfy";
export const IOS_PUSH_PWA_URL = "https://zam.crafty.moe/apns_pwa/";
export const DEFAULT_RELAY_ALLOWED_HOSTS = [
    "bark.crafty.moe",
    "api.day.app",
    "ntfy.sh",
] as const;

export function isDefaultRelayAllowedHost(rawUrl: string): boolean {
    const trimmed = rawUrl.trim();
    if (!trimmed) return false;
    try {
        const host = new URL(trimmed).hostname.toLowerCase();
        return (DEFAULT_RELAY_ALLOWED_HOSTS as readonly string[]).includes(
            host,
        );
    } catch {
        return false;
    }
}

export function findZamPushPwaDevice(
    pushers: unknown[],
): { deviceId: string; displayName: string } | null {
    for (const entry of pushers) {
        if (!entry || typeof entry !== "object") continue;
        const displayName = (entry as Record<string, unknown>)
            .device_display_name;
        if (typeof displayName !== "string") continue;
        const match = /^Zam Push \(([^)]+)\)$/.exec(displayName);
        if (!match) continue;
        const deviceId = match[1].trim();
        if (deviceId) return { deviceId, displayName };
    }
    return null;
}

/**
 * The push tags of the account's push PWAs. The PWA is a device of its own with
 * its own tag, which it registers in its pusher (buildWebPushPusherBody in
 * apns-pwa/src/helpers.ts). Only the account can read its pushers.
 */
export function zamPushPwaTags(pushers: unknown[]): string[] {
    const tags = new Set<string>();
    for (const entry of pushers) {
        if (!findZamPushPwaDevice([entry])) continue;
        const { data } = entry as {
            data?: { default_payload?: { zam_tag?: unknown } | null } | null;
        };
        const tag = data?.default_payload?.zam_tag;
        if (isValidPushTag(tag)) tags.add(tag);
    }
    return [...tags];
}

export type IosPushMode = "off" | "bark" | "ntfy" | "pwa";

export interface IosSideloadPushConfig {
    mode: IosPushMode;
    barkUrl: string;
    ntfyUrl: string;
    ntfyToken: string;
    sendUnencryptedThroughGateway: boolean;
}

export const DEFAULT_IOS_SIDELOAD_PUSH_CONFIG: IosSideloadPushConfig = {
    mode: "off",
    barkUrl: "",
    ntfyUrl: "",
    ntfyToken: "",
    sendUnencryptedThroughGateway: false,
};

export function validateBarkUrl(
    raw: string,
):
    | { ok: true; url: string }
    | { ok: false; errorKey: "iosPushInvalidBarkUrl" } {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: false, errorKey: "iosPushInvalidBarkUrl" };
    try {
        const u = new URL(trimmed);
        if (u.protocol !== "https:")
            return { ok: false, errorKey: "iosPushInvalidBarkUrl" };
        if (!u.hostname)
            return { ok: false, errorKey: "iosPushInvalidBarkUrl" };
        const segments = u.pathname.split("/").filter(Boolean);
        if (segments.length === 0)
            return { ok: false, errorKey: "iosPushInvalidBarkUrl" };
        const cleanPath = "/" + segments.join("/");
        return { ok: true, url: `${u.origin}${cleanPath}` };
    } catch {
        return { ok: false, errorKey: "iosPushInvalidBarkUrl" };
    }
}

export function validateNtfyUrl(
    raw: string,
):
    | { ok: true; url: string }
    | { ok: false; errorKey: "iosPushInvalidNtfyUrl" } {
    const trimmed = raw.trim();
    if (!trimmed) return { ok: false, errorKey: "iosPushInvalidNtfyUrl" };
    try {
        const u = new URL(trimmed);
        if (u.protocol !== "https:")
            return { ok: false, errorKey: "iosPushInvalidNtfyUrl" };
        if (!u.hostname)
            return { ok: false, errorKey: "iosPushInvalidNtfyUrl" };
        const segments = u.pathname.split("/").filter(Boolean);
        if (segments.length === 0)
            return { ok: false, errorKey: "iosPushInvalidNtfyUrl" };
        const cleanPath = "/" + segments.join("/");
        return { ok: true, url: `${u.origin}${cleanPath}` };
    } catch {
        return { ok: false, errorKey: "iosPushInvalidNtfyUrl" };
    }
}

export function validateNtfyToken(
    raw: string,
):
    | { ok: true; token: string }
    | { ok: false; errorKey: "iosPushInvalidNtfyToken" } {
    const trimmed = raw.trim();
    if (trimmed.includes("\r") || trimmed.includes("\n")) {
        return { ok: false, errorKey: "iosPushInvalidNtfyToken" };
    }
    return { ok: true, token: trimmed };
}

export function parseIosSideloadPushConfig(
    raw: unknown,
): IosSideloadPushConfig {
    if (!raw || typeof raw !== "object") {
        return { ...DEFAULT_IOS_SIDELOAD_PUSH_CONFIG };
    }
    const obj = raw as Record<string, unknown>;
    const modeVal = obj.mode;
    const mode: IosPushMode =
        modeVal === "bark" ||
        modeVal === "ntfy" ||
        modeVal === "pwa" ||
        modeVal === "off"
            ? modeVal
            : DEFAULT_IOS_SIDELOAD_PUSH_CONFIG.mode;

    const barkUrl = typeof obj.barkUrl === "string" ? obj.barkUrl : "";
    const ntfyUrl = typeof obj.ntfyUrl === "string" ? obj.ntfyUrl : "";
    const ntfyToken = typeof obj.ntfyToken === "string" ? obj.ntfyToken : "";
    const sendUnencryptedThroughGateway =
        typeof obj.sendUnencryptedThroughGateway === "boolean"
            ? obj.sendUnencryptedThroughGateway
            : false;

    return {
        mode,
        barkUrl,
        ntfyUrl,
        ntfyToken,
        sendUnencryptedThroughGateway,
    };
}

export function iosSideloadAppId(mode: IosPushMode): string | null {
    if (mode === "bark") return IOS_BARK_APP_ID;
    if (mode === "ntfy") return IOS_NTFY_APP_ID;
    return null;
}

export function buildIosSideloadPusherData(
    config: IosSideloadPushConfig,
    gatewayUrl: string,
    pushTag: string | null,
    hideBody = false,
): Record<string, unknown> {
    const data: Record<string, unknown> = {
        url: gatewayUrl,
        ...(config.sendUnencryptedThroughGateway
            ? {}
            : { format: "event_id_only" }),
        ...pushTagPayload(pushTag),
        zam_relay_mode: config.mode,
    };
    // Only meaningful when content is sent: the relay then shows sender and
    // room but not the text (sygnal/zam_relay_pushkin.py).
    if (hideBody && config.sendUnencryptedThroughGateway) {
        data.zam_hide_body = true;
    }
    if (config.mode === "ntfy") {
        const tVal = config.ntfyToken.trim();
        if (tVal) {
            data.ntfy_token = tVal;
        }
    }
    return data;
}

export function parseZamDeepLinkUrl(rawUrl: string): {
    roomId: string;
    eventId?: string;
    pushTag?: string;
    userId?: string;
    joinCall: boolean;
} | null {
    try {
        let clean = rawUrl.trim();
        if (clean.startsWith("moe.crafty.matrix://")) {
            clean = clean.replace(
                "moe.crafty.matrix://",
                "https://moe.crafty.matrix/",
            );
        } else if (clean.startsWith("moe.crafty.matrix:/")) {
            clean = clean.replace(
                "moe.crafty.matrix:/",
                "https://moe.crafty.matrix/",
            );
        } else {
            return null;
        }

        const u = new URL(clean);
        if (
            u.pathname === "/oauth" ||
            u.pathname === "/sso" ||
            u.pathname.startsWith("/oauth") ||
            u.pathname.startsWith("/sso")
        ) {
            return null;
        }
        if (u.searchParams.has("code") || u.searchParams.has("loginToken")) {
            return null;
        }

        if (
            u.hostname === "open" &&
            (u.pathname === "" || u.pathname === "/")
        ) {
            // valid host=open
        } else if (
            u.hostname === "moe.crafty.matrix" &&
            u.pathname === "/open"
        ) {
            // valid path=/open
        } else if (u.hostname === "" && u.pathname === "/open") {
            // relative path check
        } else {
            return null;
        }

        const roomId = u.searchParams.get("room");
        if (!roomId || !roomId.startsWith("!")) return null;

        const eventId = u.searchParams.get("event") || undefined;
        const tagParam = u.searchParams.get("tag") || undefined;
        const pushTag =
            tagParam && isValidPushTag(tagParam) ? tagParam : undefined;
        const rawAccount = u.searchParams.get("account") || undefined;
        const userId =
            rawAccount && rawAccount.startsWith("@") ? rawAccount : undefined;
        const callVal = u.searchParams.get("call");
        const joinCall = callVal === "1" || callVal === "true";

        return {
            roomId,
            ...(eventId ? { eventId } : {}),
            ...(pushTag ? { pushTag } : {}),
            ...(userId ? { userId } : {}),
            joinCall,
        };
    } catch {
        return null;
    }
}

export function buildPushPwaSetupUrl(
    homeserverUrl?: string | null,
    userId?: string | null,
): string {
    const params = new URLSearchParams();
    if (typeof homeserverUrl === "string") {
        const trimmed = homeserverUrl.trim();
        if (trimmed) {
            try {
                const u = new URL(trimmed);
                if (u.protocol === "https:" || u.protocol === "http:") {
                    params.set("homeserver", trimmed.replace(/\/+$/, ""));
                }
            } catch {
                // ignore
            }
        }
    }
    if (typeof userId === "string") {
        const trimmedUser = userId.trim();
        if (trimmedUser) {
            params.set("user", trimmedUser);
        }
    }
    const queryStr = params.toString();
    return queryStr ? `${IOS_PUSH_PWA_URL}#${queryStr}` : IOS_PUSH_PWA_URL;
}

/**
 * The account a link is for, and whether it may join the call. Only a link
 * with the account's push tag, or that of its push PWA, joins: those are random
 * and known to the push services, while anyone can write a link with a user id.
 * Without one the room opens, where the call can be answered.
 */
export function resolveZamDeepLink(
    link: { userId?: string; pushTag?: string; joinCall: boolean },
    accounts: readonly {
        userId: string;
        pushTag?: string;
        pwaPushTags?: readonly string[];
    }[],
): { userId: string | undefined; joinCall: boolean } {
    const tag = link.pushTag;
    const tagged = tag
        ? accounts.find(
              (a) => a.pushTag === tag || a.pwaPushTags?.includes(tag),
          )?.userId
        : undefined;
    const userId = link.userId ?? tagged;
    return {
        userId,
        joinCall: link.joinCall && !!tagged && tagged === userId,
    };
}
