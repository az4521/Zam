/**
 * How a push gets from the homeserver to this device, for the push services
 * that speak Web Push: UnifiedPush and browsers.
 *
 *   direct   the homeserver encrypts it and posts it to the push server
 *            (MSC4174, a "webpush" pusher). Needs a homeserver that can.
 *   relay    the homeserver posts it to our Sygnal, which encrypts it for the
 *            push server.
 *   gateway  the homeserver posts it to the Matrix gateway paired with the push
 *            server, which passes it on as it is. UnifiedPush only.
 *
 * On Android, Google (FCM) takes Web Push too, and has the first two. Its third,
 * under the same name, is a plain FCM message by way of our Sygnal.
 *
 * WNS and the iOS relays have one route each and are not chosen here.
 */
export type PushRoute = "direct" | "relay" | "gateway";
export type PushRoutePref = "auto" | PushRoute;

const PREFS: readonly PushRoutePref[] = ["auto", "direct", "relay", "gateway"];

export function parsePushRoutePref(raw: string | null): PushRoutePref {
    return PREFS.find((p) => p === raw) ?? "auto";
}

/** For push servers without a Matrix gateway of their own. Mirrored in
 *  UnifiedPushService.java and electron/desktopPush.cjs. */
export const PUBLIC_PUSH_GATEWAY =
    "https://matrix.gateway.unifiedpush.org/_matrix/push/v1/notify";

const STABLE = "m.webpush";
const UNSTABLE = "org.matrix.msc4174.webpush";

/** What a homeserver that can send Web Push itself says about it. */
export interface ServerWebPush {
    /** The pusher `kind` it knows. */
    kind: "webpush" | "org.matrix.msc4174.webpush";
    /** Its public key, which a registration is made for. */
    vapid: string;
    /** It sends our pushes, which carry only ids, as not urgent: Google then
     *  holds them back while the phone sleeps. Continuwuity does (26.11). */
    slow?: boolean;
}

/** Read MSC4174 support from `/capabilities`. */
export function serverWebPush(capabilities: unknown): ServerWebPush | null {
    const caps = (capabilities ?? {}) as Record<string, unknown>;
    for (const name of [STABLE, UNSTABLE] as const) {
        const cap = caps[name] as
            { enabled?: unknown; vapid?: unknown } | null | undefined;
        if (cap?.enabled !== true || typeof cap.vapid !== "string") continue;
        const vapid = cap.vapid.replace(/=+$/, "");
        // An uncompressed P-256 point: 65 bytes, the first of them 4.
        if (!/^B[A-Za-z0-9_-]{86}$/.test(vapid)) continue;
        return { kind: name === STABLE ? "webpush" : UNSTABLE, vapid };
    }
    return null;
}

/** An account's registration with the push service. */
export interface PushAddress {
    userId: string;
    endpoint: string;
    /** The Matrix gateway paired with it; null in a browser. */
    gateway: string | null;
    /** The device's keys. Missing from an app shell that can't decrypt. */
    p256dh?: string | null;
    auth?: string | null;
    /** The server key it was registered for. */
    vapid?: string | null;
    /** No pushes that only carry a new unread count: every push to it has to
     *  show something. Only our relay can leave them out. */
    eventsOnly?: boolean;
    /** Only for addresses from Google: the token plain FCM messages go to,
     *  null until it is known. */
    fcmToken?: string | null;
}

export interface RouteFacts {
    server: ServerWebPush | null;
    /** The homeserver offers it, but its test push did not arrive lately. */
    directFailed: boolean;
    /** This device can decrypt a push. */
    decrypts: boolean;
    /** Our Sygnal can send Web Push. */
    relay: boolean;
    /** The push server has a Matrix gateway of its own; null until known. False
     *  in a browser, whose push servers have none. */
    ownGateway: boolean | null;
    /** Plain pushes through a gateway can be received at all. */
    plain: boolean;
}

/** The route to use, or null when the one asked for is not possible: a choice
 *  is never swapped for one that shows more to others. */
export function chooseRoute(
    pref: PushRoutePref,
    facts: RouteFacts,
): PushRoute | null {
    const direct = !!facts.server && facts.decrypts;
    const relay = facts.relay && facts.decrypts;
    switch (pref) {
        case "direct":
            return direct ? "direct" : null;
        case "relay":
            return relay ? "relay" : null;
        case "gateway":
            return facts.plain ? "gateway" : null;
    }
    if (direct && !facts.directFailed) return "direct";
    if (facts.ownGateway && facts.plain) return "gateway";
    if (relay) return "relay";
    return facts.plain ? "gateway" : null;
}

/** The server key to register for: the push server then takes pushes only from
 *  its holder. */
export function routeVapid(
    route: PushRoute | null,
    server: ServerWebPush | null,
    relayVapid: string | null,
): string | null {
    if (route === "direct") return server?.vapid ?? null;
    return route === "relay" ? relayVapid : null;
}

export interface PusherSpec {
    kind: string;
    app_id: string;
    pushkey: string;
    data: Record<string, unknown>;
}

/**
 * The Matrix pusher for a route. `direct` and `relay` share an app id because
 * they share a pushkey: servers keep pushers by pushkey, so removing one under
 * another app id would remove the new one too.
 */
export function pusherSpec(
    route: PushRoute,
    address: PushAddress,
    ids: {
        server: ServerWebPush | null;
        appId: string;
        webPushAppId: string;
        relayUrl: string;
        tagPayload: Record<string, unknown>;
    },
): PusherSpec | null {
    const data = { format: "event_id_only", ...ids.tagPayload };
    const { endpoint, gateway, p256dh, auth, fcmToken } = address;
    const plainKey = fcmToken === undefined ? endpoint : fcmToken;
    if (route === "gateway")
        return gateway && plainKey
            ? {
                  kind: "http",
                  app_id: ids.appId,
                  pushkey: plainKey,
                  data: { url: gateway, ...data },
              }
            : null;
    if (!p256dh || !auth) return null;
    const keyed = { app_id: ids.webPushAppId, pushkey: p256dh };
    if (route === "relay")
        return {
            kind: "http",
            ...keyed,
            // Sygnal's webpush app reads endpoint and auth from here.
            data: {
                url: ids.relayUrl,
                endpoint,
                auth,
                ...data,
                ...(address.eventsOnly ? { events_only: true } : {}),
            },
        };
    return ids.server
        ? {
              kind: ids.server.kind,
              ...keyed,
              data: { url: endpoint, auth, ...data },
          }
        : null;
}

/** The path that confirms a pusher of this kind. */
export function ackPath(kind: ServerWebPush["kind"]): string {
    return kind === "webpush"
        ? "/_matrix/client/v3/pushers/ack"
        : "/_matrix/client/unstable/org.matrix.msc4174/pushers/ack";
}

/** How a push this device sent itself through the relay came (WebPushTest.java).
 *  `slow`: not as an urgent one, so a sleeping phone would get it late. */
export type RelayTestResult = "ok" | "slow" | "lost";

export interface RelayTest {
    /** The relay it was for (relayTestKey). */
    relay: string;
    result: RelayTestResult;
    at: number;
}

const RELAY_OK_MS = 7 * 24 * 60 * 60_000;
const RELAY_RETRY_MS = 24 * 60 * 60_000;

/** Whether to send another test push: never tried with this relay, or long ago. */
export function relayTestDue(
    last: RelayTest | null,
    relay: string,
    now: number,
): boolean {
    if (last?.relay !== relay) return true;
    const age = now - last.at;
    return (
        age < 0 || age > (last.result === "ok" ? RELAY_OK_MS : RELAY_RETRY_MS)
    );
}

/** The request that has the relay send this device a test push. */
export function relayTestRequest(
    address: PushAddress,
    appId: string,
    nonce: string,
): object {
    return {
        notification: {
            // Relays send only pushes about an event as urgent.
            event_id: "$zam-push-test",
            prio: "high",
            devices: [
                {
                    app_id: appId,
                    pushkey: address.p256dh,
                    data: {
                        format: "event_id_only",
                        endpoint: address.endpoint,
                        auth: address.auth,
                        default_payload: { zam_push_test: nonce },
                    },
                },
            ],
        },
    };
}

// ── What each route shows to whom ──────────────────────────────────────────

/** `server`: your homeserver. `relay`: our Sygnal. `gateway`: a Matrix gateway
 *  that is not the push server's. `push`: the push server. */
export type PushHopRole =
    | "server"
    | "relay"
    | "gateway"
    | "push"
    | "device"
    // Companies and apps, shown by name.
    | "Google"
    | "Microsoft"
    | "Apple"
    | "Bark"
    | "ntfy";

/** Push services with one route each. `applePwa`: the push PWA on iOS. */
export type FixedPushRoute = "fcm" | "wns" | "bark" | "ntfy" | "applePwa";

export interface PushHop {
    role: PushHopRole;
    /** Its host, where known. */
    host: string | null;
    /** `ids`: room and message ids, the unread count and this device's tag.
     *  `sealed`: only that a push was sent, when and how big. `full`: it is
     *  the homeserver or this device, which have the message anyway. */
    sees: "full" | "ids" | "sealed";
}

function hostOf(url: string | null | undefined): string | null {
    try {
        return url ? new URL(url).host : null;
    } catch {
        return null;
    }
}

/** The same for the push services without a choice. They all go through our
 *  Sygnal, and only a Web Push to Apple is encrypted. */
export function fixedHops(
    route: FixedPushRoute,
    known: {
        homeserver?: string | null;
        relayUrl?: string | null;
        /** The Bark or ntfy server. */
        appRelayUrl?: string | null;
    },
): PushHop[] {
    const host = hostOf(known.appRelayUrl);
    const carriers: Record<FixedPushRoute, PushHop[]> = {
        fcm: [{ role: "Google", host: null, sees: "ids" }],
        wns: [{ role: "Microsoft", host: null, sees: "ids" }],
        bark: [
            { role: "Bark", host, sees: "ids" },
            { role: "Apple", host: null, sees: "ids" },
        ],
        // The ntfy app for iOS gets its pushes through Firebase.
        ntfy: [
            { role: "ntfy", host, sees: "ids" },
            { role: "Google", host: null, sees: "ids" },
            { role: "Apple", host: null, sees: "ids" },
        ],
        applePwa: [{ role: "Apple", host: null, sees: "sealed" }],
    };
    return [
        { role: "server", host: hostOf(known.homeserver), sees: "full" },
        { role: "relay", host: hostOf(known.relayUrl), sees: "ids" },
        ...carriers[route],
        { role: "device", host: null, sees: "full" },
    ];
}

/** The servers a push passes on a route, in order. */
export function routeHops(
    route: PushRoute,
    known: {
        homeserver?: string | null;
        relayUrl?: string | null;
        endpoint?: string | null;
        gateway?: string | null;
    },
): PushHop[] {
    const push = hostOf(known.endpoint);
    const gateway = hostOf(known.gateway);
    const hops: PushHop[] = [
        { role: "server", host: hostOf(known.homeserver), sees: "full" },
    ];
    if (route === "relay")
        hops.push({ role: "relay", host: hostOf(known.relayUrl), sees: "ids" });
    // A push server that is its own gateway is one party, not two.
    if (route === "gateway" && gateway && gateway !== push)
        hops.push({ role: "gateway", host: gateway, sees: "ids" });
    hops.push(
        {
            // Android with Play services, and Chrome.
            role: push === "fcm.googleapis.com" ? "Google" : "push",
            host: push,
            sees: route === "gateway" ? "ids" : "sealed",
        },
        { role: "device", host: null, sees: "full" },
    );
    return hops;
}

/** Whether pushes on a route are encrypted, in one word. `full`: no server
 *  between the homeserver and this device can read them. `partial`: encrypted
 *  for the push server, but one before it can. `none`: never encrypted. */
export type PushProtection = "full" | "partial" | "none";

export function pushProtection(hops: readonly PushHop[]): PushProtection {
    if (!hops.some((h) => h.sees === "sealed")) return "none";
    return hops.some((h) => h.sees === "ids") ? "partial" : "full";
}
