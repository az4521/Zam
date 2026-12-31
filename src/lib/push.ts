/**
 * Push notification integration for Android. Two transports:
 *   - Google: encrypted Web Push where it works (initFcmWebPush), else FCM
 *     messages via Capacitor, delivered through a Sygnal push gateway;
 *   - UnifiedPush via a distributor app the user picks (ntfy, NextPush, ...),
 *     by one of the routes in utils/pushRoute.ts (see unifiedPush.ts). No Google
 *     services needed.
 *
 * On startup (after login), call initPush(). It will:
 *   1. Request notification permission
 *   2. Pick the transport (Settings → Notifications → Push service)
 *   3. Get the FCM token / UnifiedPush endpoint
 *   4. Register a Matrix pusher with the homeserver pointing at the gateway
 */

import { Capacitor } from "@capacitor/core";
import { PushNotifications, type Token } from "@capacitor/push-notifications";
import {
    checkPusherGateway,
    mergeGatewayStatus,
    type PusherGatewayStatus,
} from "$lib/utils/pusherVerification";
import { initWebPush } from "$lib/webPush";
import { webPushAppId, webPushGatewayUrl } from "$lib/webPushConfig";
import {
    accountPusher,
    confirmDirect,
    fallbackProblem,
    hasWrongVapid,
    loadServers,
    pushRouteState,
    routeProblem,
    setPushRoutePref,
    showRoute,
    testRelayIfDue,
    unifiedPushRoute,
    unifiedPushVapid,
} from "$lib/pushRoutes.svelte";
import type { PushAddress, PushRoutePref } from "$lib/utils/pushRoute";
import { nativeNotificationIds } from "$lib/utils/nativeNotificationId";
import { accountsState, ensurePushTag } from "$lib/stores/accounts.svelte";
import { pushTagPayload } from "$lib/utils/pushTag";
import { navigateToRoom } from "$lib/stores/rooms.svelte";
import { isIos } from "$lib/utils/mobileNative";
import { forgetIosApns, probeIosApns } from "$lib/iosApns";
import { notificationBodyHidden } from "$lib/stores/settings.svelte";
import { iosNotificationHookCall } from "$lib/utils/iosNotificationAction";
import { t } from "$lib/i18n";
import {
    getIosSideloadPushConfig,
    refreshPwaPushTags,
    setIosSideloadPushConfig,
} from "$lib/iosSideloadPush";
import {
    validateBarkUrl,
    validateNtfyUrl,
    validateNtfyToken,
    iosSideloadAppId,
    buildIosSideloadPusherData,
    IOS_BARK_APP_ID,
    IOS_NTFY_APP_ID,
    type IosSideloadPushConfig,
} from "$lib/utils/iosSideloadPush";
import {
    removeOtherPushers,
    resetOtherPushers,
    stopOtherPushers,
    syncOtherPushers,
    type AccountPusher,
    type PusherApp,
} from "$lib/otherAccountPushers";
import {
    openDesktopPushAccount,
    forgetDesktopPushAccount,
    desktopPushSignedIn,
    getDesktopPushStatus,
    hasDesktopPush,
    isWindowsPush,
    onDesktopPushAck,
    onDesktopPushStatus,
    type DesktopPushStatus,
} from "$lib/desktopPush";
import {
    getPushProviderPref,
    getUnifiedPushStatus,
    onUnifiedPushEvents,
    registerUnifiedPush,
    resolvePushProvider,
    setPushProviderPref,
    unregisterUnifiedPush,
    type PushProviderPref,
    type UnifiedPushStatus,
} from "$lib/unifiedPush";

// URL of your Sygnal push gateway's notify endpoint, e.g.
//   https://sygnal.example.com/_matrix/push/v1/notify
// Set at build time via the VITE_PUSH_GATEWAY_URL env var, or edit the fallback
// below. The example placeholder counts as "not configured".
//
// Sygnal is the standard Matrix push gateway (https://github.com/matrix-org/sygnal);
// configure an `apps` entry with type `gcm`/`fcm_v1`, app_id `moe.crafty.matrix`,
// and your Firebase credentials there.
const PUSH_GATEWAY_URL =
    (import.meta.env as Record<string, string | undefined>)
        .VITE_PUSH_GATEWAY_URL ||
    "https://sygnal.crafty.moe/_matrix/push/v1/notify";

// Must match the app_id configured for this app in Sygnal. UnifiedPush pushers
// use it too: Matrix gateways for UnifiedPush ignore the app_id. The iOS app
// pushes through APNs, a separate Sygnal `apns` app entry (bundle id
// moe.crafty.matrix, with the APNs key), so it needs its own app_id, and so does
// Windows (sygnal/zam_wns_pushkin.py). A build signed with your own team has
// its own bundle id and APNs key, so its own Sygnal app: VITE_IOS_APNS_APP_ID.
const APP_ID = isIos()
    ? (import.meta.env as Record<string, string | undefined>)
          .VITE_IOS_APNS_APP_ID || "moe.crafty.matrix.ios"
    : isWindowsPush()
      ? "moe.crafty.matrix.windows"
      : "moe.crafty.matrix";

// Prefix of the pusher's device_display_name; stale-pusher cleanup and the
// debug check match on it.
const DEVICE_LABEL = isIos() ? "iOS" : hasDesktopPush() ? "Desktop" : "Android";

// FCM push is only attempted when a real gateway is configured. Builds shipped
// WITHOUT a Firebase google-services.json are caught natively instead
// (UnifiedPushPlugin.fcmAvailable): calling into FCM with no Firebase config
// throws ("Default FirebaseApp is not initialized"). UnifiedPush needs neither
// and is gated on neither.
const PUSH_ENABLED = !PUSH_GATEWAY_URL.includes("sygnal.example.com");

/** This device's pushers. An encrypted UnifiedPush one has the Web Push app id. */
const pusherAppIds = () => [APP_ID, webPushAppId()];
const pusherApp = (): PusherApp => ({
    appIds: pusherAppIds(),
    deviceName: (deviceId) => `${DEVICE_LABEL} (${deviceId})`,
});

/** One address for the whole app (WNS, FCM), as every account's. */
function sharedPushers(endpoint: string): AccountPusher[] {
    return accountsState.registry.accounts.map(({ userId }) => ({
        userId,
        pusher: {
            kind: "http",
            app_id: APP_ID,
            pushkey: endpoint,
            data: {
                url: PUSH_GATEWAY_URL,
                format: "event_id_only",
                ...pushTagPayload(ensurePushTag(userId)),
            },
        },
    }));
}

let pushInitialised = false;

// Which transport this session's pusher went through, so teardown undoes the
// right one. null until initPush picked one.
let activeProvider: "fcm" | "unifiedpush" | "ios-bark" | "ios-ntfy" | null =
    null;
let stopUnifiedPushEvents: (() => Promise<void>) | null = null;
let stopDesktopPushStatus: (() => void) | null = null;
let stopDesktopPushAck: (() => void) | null = null;

// The pushkey (FCM token or UnifiedPush endpoint) we actually registered this
// run. Kept so unregister can delete the RIGHT pusher — deleting with an empty
// pushkey is a no-op (or, worse, matches nothing) and leaves a stale pusher
// pointing at the gateway.
let registeredPushkey: string | null = null;
// The gateway that pushkey was registered against, so an endpoint event that
// changes nothing doesn't re-register.
let registeredGateway: string | null = null;
let registeredAppId: string | null = null;
let registeredDataSig: string | null = null;

// ── Diagnostics ────────────────────────────────────────────────────────────
// Live snapshot of what push setup did this session, surfaced in Settings →
// Debug Info so push can be diagnosed on devices with no dev console.

export interface PushDebugState {
    native: boolean;
    gatewayUrl: string;
    pushEnabled: boolean;
    permission: string; // "granted" | "denied" | "prompt" | "unknown"
    fcmToken: string | null;
    pusherRegistered: boolean;
    lastError: string | null;
    // Set when the homeserver reports our pusher routing to a gateway other
    // than the one we asked for (SEC-L4). Not a registration failure, so kept
    // separate from lastError.
    gatewayWarning: string | null;
    /** The transport initPush picked: "fcm" | "unifiedpush" | "none". */
    provider: string | null;
    upDistributor: string | null;
    upEndpoint: string | null;
    /** Where the homeserver sends pushes for upEndpoint: a gateway, or the
     *  endpoint itself when it encrypts them. */
    upGateway: string | null;
}

export const pushDebug: PushDebugState = {
    native: Capacitor.isNativePlatform(),
    gatewayUrl: PUSH_GATEWAY_URL,
    pushEnabled: PUSH_ENABLED,
    permission: "unknown",
    fcmToken: null,
    pusherRegistered: false,
    lastError: null,
    gatewayWarning: null,
    provider: null,
    upDistributor: null,
    upEndpoint: null,
    upGateway: null,
};

export async function initPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    if (hasDesktopPush()) return initDesktopPush(matrixClient);
    if (!Capacitor.isNativePlatform()) return;
    if (pushInitialised) return;
    pushInitialised = true;

    try {
        // Only a build signed with the aps-environment entitlement gets APNs
        // pushes (iosApns.ts); the sideloaded one picks a relay instead.
        if (isIos() && !(await probeIosApns())) {
            await initIosSideloadPush(matrixClient);
            return;
        }

        // Request permission. These calls only touch POST_NOTIFICATIONS, not
        // Firebase, so they are safe whichever transport ends up in use.
        let permission = await PushNotifications.checkPermissions();
        if (permission.receive === "prompt") {
            permission = await PushNotifications.requestPermissions();
        }
        pushDebug.permission = permission.receive;
        if (permission.receive !== "granted") {
            // Not latched: granting later from Settings re-runs this.
            pushInitialised = false;
            pushDebug.lastError = "Notification permission not granted";
            console.warn("[push] Notification permission denied");
            return;
        }

        // iOS has one transport: APNs through @capacitor/push-notifications
        // (initFcm; the plugin hands back an APNs token there).
        if (isIos()) {
            pushDebug.provider = "apns";
            await initFcm(matrixClient, await getUnifiedPushStatus());
            return;
        }

        const status = await getUnifiedPushStatus(
            matrixClient.getUserId() ?? undefined,
        );
        const provider = resolvePushProvider(
            getPushProviderPref(),
            status,
            PUSH_ENABLED,
        );
        pushDebug.provider = provider.kind;
        if (provider.kind === "unifiedpush") {
            await initUnifiedPush(matrixClient, provider.distributor, status);
        } else if (provider.kind === "fcm") {
            await initFcm(matrixClient, status);
        } else {
            // Not latched either: after installing a distributor, picking it
            // in Settings retries.
            pushInitialised = false;
            pushDebug.lastError =
                "No push service available: FCM can't run on this device/build and no UnifiedPush distributor is selected";
            console.info("[push] No push transport available - push disabled.");
        }
    } catch (err) {
        pushInitialised = false;
        activeProvider = null;
        pushDebug.lastError = "Push init failed: " + String(err);
        console.warn("[push] Push init failed - continuing without push.", err);
    }
}

/** An account's address may need a new registration a few times (another route,
 *  then another gateway), but a shell or service that never does as asked must
 *  not make this go on. */
const MAX_REREGISTERS = 3;

/**
 * Keep the pushers of all accounts in step with their UnifiedPush registrations.
 * `register` asks for registrations for these server keys; new addresses then
 * come through `update`.
 */
function followAddresses(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    userId: string,
    register: (vapids: Record<string, string | null>) => Promise<unknown>,
    /** Stands in for the address of an account that has none yet. */
    missing?: (userId: string) => PushAddress,
) {
    let addresses = new Map<string, PushAddress>();
    let reregisters = 0;
    let stopped = false;
    let testing = false;
    const vapids = () =>
        Object.fromEntries(
            [
                userId,
                ...accountsState.registry.accounts.map((a) => a.userId),
            ].map((id) => [
                id,
                unifiedPushVapid(id, addresses.get(id) ?? missing?.(id)),
            ]),
        );
    const apply = async (mayRegister = true): Promise<void> => {
        if (stopped) return;
        const usable = [...addresses.values()].filter((a) => !hasWrongVapid(a));
        if (
            mayRegister &&
            usable.length < addresses.size &&
            reregisters++ < MAX_REREGISTERS
        )
            void register(vapids()).catch((err) =>
                console.warn("[push] could not register again:", err),
            );
        const pushers: AccountPusher[] = [];
        const without: string[] = [];
        const toTest = usable.find((a) => a.fcmToken !== undefined && a.p256dh);
        if (toTest && !testing) {
            testing = true;
            // Not waited for: until it is known, pushes come as they did.
            void testRelayIfDue(toTest)
                .finally(() => (testing = false))
                .then((tested) => (tested ? apply() : undefined))
                .catch((err) =>
                    console.warn("[push] relay test push failed:", err),
                );
        }
        for (const address of usable) {
            const route = unifiedPushRoute(address.userId, address);
            // Plain FCM, and Firebase has not said where to yet.
            if (route === "gateway" && address.fcmToken === null) continue;
            const pusher =
                route &&
                accountPusher(matrixClient, route, address, APP_ID, () => {
                    void apply();
                });
            if (address.userId !== userId) {
                if (pusher) pushers.push(pusher);
                else without.push(address.userId);
                continue;
            }
            pushDebug.upEndpoint = address.endpoint;
            pushDebug.upGateway = pusher
                ? String(pusher.pusher.data.url)
                : null;
            if (!route || !pusher) {
                showRoute(null, address, routeProblem(address));
                pushDebug.lastError = "The chosen push route is not possible";
                await removeOwnPushers(matrixClient);
                continue;
            }
            const waits = !!pusher.confirmed;
            const problem = fallbackProblem(userId, route, address);
            showRoute(route, address, problem, waits);
            await registerPusherCustom(
                matrixClient,
                pusher.pusher.app_id,
                pusher.pusher.pushkey,
                pusher.pusher.data,
                String(pusher.pusher.data.url),
                pusher.pusher.kind,
                pusher.confirmed &&
                    (async (again) => {
                        const ok = await pusher.confirmed!(again);
                        if (
                            !stopped &&
                            registeredPushkey === pusher.pusher.pushkey
                        )
                            showRoute(
                                route,
                                address,
                                ok ? problem : "unconfirmed",
                            );
                        return ok;
                    }),
            );
        }
        void syncOtherPushers(userId, pushers, pusherApp(), without);
    };
    return {
        vapids,
        apply,
        set(list: PushAddress[]) {
            addresses = new Map(list.map((a) => [a.userId, a]));
        },
        update(address: PushAddress) {
            addresses.set(address.userId, address);
            return apply();
        },
        /** Change each address held, and use them as they are then. */
        edit(change: (address: PushAddress) => PushAddress) {
            for (const [id, a] of addresses) addresses.set(id, change(a));
            return apply();
        },
        forget(id: string) {
            addresses.delete(id);
        },
        stop() {
            stopped = true;
        },
    };
}

let addressFollower: ReturnType<typeof followAddresses> | null = null;

/** Remove every pusher this device has for the open account. */
async function removeOwnPushers(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    await deleteRegisteredPusher(matrixClient);
    const deviceId = matrixClient.getDeviceId();
    if (deviceId) await removeStaleDevicePushers(matrixClient, deviceId, "");
}

/** Settings: send pushes another way. */
export async function switchPushRoute(
    matrixClient: import("matrix-js-sdk").MatrixClient | null,
    pref: PushRoutePref,
): Promise<void> {
    setPushRoutePref(pref);
    if (!matrixClient) return;
    if (!Capacitor.isNativePlatform() && !hasDesktopPush())
        return initWebPush(matrixClient);
    if (!activeProvider && !hasDesktopPush()) return;
    await stopTransport();
    pushDebug.lastError = null;
    pushDebug.gatewayWarning = null;
    await initPush(matrixClient);
}

/**
 * Desktop: the main process holds the registration (electron/desktopPush.cjs)
 * and reports the endpoint; this keeps the account's pusher in step with it.
 */
async function initDesktopPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    if (pushInitialised) return;
    const userId = matrixClient.getUserId();
    if (!userId) return;
    pushInitialised = true;
    const accounts = accountsState.registry.accounts.map((a) => a.userId);
    let vapids: Record<string, string | null> | undefined;
    if (!isWindowsPush()) {
        const follower = (addressFollower = followAddresses(
            matrixClient,
            userId,
            (keys) => openDesktopPushAccount(userId, accounts, keys),
        ));
        const [before] = await Promise.all([
            getDesktopPushStatus().catch(() => null),
            loadServers(matrixClient),
        ]);
        // Signed out meanwhile.
        if (addressFollower !== follower) return;
        follower.set(before?.accounts ?? []);
        vapids = follower.vapids();
        stopDesktopPushAck = onDesktopPushAck((ack) => {
            confirmDirect(matrixClient, ack).catch((err) =>
                console.warn("[push] could not confirm the test push:", err),
            );
        });
    }
    // One status at a time, so an older one can't finish last.
    let applying = Promise.resolve();
    const apply = (status: DesktopPushStatus) =>
        (applying = applying.then(async () => {
            // Signed out or switched off meanwhile.
            if (!stopDesktopPushStatus) return;
            // Another account's endpoint, from before this one was opened.
            if (status.userId !== undefined && status.userId !== userId) return;
            await applyDesktopPush(matrixClient, status);
        }));
    stopDesktopPushStatus = onDesktopPushStatus((s) => void apply(s));
    const status = await openDesktopPushAccount(userId, accounts, vapids).catch(
        () => null,
    );
    if (status) await apply(status);
    desktopPushSignedIn();
}

/** On at some point since Zam started: switching it off then has the other
 *  accounts' pushers to remove. */
let desktopPushWasOn = false;

async function applyDesktopPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    status: DesktopPushStatus,
): Promise<void> {
    const gateway = isWindowsPush() ? PUSH_GATEWAY_URL : status.gateway;
    pushDebug.provider = status.enabled ? "unifiedpush" : "none";
    pushDebug.upDistributor = status.distributor;
    pushDebug.upEndpoint = status.endpoint;
    pushDebug.upGateway = gateway;
    pushDebug.lastError = status.error;
    const userId = matrixClient.getUserId() ?? "";
    if (status.enabled && status.endpoint && gateway) {
        activeProvider = "unifiedpush";
        if (isWindowsPush())
            await registerPusher(matrixClient, status.endpoint, gateway);
    }
    if (status.enabled) {
        desktopPushWasOn = true;
        if (isWindowsPush())
            void syncOtherPushers(
                userId,
                status.endpoint ? sharedPushers(status.endpoint) : [],
                pusherApp(),
            );
        else {
            const own: PushAddress[] =
                status.endpoint && gateway
                    ? [
                          {
                              userId,
                              endpoint: status.endpoint,
                              gateway,
                              p256dh: status.p256dh,
                              auth: status.auth,
                              vapid: status.vapid,
                          },
                      ]
                    : [];
            addressFollower?.set([
                ...(status.accounts ?? []).filter((a) => a.userId !== userId),
                ...own,
            ]);
            await addressFollower?.apply();
        }
        // With no endpoint yet, the distributor will report one.
        if (status.error !== "UNREGISTERED") return;
    } else if (desktopPushWasOn) {
        desktopPushWasOn = false;
        void removeOtherPushers(userId, pusherApp());
    }
    if (!isWindowsPush()) showRoute(null, null);
    // Also clears a pusher this account kept from before it was switched off
    // under another account.
    await removeOwnPushers(matrixClient);
}

/** The notification permission on iOS, asking first when `ask` and undecided. */
async function iosNotificationPermission(ask: boolean): Promise<string> {
    try {
        let permission = await PushNotifications.checkPermissions();
        if (ask && permission.receive === "prompt") {
            permission = await PushNotifications.requestPermissions();
        }
        return permission.receive;
    } catch {
        return "unknown";
    }
}

/** "Hide message text" as sent with the last Bark / ntfy pusher, or null. */
let iosRegisteredHideBody: boolean | null = null;

/**
 * Follow the "hide message text" setting on iOS: the Bark / ntfy relay only
 * sees text when the pusher sends content, and is told to leave it out there.
 * Re-registers the pusher when the value differs from the registered one.
 */
export async function syncIosSideloadHideBody(
    matrixClient: import("matrix-js-sdk").MatrixClient | null,
    hide: boolean,
): Promise<void> {
    if (!isIos() || !matrixClient) return;
    if (iosRegisteredHideBody === null || iosRegisteredHideBody === hide)
        return;
    pushInitialised = false;
    await initPush(matrixClient);
}

async function initIosSideloadPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    const config = getIosSideloadPushConfig();
    // Lets a call tapped in the push PWA join (resolveZamDeepLink).
    void refreshPwaPushTags(matrixClient);
    // Bark, ntfy and the push PWA post through their own apps, so this
    // permission does not gate delivery. It covers what Zam shows itself: the
    // icon badge (appBadge.ts) and its own notifications. Asked once a push
    // mode is chosen, which is when notifications are clearly wanted.
    pushDebug.permission = await iosNotificationPermission(
        config.mode !== "off",
    );

    if (config.mode === "bark" || config.mode === "ntfy") {
        const validation =
            config.mode === "bark"
                ? validateBarkUrl(config.barkUrl)
                : validateNtfyUrl(config.ntfyUrl);

        if (!validation.ok) {
            pushDebug.lastError = `Invalid ${config.mode} push URL`;
            pushDebug.provider = config.mode;
            pushDebug.pusherRegistered = false;
            pushInitialised = false;
            await removeStaleDevicePushersCustom(
                matrixClient,
                matrixClient.getDeviceId() || "",
                [APP_ID, IOS_BARK_APP_ID, IOS_NTFY_APP_ID],
                null,
            );
            return;
        }

        let ntfyTokenVal = "";
        if (config.mode === "ntfy") {
            const tRes = validateNtfyToken(config.ntfyToken);
            if (!tRes.ok) {
                pushDebug.lastError = "Invalid ntfy token";
                pushDebug.provider = "ntfy";
                pushDebug.pusherRegistered = false;
                pushInitialised = false;
                await removeStaleDevicePushersCustom(
                    matrixClient,
                    matrixClient.getDeviceId() || "",
                    [APP_ID, IOS_BARK_APP_ID, IOS_NTFY_APP_ID],
                    null,
                );
                return;
            }
            ntfyTokenVal = tRes.token;
        }

        const validUrl = validation.url;
        activeProvider = config.mode === "bark" ? "ios-bark" : "ios-ntfy";
        pushDebug.provider = config.mode;
        pushDebug.lastError = null;

        const appId = iosSideloadAppId(config.mode)!;
        const userId = matrixClient.getUserId();
        const fullConfig: IosSideloadPushConfig = {
            ...config,
            ...(config.mode === "bark"
                ? { barkUrl: validUrl }
                : { ntfyUrl: validUrl, ntfyToken: ntfyTokenVal }),
        };
        const data = buildIosSideloadPusherData(
            fullConfig,
            PUSH_GATEWAY_URL,
            userId ? ensurePushTag(userId) : null,
            notificationBodyHidden(),
        );

        await registerPusherCustom(
            matrixClient,
            appId,
            validUrl,
            data,
            PUSH_GATEWAY_URL,
        );
        iosRegisteredHideBody = notificationBodyHidden();
    } else {
        iosRegisteredHideBody = null;
        // "off" or "pwa"
        await removeStaleDevicePushersCustom(
            matrixClient,
            matrixClient.getDeviceId() || "",
            [APP_ID, IOS_BARK_APP_ID, IOS_NTFY_APP_ID],
            null,
        );
        activeProvider = null;
        pushDebug.provider = config.mode === "pwa" ? "pwa" : "none";
        pushDebug.pusherRegistered = false;
        pushDebug.lastError = null;
        pushInitialised = false;
    }
}

/**
 * Google. It also takes Web Push, which it can't read: this app then registers
 * with Play services as its own UnifiedPush distributor
 * (embedded-fcm-distributor), and the routes are those of UnifiedPush. Plain FCM
 * messages are the fallback: an account keeps them until its encrypted pushes
 * are known to arrive, and gets them back when they stop working.
 */
async function initFcm(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    status: UnifiedPushStatus,
): Promise<void> {
    activeProvider = "fcm";
    const own = status.fcmDistributor ?? null;
    const encrypted = !!own && pushRouteState.pref !== "gateway";
    if (own && !encrypted) {
        if (status.savedDistributor === own) await unregisterUnifiedPush();
        showRoute("gateway", null);
    }
    const onToken = encrypted
        ? await initFcmWebPush(matrixClient, own, status)
        : async (token: string) => {
              await registerPusher(matrixClient, token, PUSH_GATEWAY_URL);
              if (!isIos())
                  void syncOtherPushers(
                      matrixClient.getUserId() ?? "",
                      sharedPushers(token),
                      pusherApp(),
                  );
          };
    // Signed out meanwhile.
    if (!onToken || activeProvider !== "fcm") return;

    PushNotifications.addListener("registration", async (token: Token) => {
        // Never log the token itself: it's a long-lived device-correlating
        // credential, and anything on the console is reachable through adb,
        // remote debugging and crash reporters. Settings → Debug Info shows
        // a truncated form when a human actually needs to compare it.
        console.log("[push] FCM registration received");
        // APNs tokens are hex; the plugin formats them in upper case.
        const pushkey = isIos() ? token.value.toLowerCase() : token.value;
        pushDebug.fcmToken = pushkey;
        await onToken(pushkey);
    });

    PushNotifications.addListener("registrationError", (err) => {
        if (isIos()) forgetIosApns();
        pushDebug.lastError = "FCM registration error: " + JSON.stringify(err);
        console.error("[push] Registration error:", err);
    });

    // Foreground notifications: the OS won't show them automatically, so we
    // could show an in-app toast here if desired. For now just note that one
    // arrived — the payload carries room/sender/message metadata and must
    // not reach the console.
    PushNotifications.addListener("pushNotificationReceived", () => {
        console.log("[push] Foreground notification received");
    });

    // User tapped a notification
    PushNotifications.addListener(
        "pushNotificationActionPerformed",
        (action) => {
            if (isIos()) {
                runIosNotificationAction(
                    action.actionId,
                    action.notification.data,
                    action.inputValue,
                );
                return;
            }
            const roomId = action.notification.data?.room_id;
            // event_id_only FCM data carries the event; thread it so the tap
            // jumps to the exact message, not just the room.
            const eventId = action.notification.data?.event_id;
            if (roomId) {
                // Navigate to the room (switching space if needed).
                navigateToRoom(roomId, eventId);
            }
        },
    );

    // Register with FCM last — triggers the 'registration' event with the
    // token. Throws if Firebase isn't configured (caught in initPush).
    await PushNotifications.register();
}

/** For seconds after Google gave out an address, some of its servers answer
 *  "410 Gone" for it (seen for up to 9), and homeservers and relays then drop
 *  the pusher for good. */
const SETTLE_MS = 20_000;

/** Have the pushers set again, though they are the same. */
function forgetAppliedPushers(): void {
    registeredPushkey = null;
    resetOtherPushers();
}

/** Web Push through Google. Returns what to do with the token for plain FCM
 *  messages, or null when the account was left meanwhile. */
async function initFcmWebPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    own: string,
    status: UnifiedPushStatus,
): Promise<((token: string) => Promise<void>) | null> {
    const userId = matrixClient.getUserId();
    if (!userId) return null;
    const accounts = accountsState.registry.accounts.map((a) => a.userId);
    const everyone = [...new Set([userId, ...accounts])];
    let fcmToken: string | null = null;
    const viaGoogle = (a: PushAddress): PushAddress => ({
        ...a,
        gateway: PUSH_GATEWAY_URL,
        fcmToken,
    });
    /** Good for plain messages only. */
    const plain = (id: string) =>
        viaGoogle({ userId: id, endpoint: "", gateway: null });
    // Only Automatic falls back: another choice is never swapped for plain FCM.
    const fallsBack = pushRouteState.pref === "auto";

    const register = (vapids: Record<string, string | null>) =>
        registerUnifiedPush(own, userId, accounts, vapids);
    const follower = (addressFollower = followAddresses(
        matrixClient,
        userId,
        register,
        plain,
    ));
    await loadServers(matrixClient, true);
    if (addressFollower !== follower) return null;

    const noAddress = (reason: string) => {
        pushDebug.lastError = "No Web Push address from Google: " + reason;
        console.warn("[push] no Web Push address from Google:", reason);
        if (!fallsBack) {
            // One it gave before still works.
            if (!pushRouteState.route) showRoute(null, null, "noAddress");
            return;
        }
        // One made for another sender is of no use without its successor.
        void follower
            .edit((a) => (hasWrongVapid(a) ? plain(a.userId) : a))
            .then(() => {
                if (pushRouteState.route === "gateway")
                    showRoute("gateway", pushRouteState.address, "plain");
            });
    };
    const held = new Map(
        (status.savedDistributor === own ? (status.accounts ?? []) : []).map(
            (a) => [a.userId, viaGoogle(a)],
        ),
    );
    const settled = new Set([...held.values()].map((a) => a.endpoint));
    const newest = new Map<string, string>();
    const take = async (address: PushAddress) => {
        const { userId: id, endpoint } = address;
        newest.set(id, endpoint);
        if (settled.has(endpoint)) return follower.update(viaGoogle(address));
        // Plain FCM meanwhile. Another choice has nothing to stand in.
        await follower.update(fallsBack ? plain(id) : viaGoogle(address));
        await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
        if (addressFollower !== follower || newest.get(id) !== endpoint) return;
        settled.add(endpoint);
        if (!fallsBack) forgetAppliedPushers();
        await follower.update(viaGoogle(address));
    };
    stopUnifiedPushEvents = await onUnifiedPushEvents(userId, {
        onEndpoint: (address) => {
            console.log("[push] Web Push address received from Google");
            void take({ ...address, userId });
        },
        onOtherEndpoint: ({ userId: other, ...address }) => {
            if (other) void take({ ...address, userId: other });
        },
        onUnregistered: () => {
            if (fallsBack) void follower.update(plain(userId));
            else noAddress("unregistered");
        },
        onFailed: noAddress,
    });
    if (addressFollower !== follower) return null;

    follower.set(
        everyone.flatMap((id) => {
            const last = held.get(id);
            // Made for another sender, it is given up below.
            const address =
                last && !(fallsBack && hasWrongVapid(last))
                    ? last
                    : fallsBack
                      ? plain(id)
                      : null;
            return address ? [address] : [];
        }),
    );
    await follower.apply(false);
    // The addresses come as events. Google gives the same ones again.
    await register(follower.vapids()).catch((err) => noAddress(String(err)));
    return async (token) => {
        fcmToken = token;
        await follower.edit((a) => ({ ...a, fcmToken: token }));
    };
}

/**
 * UnifiedPush: the distributor hands us an endpoint URL, and the pusher depends on
 * the route pushes take to it (utils/pushRoute.ts). The notifications are posted by the same native code as FCM ones, so taps,
 * replies and mark-as-read go through MainActivity as before.
 */
async function initUnifiedPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    distributor: string,
    status: UnifiedPushStatus,
): Promise<void> {
    const userId = matrixClient.getUserId();
    if (!userId) return;
    activeProvider = "unifiedpush";
    pushDebug.upDistributor = distributor;
    const accounts = accountsState.registry.accounts.map((a) => a.userId);
    const register = (vapids: Record<string, string | null>) =>
        registerUnifiedPush(distributor, userId, accounts, vapids);
    const follower = (addressFollower = followAddresses(
        matrixClient,
        userId,
        register,
    ));
    await loadServers(matrixClient);
    // Signed out meanwhile.
    if (addressFollower !== follower) return;

    stopUnifiedPushEvents = await onUnifiedPushEvents(userId, {
        onEndpoint: (address) => {
            console.log("[push] UnifiedPush endpoint received");
            void follower.update({ ...address, userId });
        },
        onOtherEndpoint: ({ userId: other, ...address }) => {
            if (other) void follower.update({ ...address, userId: other });
        },
        onUnregistered: () => {
            follower.forget(userId);
            showRoute(null, null);
            pushDebug.upEndpoint = null;
            pushDebug.upGateway = null;
            pushDebug.lastError =
                "The UnifiedPush distributor dropped this app's registration";
            void deleteRegisteredPusher(matrixClient);
        },
        onFailed: (reason) => {
            pushDebug.lastError = "UnifiedPush registration failed: " + reason;
            console.warn("[push] UnifiedPush registration failed:", reason);
        },
    });

    // Endpoints we already hold (possibly delivered while the app was not
    // running): use them now rather than waiting on the distributor.
    if (status.savedDistributor === distributor) {
        const held = status.accounts ?? [];
        follower.set(
            status.endpoint &&
                status.gateway &&
                !held.some((a) => a.userId === userId)
                ? [
                      ...held,
                      {
                          userId,
                          endpoint: status.endpoint,
                          gateway: status.gateway,
                      },
                  ]
                : held,
        );
        // Those for another server key are replaced below.
        await follower.apply(false);
    }

    // Re-register on every start, as the UnifiedPush spec asks: it is how a
    // distributor that lost its state gets us back. An unchanged endpoint
    // changes no pusher.
    await register(follower.vapids());
}

/**
 * iOS: Sygnal sends `default_payload` as the APNs payload base. The
 * notification service extension (ios/App/NotificationService) only runs for
 * a visible alert with mutable-content, so the pusher carries a placeholder
 * alert that the extension replaces with the real sender and text.
 */
function apnsPayload<T extends object>(
    tagPayload: T,
): T | Record<string, unknown> {
    if (!isIos()) return tagPayload;
    const base =
        (tagPayload as { default_payload?: Record<string, unknown> })
            .default_payload ?? {};
    return {
        default_payload: {
            ...base,
            aps: {
                "mutable-content": 1,
                alert: { body: t("notificationPrivacy.newMessage") },
                sound: "default",
            },
        },
    };
}

/**
 * iOS notification taps and actions reach the same window hooks the Android
 * MainActivity calls. On a cold start AppShell may not have defined them yet,
 * so wait for the hook (every 500 ms, up to 3 minutes, like MainActivity).
 */
function runIosNotificationAction(
    actionId: string,
    data: Record<string, unknown> | undefined,
    inputValue: string | undefined,
): void {
    const call = iosNotificationHookCall(actionId, data, inputValue);
    if (!call) return;
    let attempts = 0;
    const attempt = () => {
        const hook = (window as any)[call.hook];
        if (typeof hook === "function") {
            hook(...call.args);
        } else if (++attempts < 360) {
            setTimeout(attempt, 500);
        }
    };
    attempt();
}

async function registerPusher(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    pushkey: string,
    gatewayUrl: string,
): Promise<void> {
    const data = {
        url: gatewayUrl,
        format: "event_id_only",
        ...apnsPayload(
            pushTagPayload(ensurePushTag(matrixClient.getUserId() || "")),
        ),
    };
    await registerPusherCustom(matrixClient, APP_ID, pushkey, data, gatewayUrl);
}

async function registerPusherCustom(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    appId: string,
    pushkey: string,
    data: Record<string, unknown>,
    gatewayUrl: string,
    kind = "http",
    /** Resolves once the server sends to it: older pushers stay until then. */
    confirmed?: AccountPusher["confirmed"],
): Promise<void> {
    const deviceId = matrixClient.getDeviceId();
    const userId = matrixClient.getUserId();
    if (!deviceId || !userId) return;

    const dataSig = JSON.stringify([kind, data]);
    if (
        pushkey === registeredPushkey &&
        gatewayUrl === registeredGateway &&
        appId === registeredAppId &&
        dataSig === registeredDataSig
    ) {
        return;
    }

    const set = () =>
        (matrixClient as any).setPusher({
            kind,
            app_id: appId,
            app_display_name: "Zam",
            device_display_name: `${DEVICE_LABEL} (${deviceId})`,
            pushkey,
            lang: navigator.language || "en",
            data,
            append: true,
        });
    try {
        await set();
        registeredPushkey = pushkey;
        registeredGateway = gatewayUrl;
        registeredAppId = appId;
        registeredDataSig = dataSig;
        pushDebug.pusherRegistered = true;
        console.log("[push] Pusher registered");

        const targetAppIds = isIos()
            ? [APP_ID, IOS_BARK_APP_ID, IOS_NTFY_APP_ID]
            : pusherAppIds();
        const removeReplaced = () =>
            removeStaleDevicePushersCustom(
                matrixClient,
                deviceId,
                targetAppIds,
                pushkey,
                appId,
            );
        if (confirmed)
            // Not waited for: it takes up to a minute.
            void confirmed(async () => {
                // Not one that was replaced meanwhile.
                if (registeredPushkey === pushkey) await set();
            }).then((ok) => {
                if (ok && registeredPushkey === pushkey)
                    return removeReplaced();
            });
        else await removeReplaced();

        try {
            const status = await verifyPushGateways(matrixClient);
            if (status.status === "mismatch") {
                const warning = `Push gateway mismatch: the homeserver routes this device's pushes to ${status.mismatchedUrls.join(
                    ", ",
                )} instead of ${gatewayUrl}`;
                pushDebug.gatewayWarning = warning;
                console.warn("[push] " + warning);
            } else {
                pushDebug.gatewayWarning = null;
            }
        } catch {
            /* verification is best-effort */
        }
    } catch (err) {
        pushDebug.pusherRegistered = false;
        pushDebug.lastError = "Failed to register pusher: " + String(err);
        console.error("[push] Failed to register pusher:", err);
    }
}

async function removeStaleDevicePushers(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    deviceId: string,
    keep: string,
): Promise<void> {
    const targetAppIds = isIos()
        ? [APP_ID, IOS_BARK_APP_ID, IOS_NTFY_APP_ID]
        : pusherAppIds();
    await removeStaleDevicePushersCustom(
        matrixClient,
        deviceId,
        targetAppIds,
        keep,
    );
}

async function removeStaleDevicePushersCustom(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    deviceId: string,
    appIds: string[],
    keepPushkey: string | null,
    keepAppId?: string,
): Promise<void> {
    try {
        const res = await (matrixClient as any).getPushers();
        const appSet = new Set(appIds);
        for (const p of (res?.pushers ?? []) as any[]) {
            if (
                appSet.has(p.app_id) &&
                p.device_display_name === `${DEVICE_LABEL} (${deviceId})` &&
                typeof p.pushkey === "string" &&
                p.pushkey
            ) {
                const matchesKeep =
                    p.pushkey === keepPushkey &&
                    (!keepAppId || p.app_id === keepAppId);
                if (!matchesKeep) {
                    await deletePusherCustom(
                        matrixClient,
                        p.app_id,
                        p.pushkey,
                    ).catch(() => {});
                }
            }
        }
    } catch {
        /* best-effort */
    }
}

function deletePusher(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    pushkey: string,
): Promise<unknown> {
    return deletePusherCustom(matrixClient, APP_ID, pushkey);
}

function deletePusherCustom(
    matrixClient: import("matrix-js-sdk").MatrixClient,
    appId: string,
    pushkey: string,
): Promise<unknown> {
    return (matrixClient as any).setPusher({
        kind: null,
        app_id: appId,
        pushkey,
        app_display_name: "",
        device_display_name: "",
        lang: "en",
        data: {},
    });
}

async function deleteRegisteredPusher(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    if (!registeredPushkey) return;
    try {
        await deletePusherCustom(
            matrixClient,
            registeredAppId || APP_ID,
            registeredPushkey,
        );
        registeredPushkey = null;
        registeredGateway = null;
        registeredAppId = null;
        registeredDataSig = null;
        pushDebug.pusherRegistered = false;
    } catch {
        /* ignore */
    }
}

/** Stop whichever transport is running; the homeserver is left alone. */
async function stopTransport(): Promise<void> {
    if (activeProvider === "fcm") {
        await PushNotifications.removeAllListeners().catch(() => {});
    }
    stopOtherPushers();
    stopDesktopPushStatus?.();
    stopDesktopPushStatus = null;
    stopDesktopPushAck?.();
    stopDesktopPushAck = null;
    addressFollower?.stop();
    addressFollower = null;
    if (stopUnifiedPushEvents) {
        await stopUnifiedPushEvents().catch(() => {});
        stopUnifiedPushEvents = null;
    }
    activeProvider = null;
    pushInitialised = false;
}

/**
 * Settings → Notifications → Push service. Removes this device's pusher,
 * drops the old transport (including the UnifiedPush registration, unless the
 * same distributor stays in use) and sets push up again with the new choice.
 */
export async function switchPushProvider(
    matrixClient: import("matrix-js-sdk").MatrixClient | null,
    pref: PushProviderPref,
): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    const keepUnifiedPush =
        activeProvider === "unifiedpush" &&
        pref === `up:${pushDebug.upDistributor}`;
    setPushProviderPref(pref);
    if (matrixClient) await deleteRegisteredPusher(matrixClient);
    await stopTransport();
    if (!keepUnifiedPush) {
        await unregisterUnifiedPush();
        pushDebug.upDistributor = null;
        pushDebug.upEndpoint = null;
        pushDebug.upGateway = null;
    }
    pushDebug.provider = null;
    pushDebug.lastError = null;
    pushDebug.gatewayWarning = null;
    if (matrixClient) await initPush(matrixClient);
}

// The Android WebView has no Notification API, so the Settings permission row
// reads and requests the OS permission through the native plugin instead.
function toNotificationPermission(receive: string): NotificationPermission {
    if (receive === "granted" || receive === "denied") return receive;
    return "default";
}

export async function checkNativeNotificationPermission(): Promise<NotificationPermission> {
    try {
        const p = await PushNotifications.checkPermissions();
        pushDebug.permission = p.receive;
        return toNotificationPermission(p.receive);
    } catch {
        return "default";
    }
}

/** The permission as last read since the app started. Counts as granted until
 *  then, so the row that asks for it does not flash in. */
export function lastNativeNotificationPermission(): NotificationPermission {
    if (pushDebug.permission === "unknown") return "granted";
    return toNotificationPermission(pushDebug.permission);
}

/** Read what Settings → Notifications shows before the user gets there, so
 *  that the page does not move once it is open. */
export function preloadNotificationSettings(): void {
    if (!Capacitor.isNativePlatform()) return;
    void checkNativeNotificationPermission();
    void getUnifiedPushStatus();
}

/** Ask for the OS permission, then (if granted) finish push setup that
 *  initPush skipped while it was missing. */
export async function requestNativeNotificationPermission(
    matrixClient: import("matrix-js-sdk").MatrixClient | null,
): Promise<NotificationPermission> {
    let receive: string;
    try {
        receive = (await PushNotifications.requestPermissions()).receive;
    } catch {
        return checkNativeNotificationPermission();
    }
    pushDebug.permission = receive;
    if (receive === "granted" && matrixClient) await initPush(matrixClient);
    return toNotificationPermission(receive);
}

/** On Android each account registers by itself, but for plain FCM messages. */
const hasOwnRegistrations = () =>
    (activeProvider === "unifiedpush" || activeProvider === "fcm") &&
    !hasDesktopPush();

/** Notifications are off on this device: no account gets pushes here. */
export async function disableDevicePush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    if (!Capacitor.isNativePlatform() && !hasDesktopPush()) return;
    const perAccount = hasOwnRegistrations();
    await unregisterPush(matrixClient);
    const userId = matrixClient.getUserId() ?? "";
    for (const a of accountsState.registry.accounts) {
        if (a.userId === userId) continue;
        forgetDesktopPushAccount(a.userId);
        if (perAccount) void unregisterUnifiedPush(a.userId);
    }
    if (!isIos()) await removeOtherPushers(userId, pusherApp());
}

export async function unregisterPush(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<void> {
    if (!Capacitor.isNativePlatform() && !hasDesktopPush()) return;
    const deviceId = matrixClient.getDeviceId();
    if (!deviceId) return;

    // The UnifiedPush registration is this account's own. Before the pusher:
    // signing out does not wait for the homeserver.
    const userId = matrixClient.getUserId();
    if (userId) {
        forgetDesktopPushAccount(userId);
        if (hasOwnRegistrations()) void unregisterUnifiedPush(userId);
    }
    // With those it was about to replace.
    await removeOwnPushers(matrixClient);
    await stopTransport();
}

/**
 * Take every delivered Android notification down.
 *
 * On Android the notifications the user actually sees are posted by
 * MatrixMessagingService (native Java), so none of the page's own close
 * machinery can reach them — nothing in src/ could take a native notification
 * down before this. Capacitor's implementation is NotificationManager
 * .cancelAll(), which covers exactly those.
 *
 * Deliberately separate from unregisterPush: that one returns early when the
 * device id is missing, which has nothing to do with whether there are
 * notifications on screen.
 *
 * Synchronous and fire-and-forget on purpose: this is registered as a
 * notification surface, and the registry's try/catch cannot catch a rejected
 * promise — hence the .catch() here — while an awaited teardown call could
 * hang the way out of a session.
 */
export function clearDeliveredNativeNotifications(): void {
    if (!Capacitor.isNativePlatform()) return;
    PushNotifications.removeAllDeliveredNotifications().catch(() => {});
}

/**
 * Take down `userId`'s Android notifications of rooms that have been read
 * (here or on another device). MatrixMessagingService posts one per account
 * and room (nativeNotificationId.ts); a server that sends no "clear" push
 * would otherwise leave them up after the messages were read. Another
 * account's notification for the same room stays up.
 */
export async function dismissNativeRoomNotifications(
    userId: string | null,
    roomIds: readonly string[],
): Promise<void> {
    if (!Capacitor.isNativePlatform() || roomIds.length === 0) return;
    try {
        const wanted = new Set(
            roomIds.flatMap((r) =>
                nativeNotificationIds(userId, r).map((id) => String(id)),
            ),
        );
        const { notifications } =
            await PushNotifications.getDeliveredNotifications();
        // iOS: APNs picks the request ids, so match the room and account the
        // notification service extension put in userInfo instead.
        const rooms = new Set(roomIds);
        const hits = isIos()
            ? notifications.filter(
                  (n) =>
                      rooms.has(n.data?.room_id) &&
                      (!userId || n.data?.user_id === userId),
              )
            : notifications.filter((n) => wanted.has(String(n.id)));
        if (hits.length > 0)
            await PushNotifications.removeDeliveredNotifications({
                notifications: hits,
            });
    } catch {
        /* best effort: a stale notification is not worth an error */
    }
}

export async function applyIosSideloadPushConfig(
    matrixClient: import("matrix-js-sdk").MatrixClient | null,
    config: IosSideloadPushConfig,
): Promise<void> {
    setIosSideloadPushConfig(config);
    if (matrixClient) {
        await deleteRegisteredPusher(matrixClient);
    }
    await stopTransport();
    pushDebug.lastError = null;
    pushDebug.gatewayWarning = null;
    if (matrixClient && isIos()) {
        await initPush(matrixClient);
    }
}

export interface RegisteredPusher {
    app_id: string;
    app_display_name?: string;
    device_display_name?: string;
    /** The gateway URL the homeserver will POST to (data.url). */
    url?: string;
    /** First/last few chars of the pushkey (FCM token) for identification. */
    pushkeyPreview: string;
}

/**
 * Ask the homeserver which pushers it has registered for this account. This is
 * the source of truth for "did we tell the homeserver about our gateway URL?".
 */
export async function fetchRegisteredPushers(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<RegisteredPusher[]> {
    const res = await (matrixClient as any).getPushers();
    const pushers = (res?.pushers ?? []) as any[];
    return pushers.map((p) => {
        const key: string = p.pushkey ?? "";
        const preview =
            key.length > 16 ? `${key.slice(0, 8)}…${key.slice(-6)}` : key;
        return {
            app_id: p.app_id,
            app_display_name: p.app_display_name,
            device_display_name: p.device_display_name,
            url: p.data?.url,
            pushkeyPreview: preview,
        };
    });
}

/**
 * Re-fetch this account's pushers and verify they route to our configured
 * gateway, covering both the FCM (Android) and webpush (browser) app ids
 * (SEC-L4). Used by Settings to show whether the homeserver honoured the
 * gateway URL we asked for. Never throws: a read failure yields a "none"
 * verdict so the caller can treat it as "nothing to report".
 *
 * UnifiedPush pushers (pushkey = the endpoint URL; an FCM token or webpush
 * key never is one) each route to the gateway paired with THEIR device's
 * distributor, and those of kind webpush to their push server, which only that
 * device knows. So this device's own is checked against the URL it registered,
 * and other devices' are left out rather than flagged as reroutes.
 */
export async function verifyPushGateways(
    matrixClient: import("matrix-js-sdk").MatrixClient,
): Promise<PusherGatewayStatus> {
    try {
        const res = await (matrixClient as any).getPushers();
        const pushers = ((res?.pushers ?? []) as any[]).map((p) => ({
            kind: p.kind as string | undefined,
            app_id: p.app_id as string,
            url: p.data?.url as string | undefined,
            format: p.data?.format as string | undefined,
            default_payload: p.data?.default_payload as unknown,
            device_display_name: p.device_display_name as string | undefined,
            pushkey: typeof p.pushkey === "string" ? p.pushkey : "",
        }));
        const ownDevice = `${DEVICE_LABEL} (${matrixClient.getDeviceId()})`;
        // A UnifiedPush pusher has a URL as its pushkey. Only this device's own
        // one (the current endpoint, or one under our device name) is verified
        // here. Other devices' UnifiedPush pushers route through a gateway only
        // their own device knows, so they are left out. Excluding every APP_ID
        // pusher with a URL-shaped pushkey would also hide a rerouted pusher of
        // ours.
        const isUnifiedPush = (p: {
            kind?: string;
            app_id: string;
            pushkey: string;
        }) =>
            (p.app_id === APP_ID && /^https?:\/\//.test(p.pushkey)) ||
            (pusherAppIds().includes(p.app_id) &&
                /webpush$/.test(p.kind ?? ""));
        const ownUp = pushers.filter(
            (p) =>
                isUnifiedPush(p) &&
                (p.pushkey === registeredPushkey ||
                    p.device_display_name === ownDevice),
        );
        const appIds = isIos()
            ? [APP_ID, IOS_BARK_APP_ID, IOS_NTFY_APP_ID]
            : [APP_ID];
        const allowFullFormat = isIos()
            ? getIosSideloadPushConfig().sendUnencryptedThroughGateway
            : false;
        const viaSygnal = pushers.filter((p) => !isUnifiedPush(p));
        const native = checkPusherGateway(
            PUSH_GATEWAY_URL,
            appIds,
            viaSygnal,
            null,
            allowFullFormat,
        );
        // Web pushers go through their own gateway: a self-hosted deployment
        // sets it in config.json. First in the merge on the web, so the
        // expected URL is the one this app uses.
        const web = checkPusherGateway(
            webPushGatewayUrl(),
            [webPushAppId()],
            viaSygnal,
            null,
            allowFullFormat,
        );
        const sygnal = Capacitor.isNativePlatform()
            ? mergeGatewayStatus(native, web)
            : mergeGatewayStatus(web, native);
        // The pushers list is account-wide and each device keeps its own
        // zam_tag, so the tag is not compared here (it would flag every other
        // device). Our UnifiedPush pushers are only checkable once this device
        // knows the gateway paired with its endpoint.
        if (!ownUp.length || !pushDebug.upGateway) return sygnal;
        return mergeGatewayStatus(
            sygnal,
            checkPusherGateway(pushDebug.upGateway, pusherAppIds(), ownUp),
        );
    } catch {
        return {
            status: "none",
            ours: 0,
            expectedUrl: activePushGatewayUrl(),
            mismatchedUrls: [],
        };
    }
}

export interface GatewayHealth {
    reachable: boolean;
    status: number | null;
    detail: string;
}

/**
 * Probe the Sygnal gateway. Sygnal exposes GET /health (200 when the app/FCM
 * config loaded). We derive the base URL from the configured notify endpoint.
 */
export async function checkGatewayHealth(): Promise<GatewayHealth> {
    let healthUrl: string;
    try {
        const u = new URL(activePushGatewayUrl());
        healthUrl = `${u.origin}/health`;
    } catch {
        return {
            reachable: false,
            status: null,
            detail: "Invalid gateway URL",
        };
    }
    try {
        const res = await fetch(healthUrl, { method: "GET" });
        let body = "";
        try {
            body = (await res.text()).slice(0, 200);
        } catch {
            /* ignore */
        }
        return {
            reachable: res.ok,
            status: res.status,
            detail: res.ok
                ? body || "OK"
                : `HTTP ${res.status}${body ? `: ${body}` : ""}`,
        };
    } catch (err) {
        // Sygnal sends no CORS headers, so from a page origin the readable
        // fetch above always throws even though the gateway answered 200. An
        // opaque no-cors request still resolves when the server responded and
        // rejects only on a real network failure, so it tells the two apart
        // (the status itself stays hidden).
        try {
            await fetch(healthUrl, { method: "GET", mode: "no-cors" });
            return {
                reachable: true,
                status: null,
                detail: "Reachable (status hidden: the gateway sends no CORS headers)",
            };
        } catch {
            /* fall through: genuinely unreachable */
        }
        return {
            reachable: false,
            status: null,
            detail:
                "Unreachable: " +
                (err instanceof Error ? err.message : String(err)),
        };
    }
}

/** The gateway notify endpoint this app's pushes go through: the web build's
 *  can be set by the deployment's config.json. */
export function activePushGatewayUrl(): string {
    return Capacitor.isNativePlatform()
        ? PUSH_GATEWAY_URL
        : webPushGatewayUrl();
}

/** The app_id this app registers its pusher under. */
export function activePushAppId(): string {
    // The open account's own, which is the Web Push one on an encrypted route.
    if (registeredAppId) return registeredAppId;
    return Capacitor.isNativePlatform() ? APP_ID : webPushAppId();
}
