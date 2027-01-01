// Which way pushes take from each account's homeserver to this device
// (utils/pushRoute.ts), for push.ts (UnifiedPush) and webPush.ts (browsers).
// Holds the choice, what each homeserver can do, and whether its own Web Push
// (MSC4174) arrived here when it was last tried.

import type { MatrixClient } from "matrix-js-sdk";
import { accountRequest, type AccountPusher } from "$lib/otherAccountPushers";
import { accountsState, ensurePushTag } from "$lib/stores/accounts.svelte";
import { pushTagPayload } from "$lib/utils/pushTag";
import {
    ackPath,
    chooseRoute,
    parsePushRoutePref,
    PUBLIC_PUSH_GATEWAY,
    pusherSpec,
    relayTestDue,
    relayTestRequest,
    routeVapid,
    serverWebPush,
    type PushAddress,
    type PushRoute,
    type PushRoutePref,
    type RelayTest,
    type ServerWebPush,
} from "$lib/utils/pushRoute";
import { testRelayPush } from "$lib/unifiedPush";
import {
    readScoped,
    removeScoped,
    writeScoped,
} from "$lib/utils/scopedStorage";
import {
    vapidPublicKey,
    webPushAppId,
    webPushGatewayUrl,
} from "$lib/webPushConfig";

const PREF_KEY = "pushRoute";
/** What the account's homeserver last said, for when it can't be asked. */
const SERVER_KEY = "pushServerWebPush";
/** When its test push last did not arrive, and for which server key. */
const FAILED_KEY = "pushDirectFailed";

/** How the last test push through the relay came. For the whole device: it says
 *  something of the relay and of Google, not of an account. */
const RELAY_TEST_KEY = "pushRelayTest";

const CAPABILITIES_TIMEOUT_MS = 8000;
const RETRY_DIRECT_AFTER_MS = 24 * 60 * 60_000;
// The homeserver sends its test push at once. A minute in all.
const CONFIRM_POLL_MS = [1000, 2000, 4000, 8000, 15_000, 30_000];

function readPref(): PushRoutePref {
    try {
        return parsePushRoutePref(localStorage.getItem(PREF_KEY));
    } catch {
        return "auto";
    }
}

/** Why pushes of the open account do not take the chosen route.
 *  `unsupported`: its homeserver has no Web Push. `mixed`: this browser has
 *  accounts on several homeservers. `unconfirmed`: the test push did not
 *  arrive. `shell`: the installed app is too old to decrypt. With Google:
 *  `slow` and `lost` are how the relay's test push came, `noAddress` that Google
 *  gave none for Web Push, and `plain` that Automatic therefore uses plain FCM.
 *  `slowDirect`: the homeserver's own would come late (ServerWebPush.slow). */
export type PushRouteProblem =
    | "unsupported"
    | "mixed"
    | "unconfirmed"
    | "shell"
    | "slow"
    | "lost"
    | "noAddress"
    | "plain"
    | "slowDirect";

export const pushRouteState = $state<{
    pref: PushRoutePref;
    /** The open account's route now; null when it gets no pushes this way. */
    route: PushRoute | null;
    address: PushAddress | null;
    /** Its homeserver can send Web Push itself; null until it was asked. */
    directOffered: boolean | null;
    /** Waiting for the homeserver's test push. */
    confirming: boolean;
    problem: PushRouteProblem | null;
}>({
    pref: readPref(),
    route: null,
    address: null,
    directOffered: null,
    confirming: false,
    problem: null,
});

export function setPushRoutePref(pref: PushRoutePref): void {
    pushRouteState.pref = pref;
    try {
        if (pref === "auto") localStorage.removeItem(PREF_KEY);
        else localStorage.setItem(PREF_KEY, pref);
    } catch {
        // Kept until the next start.
    }
    // Picking a route is asking for it to be tried.
    for (const { userId } of accountsState.registry.accounts)
        removeScoped(FAILED_KEY, userId);
    try {
        localStorage.removeItem(RELAY_TEST_KEY);
    } catch {
        // Tried again within a day.
    }
}

/** Requests to an account's homeserver: over the client for the open one. */
type Ask = (path: string, body?: object) => Promise<Record<string, unknown>>;

function askAs(userId: string, client: MatrixClient): Ask {
    if (client.getUserId() !== userId)
        return (path, body) => accountRequest(userId, path, body);
    return (path, body) =>
        client.http.authedRequest(
            (body ? "POST" : "GET") as Parameters<
                typeof client.http.authedRequest
            >[0],
            path,
            undefined,
            body as never,
            { prefix: "" },
        );
}

const servers = new Map<string, ServerWebPush | null>();

/** What the account's homeserver can do, as last asked. */
export function serverOf(userId: string): ServerWebPush | null {
    return servers.get(userId) ?? null;
}

/** Ask every account's homeserver. One that does not answer counts as it did
 *  the last time, so that an outage changes no route. */
export async function loadServers(
    client: MatrixClient,
    google = false,
): Promise<void> {
    const userIds = new Set(
        accountsState.registry.accounts.map((a) => a.userId),
    );
    const open = client.getUserId();
    if (open) userIds.add(open);
    await Promise.all(
        [...userIds].map(async (userId) => {
            try {
                const answer = await Promise.race([
                    (async () =>
                        askAs(
                            userId,
                            client,
                        )("/_matrix/client/v3/capabilities"))(),
                    new Promise<never>((_, reject) =>
                        setTimeout(
                            () => reject(new Error("timed out")),
                            CAPABILITIES_TIMEOUT_MS,
                        ),
                    ),
                ]);
                const server = serverWebPush(answer.capabilities);
                if (server && google && (await isContinuwuity(userId, client)))
                    server.slow = true;
                servers.set(userId, server);
                writeScoped(SERVER_KEY, userId, JSON.stringify(server));
            } catch {
                servers.set(userId, storedServer(userId));
            }
        }),
    );
    pushRouteState.directOffered = !!open && !!serverOf(open);
}

async function isContinuwuity(
    userId: string,
    client: MatrixClient,
): Promise<boolean> {
    const timeout = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), CAPABILITIES_TIMEOUT_MS),
    );
    // Other servers don't know the path.
    const answer = await Promise.race([
        askAs(userId, client)("/_continuwuity/server_version"),
        timeout,
    ]).catch(() => null);
    return answer?.name === "continuwuity";
}

function storedServer(userId: string): ServerWebPush | null {
    try {
        return JSON.parse(readScoped(SERVER_KEY, userId) ?? "null");
    } catch {
        return null;
    }
}

export function directFailed(userId: string): boolean {
    try {
        const last = JSON.parse(readScoped(FAILED_KEY, userId) ?? "null");
        return (
            !!last &&
            last.vapid === serverOf(userId)?.vapid &&
            Date.now() - last.at < RETRY_DIRECT_AFTER_MS
        );
    } catch {
        return false;
    }
}

function noteDirectFailed(userId: string): void {
    writeScoped(
        FAILED_KEY,
        userId,
        JSON.stringify({ vapid: serverOf(userId)?.vapid, at: Date.now() }),
    );
}

const relayId = () => `${webPushGatewayUrl()} ${vapidPublicKey()}`;

function lastRelayTest(): RelayTest | null {
    try {
        return JSON.parse(localStorage.getItem(RELAY_TEST_KEY) ?? "null");
    } catch {
        return null;
    }
}

/** How the test push through the relay in use came; null before there was one. */
function relayResult() {
    const last = lastRelayTest();
    return last?.relay === relayId() ? last.result : null;
}

/**
 * Before pushes through Google go by the relay, see that they come, and as
 * urgent ones. True when a test was made, so that routes may have changed.
 */
export async function testRelayIfDue(address: PushAddress): Promise<boolean> {
    if (
        !address.p256dh ||
        !address.auth ||
        !address.vapid ||
        address.vapid !== vapidPublicKey() ||
        !relayTestDue(lastRelayTest(), relayId(), Date.now())
    )
        return false;
    const relay = relayId();
    const nonce = crypto.randomUUID();
    const result = await testRelayPush({
        userId: address.userId,
        url: webPushGatewayUrl(),
        nonce,
        body: relayTestRequest(address, webPushAppId(), nonce),
    }).catch(() => "unsent" as const);
    // Says nothing of the pushes: what was known stays.
    if (result === "unsent") return false;
    const test: RelayTest = { relay, result, at: Date.now() };
    try {
        localStorage.setItem(RELAY_TEST_KEY, JSON.stringify(test));
    } catch {
        return false;
    }
    return true;
}

const isGoogle = (address: PushAddress | undefined) =>
    address?.fcmToken !== undefined;

const decrypts = (address: PushAddress | undefined) =>
    // Not registered yet: the shell will say.
    !address || !!(address.p256dh && address.auth);

/** Whether Automatic passes over the homeserver's own Web Push. */
const skipsDirect = (userId: string, address?: PushAddress) =>
    directFailed(userId) || (isGoogle(address) && !!serverOf(userId)?.slow);

/** The route of an account's UnifiedPush registration. */
export function unifiedPushRoute(
    userId: string,
    address?: PushAddress,
): PushRoute | null {
    return chooseRoute(pushRouteState.pref, {
        server: serverOf(userId),
        directFailed: skipsDirect(userId, address),
        decrypts: decrypts(address),
        relay:
            !!vapidPublicKey() &&
            (!isGoogle(address) ||
                pushRouteState.pref === "relay" ||
                relayResult() === "ok"),
        ownGateway: isGoogle(address)
            ? false
            : address?.gateway
              ? address.gateway !== PUBLIC_PUSH_GATEWAY
              : null,
        plain: true,
    });
}

/** The server key that registration should be for. */
export function unifiedPushVapid(
    userId: string,
    address?: PushAddress,
): string | null {
    if (isGoogle(address)) {
        // Google gives no address without a key. When pushes come plain, it is
        // the relay's, to try that with.
        const direct = chooseRoute(pushRouteState.pref, {
            server: serverOf(userId),
            directFailed: skipsDirect(userId, address),
            decrypts: true,
            relay: true,
            ownGateway: false,
            plain: true,
        });
        return direct === "direct"
            ? (serverOf(userId)?.vapid ?? null)
            : vapidPublicKey();
    }
    return routeVapid(
        unifiedPushRoute(userId, address),
        serverOf(userId),
        vapidPublicKey(),
    );
}

/** Registered for another sender than its route has: it needs a new one. */
export function hasWrongVapid(address: PushAddress): boolean {
    return (
        !!address.p256dh &&
        (address.vapid ?? null) !== unifiedPushVapid(address.userId, address)
    );
}

/**
 * The Matrix pusher for an account on a route. `onDirectFailed` is called when
 * the homeserver's own Web Push did not arrive and another route may be taken.
 */
export function accountPusher(
    client: MatrixClient,
    route: PushRoute,
    address: PushAddress,
    appId: string,
    onDirectFailed: () => void,
): AccountPusher | null {
    const { userId } = address;
    const pusher = pusherSpec(route, address, {
        server: serverOf(userId),
        appId,
        webPushAppId: webPushAppId(),
        relayUrl: webPushGatewayUrl(),
        tagPayload: pushTagPayload(ensurePushTag(userId)),
    });
    if (!pusher || route !== "direct") return pusher && { userId, pusher };
    return {
        userId,
        pusher,
        confirmed: async (again) => {
            const done = await isConfirmed(
                askAs(userId, client),
                pusher.pushkey,
                again,
            );
            if (done) return true;
            // The homeserver could not be asked, which says nothing of its push.
            if (done === null) return false;
            // Replaced, or signed out, while waiting.
            if (
                !accountsState.registry.accounts.some(
                    (a) => a.userId === userId,
                )
            )
                return false;
            noteDirectFailed(userId);
            console.warn("[push] the homeserver's test push did not arrive");
            if (pushRouteState.pref === "auto") onDirectFailed();
            return false;
        },
    };
}

/** The test push is answered where it arrives (UnifiedPushService.java,
 *  static/sw.js, confirmDirect below); the homeserver knows whether it was. */
async function isConfirmed(
    ask: Ask,
    pushkey: string,
    again: () => Promise<unknown>,
): Promise<boolean | null> {
    let answered = false;
    for (const delay of CONFIRM_POLL_MS) {
        await new Promise((resolve) => setTimeout(resolve, delay));
        const { pushers } = await ask("/_matrix/client/v3/pushers").catch(
            () => ({ pushers: null }),
        );
        answered = Array.isArray(pushers);
        if (!Array.isArray(pushers)) continue;
        const own = pushers.find((p) => p?.pushkey === pushkey);
        if (own?.activated === true) return true;
        if (!own) await again().catch(() => {});
    }
    return answered ? false : null;
}

/** Answer a homeserver's test push that reached the desktop app. */
export async function confirmDirect(
    client: MatrixClient,
    ack: { userId: string; appId: string; token: string },
): Promise<void> {
    const server = serverOf(ack.userId);
    if (!server) return;
    await askAs(ack.userId, client)(ackPath(server.kind), {
        app_id: ack.appId,
        ack_token: ack.token,
    });
}

/** Say in Settings what the open account's pushes do. */
export function showRoute(
    route: PushRoute | null,
    address: PushAddress | null,
    problem: PushRouteProblem | null = null,
    confirming = false,
): void {
    Object.assign(pushRouteState, { route, address, problem, confirming });
}

/** Automatic took another route because the direct one did not work, or the
 *  route in use has a problem of its own. */
export function fallbackProblem(
    userId: string,
    route: PushRoute,
    address?: PushAddress,
): PushRouteProblem | null {
    if (isGoogle(address)) {
        if (route === "direct" && serverOf(userId)?.slow) return "slowDirect";
        const result = relayResult();
        const failed = result === "slow" || result === "lost" ? result : null;
        if (route === "relay" && failed) return failed;
        if (route === "gateway" && pushRouteState.pref === "auto" && failed)
            return "plain";
        if (pushRouteState.pref === "auto" && serverOf(userId)?.slow)
            return "slowDirect";
    }
    return route !== "direct" &&
        pushRouteState.pref === "auto" &&
        serverOf(userId) &&
        directFailed(userId)
        ? "unconfirmed"
        : null;
}

/** Why the chosen route is not possible for this registration. */
export function routeProblem(address: PushAddress): PushRouteProblem {
    return decrypts(address) ? "unsupported" : "shell";
}
