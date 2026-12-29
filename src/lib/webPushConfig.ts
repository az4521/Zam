// The Sygnal `webpush` app this deployment sends Web Push through: its notify
// endpoint, VAPID public key and app id. Browsers use it, and so do UnifiedPush
// registrations on the "relay" route (utils/pushRoute.ts).

import { runtimeConfig } from "$lib/runtimeConfig";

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

export function vapidPublicKey(): string | null {
    const configured = runtimeConfig().webPushVapidPublicKey;
    return configured === undefined ? BUILD_VAPID_PUBLIC_KEY : configured;
}

/** The Sygnal app_id this deployment's web push pushers use. */
export function webPushAppId(): string {
    return runtimeConfig().webPushAppId ?? BUILD_APP_ID;
}
