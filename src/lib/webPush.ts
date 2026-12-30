/**
 * Web Push (PWA) notifications via the standard Web Push API + a Sygnal
 * `webpush` app.
 *
 * Flow:
 *   1. Ask for Notification permission.
 *   2. Subscribe the service worker's PushManager with the server's VAPID
 *      public key.
 *   3. Register a Matrix HTTP pusher whose pushkey is the subscription p256dh
 *      key and whose data carries endpoint/auth, in the shape Sygnal's webpush
 *      pushkin expects.
 *
 * Server side you need a Sygnal `apps` entry of type `webpush` with a matching
 * `vapid_private_key` / `vapid_contact_email`, and the public key exposed to
 * the client: config.json `webpush_vapid_public_key` at runtime, or
 * VITE_VAPID_PUBLIC_KEY at build time. See SELF_HOSTING.md.
 *
 * This is the browser/PWA counterpart to push.ts (Capacitor/FCM/Android).
 */

import { Capacitor } from "@capacitor/core";
import { checkPusherGateway } from "$lib/utils/pusherVerification";
import { ensurePushTag } from "$lib/stores/accounts.svelte";
import { pushTagPayload } from "$lib/utils/pushTag";
import { runtimeConfig } from "$lib/runtimeConfig";
import { subscriptionUsesKey, vapidKeyBytes } from "$lib/utils/vapidKey";

// Build-time defaults; config.json overrides each one at runtime.
const BUILD_PUSH_GATEWAY_URL =
    (import.meta.env as Record<string, string | undefined>)
        .VITE_PUSH_GATEWAY_URL ||
    "https://sygnal.crafty.moe/_matrix/push/v1/notify";

const BUILD_VAPID_PUBLIC_KEY =
    (import.meta.env as Record<string, string | undefined>)
        .VITE_VAPID_PUBLIC_KEY ||
    "BHDunEhVBbl-lVD3ICUfxPlIavtUGZtlMQ5fGCgkstZ-bzyINux5N_SNpoO5apHAaPNf5NSBzBIcTBWdZY1trwI";

// app_id for the Sygnal webpush app (distinct from the FCM/Android one).
const BUILD_APP_ID = "moe.crafty.matrix.webpush";

/** The notify endpoint this deployment's web push pushers use. */
export function webPushGatewayUrl(): string {
    return runtimeConfig().pushGatewayUrl ?? BUILD_PUSH_GATEWAY_URL;
}

function vapidPublicKey(): string | null {
    const configured = runtimeConfig().webPushVapidPublicKey;
    return configured === undefined ? BUILD_VAPID_PUBLIC_KEY : configured;
}

/** The Sygnal app_id this deployment's web push pushers use. */
export function webPushAppId(): string {
    return runtimeConfig().webPushAppId ?? BUILD_APP_ID;
}

/** Web push only applies to the browser/PWA build, and needs the platform APIs. */
export function webPushSupported(): boolean {
    return (
        !Capacitor.isNativePlatform() &&
        typeof window !== "undefined" &&
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window
    );
}

export function webPushConfigured(): boolean {
    return !!vapidPublicKey();
}

// Set once this page has registered its pusher, so the service worker is
// posting this account's notifications.
let pusherRegistered = false;

/** Whether web push is delivering this account's notifications here. */
export function webPushDelivers(): boolean {
    return pusherRegistered;
}

/** An iPhone/iPad Home Screen web app (iPadOS reports itself as a Mac). */
export function isIosHomeScreenApp(): boolean {
    if (typeof navigator === "undefined") return false;
    const ios =
        /iP(hone|ad|od)/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return (
        ios &&
        ((navigator as { standalone?: boolean }).standalone === true ||
            matchMedia("(display-mode: standalone)").matches)
    );
}

export interface WebPushDebug {
    supported: boolean;
    configured: boolean;
    permission: string; // granted | denied | default | unsupported
    subscribed: boolean;
    endpoint: string | null;
    error?: string;
}

/** Inspect the live web-push state for Settings → Debug Info. */
export async function readWebPushState(): Promise<WebPushDebug> {
    const base: WebPushDebug = {
        supported: webPushSupported(),
        configured: webPushConfigured(),
        permission:
            typeof Notification !== "undefined"
                ? Notification.permission
                : "unsupported",
        subscribed: false,
        endpoint: null,
    };
    if (!base.supported) return base;
    try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
            base.subscribed = true;
            base.endpoint = sub.endpoint;
        }
    } catch (err) {
        base.error = err instanceof Error ? err.message : String(err);
    }
    return base;
}

function bufToBase64Url(buf: ArrayBuffer | null): string {
    if (!buf) return "";
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Ask for web-push notification permission. Call this from a user gesture
 * (tap/click), which iOS Safari requires before it will show the prompt.
 */
export async function requestWebPushPermission(): Promise<
    NotificationPermission | "unsupported"
> {
    if (!webPushSupported() || !webPushConfigured()) return "unsupported";
    if (Notification.permission !== "default") return Notification.permission;
    return Notification.requestPermission();
}

/**
 * Subscribe to web push and register the pusher. Safe to call repeatedly; it
 * reuses an existing subscription. No-ops when unsupported/unconfigured or
 * notification permission has not already been granted.
 */
export async function initWebPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    if (!webPushSupported() || !webPushConfigured()) return;
    if (Notification.permission !== "granted") return;

    const reg = await navigator.serviceWorker.ready;

    const key = vapidPublicKey()!;
    let sub = await reg.pushManager.getSubscription();
    // The deployment changed its VAPID key: the old subscription can no longer
    // be signed for, so replace it (the stale pusher is cleaned up below).
    if (sub && !subscriptionUsesKey(sub.options?.applicationServerKey, key)) {
        await sub.unsubscribe().catch(() => false);
        sub = null;
    }
    if (!sub) {
        sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: vapidKeyBytes(key).buffer as ArrayBuffer,
        });
    }

    await registerWebPusher(matrixClient, sub);
}

async function registerWebPusher(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    sub: PushSubscription,
): Promise<void> {
    const json = sub.toJSON();
    const endpoint = sub.endpoint;
    const p256dh = json.keys?.p256dh ?? bufToBase64Url(sub.getKey("p256dh"));
    const auth = json.keys?.auth ?? bufToBase64Url(sub.getKey("auth"));
    const deviceId = matrixClient.getDeviceId() ?? "";
    const userId = matrixClient.getUserId();

    try {
        await (matrixClient as any).setPusher({
            kind: "http",
            app_id: webPushAppId(),
            app_display_name: "Zam (Web)",
            // Carries the Matrix device id so a later registration can find
            // this browser's superseded pushers (removeStaleWebPushers). The
            // display name stays between client and homeserver; `data` below
            // is forwarded to the push gateway, so the id is not put there.
            device_display_name: webPusherDisplayName(deviceId),
            // Sygnal's webpush pushkin treats pushkey as the p256dh key.
            pushkey: p256dh,
            lang: navigator.language || "en",
            data: {
                url: webPushGatewayUrl(),
                format: "event_id_only",
                // No pushes that only carry a new unread count, like the one
                // after every message sent. Each push has to show something,
                // and iOS shows the placeholder that static/sw.js closes at
                // once as "New message".
                ...(isIosHomeScreenApp() ? { events_only: true } : {}),
                // Sygnal's webpush pushkin reads endpoint/auth from data and
                // the p256dh key from the Matrix pusher pushkey.
                endpoint,
                auth,
                // Names the account in every push: each account signed in in
                // this browser shares the subscription, and static/sw.js picks
                // the matching session by this (see push.ts for Android). A
                // random per-account tag, not the user id (pushTag.ts).
                ...pushTagPayload(userId ? ensurePushTag(userId) : null),
            },
            // multi-account: false would delete other users' pushers for this token
            append: true,
        });
        console.log("[webpush] Pusher registered");
        pusherRegistered = true;
        // A rotated subscription leaves the previous p256dh registered, and
        // Sygnal then pushes this device twice for every message.
        await removeStaleWebPushers(matrixClient, deviceId, p256dh);
        // Re-read the pushers and warn if the homeserver routed us to a gateway
        // other than the one we asked for (SEC-L4). Best-effort: never let a
        // verification read undo a successful registration.
        try {
            const res = await (matrixClient as any).getPushers();
            const list = ((res?.pushers ?? []) as any[]).map((p) => ({
                app_id: p.app_id as string,
                url: p.data?.url as string | undefined,
                format: p.data?.format as string | undefined,
                default_payload: p.data?.default_payload as unknown,
            }));
            const status = checkPusherGateway(
                webPushGatewayUrl(),
                [webPushAppId()],
                list,
            );
            if (status.status === "mismatch") {
                console.warn(
                    `[webpush] Push gateway mismatch: the homeserver routes this device's pushes to ${status.mismatchedUrls.join(
                        ", ",
                    )} instead of ${webPushGatewayUrl()}`,
                );
            }
        } catch {
            /* verification is best-effort */
        }
    } catch (err) {
        console.error("[webpush] Failed to register pusher:", err);
    }
}

/**
 * The pusher display name: user agent plus the Matrix device id, which
 * removeStaleWebPushers matches on. Without a device id, the user agent alone.
 */
function webPusherDisplayName(deviceId: string): string {
    const ua = navigator.userAgent.slice(0, 80);
    return deviceId ? `${ua.slice(0, 60)} (${deviceId})` : ua;
}

/**
 * Delete this device's web pushers that a previous subscription left behind.
 * Matched on app_id AND this device's id, because every other device signed
 * in to the account registers under the same app_id and must keep its own
 * pusher. The id is in the display name; pushers from before that carry it as
 * `zam_device_id` in their data instead. Pushers with neither are left alone.
 * Best-effort.
 */
async function removeStaleWebPushers(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    deviceId: string,
    keep: string,
): Promise<void> {
    if (!deviceId) return;
    try {
        const res = await (matrixClient as any).getPushers();
        for (const p of (res?.pushers ?? []) as any[]) {
            if (
                p.app_id === webPushAppId() &&
                (p.device_display_name === webPusherDisplayName(deviceId) ||
                    p.data?.zam_device_id === deviceId) &&
                typeof p.pushkey === "string" &&
                p.pushkey &&
                p.pushkey !== keep
            ) {
                // The REAL pushkey is required; an empty one deletes nothing.
                await (matrixClient as any)
                    .setPusher({
                        kind: null,
                        app_id: webPushAppId(),
                        pushkey: p.pushkey,
                        app_display_name: "",
                        device_display_name: "",
                        lang: "en",
                        data: {},
                    })
                    .catch(() => {});
            }
        }
    } catch {
        /* best-effort */
    }
}

/** Remove the web push subscription + pusher (on logout). */
export async function teardownWebPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    if (!webPushSupported()) return;
    pusherRegistered = false;
    try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
            const json = sub.toJSON();
            const p256dh =
                json.keys?.p256dh ?? bufToBase64Url(sub.getKey("p256dh"));
            const pushkeys = new Set([p256dh, sub.endpoint]);
            try {
                await Promise.all(
                    Array.from(pushkeys)
                        .filter(Boolean)
                        .map((pushkey) =>
                            (matrixClient as any).setPusher({
                                kind: null,
                                app_id: webPushAppId(),
                                pushkey,
                                app_display_name: "",
                                device_display_name: "",
                                lang: "en",
                                data: {},
                            }),
                        ),
                );
            } catch {
                /* ignore */
            }
            await sub.unsubscribe();
        }
    } catch {
        /* ignore */
    }
}
