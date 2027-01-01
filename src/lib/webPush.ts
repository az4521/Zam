/**
 * Web Push (PWA) notifications via the standard Web Push API, sent by a Sygnal
 * `webpush` app or by the homeserver itself (utils/pushRoute.ts).
 *
 * Flow:
 *   1. Ask for Notification permission.
 *   2. Subscribe the service worker's PushManager with the VAPID public key of
 *      whoever sends.
 *   3. Register a Matrix pusher whose pushkey is the subscription p256dh key.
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
import { accountsState } from "$lib/stores/accounts.svelte";
import {
    vapidPublicKey,
    webPushAppId,
    webPushGatewayUrl,
} from "$lib/webPushConfig";
import {
    accountPusher,
    directFailed,
    fallbackProblem,
    loadServers,
    pushRouteState,
    serverOf,
    showRoute,
    type PushRouteProblem,
} from "$lib/pushRoutes.svelte";
import {
    removeOtherPushers,
    stopOtherPushers,
    syncOtherPushers,
    type AccountPusher,
} from "$lib/otherAccountPushers";
import {
    chooseRoute,
    routeVapid,
    type PushAddress,
    type PushRoute,
} from "$lib/utils/pushRoute";
import { subscriptionUsesKey, vapidKeyBytes } from "$lib/utils/vapidKey";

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
    // Electron has no push service; the desktop app has push.ts.
    if (window.desktop) return;
    if (Notification.permission !== "granted") return;

    const mine = ++generation;
    const current = () => mine === generation;
    const reg = await navigator.serviceWorker.ready;
    const userId = matrixClient.getUserId() ?? "";
    const deviceId = matrixClient.getDeviceId() ?? "";

    const [confirms] = await Promise.all([
        workerConfirms(reg),
        loadServers(matrixClient),
    ]);
    if (!current()) return;
    const { route, problem } = browserRoute(userId, confirms);
    if (!route) {
        pusherRegistered = false;
        showRoute(null, null, problem);
        await removeStaleWebPushers(matrixClient, deviceId, "");
        void removeOtherPushers(userId, webPusherApp());
        return;
    }

    const key = routeVapid(route, serverOf(userId), vapidPublicKey())!;
    let sub = await reg.pushManager.getSubscription();
    // Made for another sender (another route, or the deployment changed its
    // VAPID key), who can't be the one to send now: replace it. The stale
    // pusher is cleaned up below.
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
    if (!current()) return;

    const json = sub.toJSON();
    const { endpoint } = sub;
    const address = (id: string): PushAddress => ({
        userId: id,
        endpoint,
        gateway: null,
        p256dh: json.keys?.p256dh ?? bufToBase64Url(sub.getKey("p256dh")),
        auth: json.keys?.auth ?? bufToBase64Url(sub.getKey("auth")),
        vapid: key,
        // Servers push after every message sent and chat read, to update the
        // count. iOS shows the placeholder that static/sw.js closes at once as
        // "New message".
        eventsOnly: isIosHomeScreenApp(),
    });
    const pusherOf = (id: string) =>
        accountPusher(matrixClient, route, address(id), webPushAppId(), () => {
            if (current()) void initWebPush(matrixClient).catch(console.error);
        });

    const own = pusherOf(userId);
    if (!own) return;
    showRoute(
        route,
        address(userId),
        problem ?? fallbackProblem(userId, route),
        !!own.confirmed,
    );
    await registerWebPusher(matrixClient, own, deviceId, (ok) => {
        if (current())
            showRoute(route, address(userId), ok ? null : "unconfirmed");
    });
    if (!current()) return;
    // The subscription is the whole browser's: when it changes, the other
    // accounts' pushers have to follow.
    void syncOtherPushers(
        userId,
        accountsState.registry.accounts
            .map((a) => pusherOf(a.userId))
            .filter((p): p is AccountPusher => !!p),
        webPusherApp(),
    );
}

const webPusherApp = () => ({
    appIds: [webPushAppId()],
    deviceName: webPusherDisplayName,
});

/** Each initWebPush replaces the one before. */
let generation = 0;

/**
 * The route for this browser. It has one push subscription for all accounts,
 * made for one sender, so homeservers can only send themselves when all
 * accounts are on the same one.
 */
function browserRoute(
    userId: string,
    workerCanConfirm: boolean,
): { route: PushRoute | null; problem: PushRouteProblem | null } {
    const ids = [
        userId,
        ...accountsState.registry.accounts.map((a) => a.userId),
    ];
    const server = serverOf(userId);
    const shared =
        !!server && ids.every((id) => serverOf(id)?.vapid === server.vapid);
    // Not offered in a browser; and until an old worker is replaced, a homeserver
    // would wait for an answer in vain.
    const pref =
        pushRouteState.pref === "gateway" ||
        (pushRouteState.pref === "direct" && !workerCanConfirm)
            ? "auto"
            : pushRouteState.pref;
    const route = chooseRoute(pref, {
        server: shared && workerCanConfirm ? server : null,
        directFailed: ids.some(directFailed),
        decrypts: true,
        relay: webPushConfigured(),
        ownGateway: false,
        plain: false,
    });
    return {
        route,
        problem: server && !shared ? "mixed" : route ? null : "unsupported",
    };
}

/** Whether the running service worker answers homeservers' test pushes. */
function workerConfirms(reg: ServiceWorkerRegistration): Promise<boolean> {
    return new Promise((resolve) => {
        const worker = reg.active;
        if (!worker) return resolve(false);
        const channel = new MessageChannel();
        const timer = setTimeout(() => resolve(false), 3000);
        channel.port1.onmessage = () => {
            clearTimeout(timer);
            resolve(true);
        };
        worker.postMessage({ type: "CONFIRMS_PUSHERS" }, [channel.port2]);
    });
}

let lastPushkey: string | null = null;

async function registerWebPusher(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    { pusher, confirmed }: AccountPusher,
    deviceId: string,
    onConfirmed: (ok: boolean) => void,
): Promise<void> {
    const url = String(pusher.data.url);
    const set = () =>
        (matrixClient as any).setPusher({
            ...pusher,
            app_display_name: "Zam (Web)",
            // Carries the Matrix device id so a later registration can find
            // this browser's superseded pushers (removeStaleWebPushers). The
            // display name stays between client and homeserver; `data` is
            // forwarded to the push gateway, so the id is not put there.
            device_display_name: webPusherDisplayName(deviceId),
            lang: navigator.language || "en",
            // multi-account: false would delete other users' pushers for this token
            append: true,
        });
    try {
        await set();
        lastPushkey = pusher.pushkey;
        console.log("[webpush] Pusher registered");
        pusherRegistered = true;
        // A rotated subscription leaves the previous p256dh registered, and
        // Sygnal then pushes this device twice for every message.
        const removeReplaced = () =>
            removeStaleWebPushers(matrixClient, deviceId, pusher.pushkey);
        if (confirmed)
            // Not waited for: it takes up to a minute.
            void confirmed(async () => {
                // Not once pushes were turned off, or go another way.
                if (pusherRegistered && lastPushkey === pusher.pushkey)
                    await set();
            }).then((ok) => {
                onConfirmed(ok);
                if (ok) return removeReplaced();
            });
        else await removeReplaced();
        // Re-read the pushers and warn if the homeserver sends our pushes
        // elsewhere than we asked for (SEC-L4). Best-effort: never let a
        // verification read undo a successful registration.
        try {
            const res = await (matrixClient as any).getPushers();
            const list = ((res?.pushers ?? []) as any[])
                // Other devices may take another route.
                .filter((p) => p.pushkey === pusher.pushkey)
                .map((p) => ({
                    app_id: p.app_id as string,
                    url: p.data?.url as string | undefined,
                    format: p.data?.format as string | undefined,
                    default_payload: p.data?.default_payload as unknown,
                }));
            const status = checkPusherGateway(url, [pusher.app_id], list);
            if (status.status === "mismatch") {
                console.warn(
                    `[webpush] Push gateway mismatch: the homeserver routes this device's pushes to ${status.mismatchedUrls.join(
                        ", ",
                    )} instead of ${url}`,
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
    generation++;
    stopOtherPushers();
    showRoute(null, null);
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
