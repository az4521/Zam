// Pushers of the signed-in accounts this page does not run. An account's pusher
// used to follow a changed push address only once the account was opened, so
// one that was not opened again got no pushes. Requests go out as that account
// (accountFetch.ts).

import { accountFetch } from "$lib/accountFetch";
import {
    refreshInactiveAccount,
    withUsableToken,
} from "$lib/inactiveAccountTokens";
import { accountsState, ensurePushTag } from "$lib/stores/accounts.svelte";
import { pushTagPayload } from "$lib/utils/pushTag";

export interface AccountPushAddress {
    userId: string;
    /** The pushkey. */
    endpoint: string;
    gateway: string;
}

export interface PusherApp {
    appId: string;
    /** Start of the pusher's device_display_name. */
    label: string;
}

const REQUEST_TIMEOUT_MS = 20_000;
const RETRY_DELAYS_MS = [30_000, 120_000];

/** What each account's pusher was last set to; null once removed. */
const applied = new Map<string, string | null>();
/** One at a time per account, so an older address can't be set last. */
const queues = new Map<string, Promise<void>>();

const stored = (userId: string) =>
    accountsState.registry.accounts.find((a) => a.userId === userId);

async function request(
    userId: string,
    path: string,
    body?: object,
): Promise<Record<string, unknown>> {
    const found = stored(userId);
    if (!found) throw new Error("signed out");
    let { accessToken } = await withUsableToken(found);
    const send = () =>
        accountFetch(userId)(
            `${found.homeserverUrl.replace(/\/+$/, "")}/_matrix/client/v3${path}`,
            {
                method: body ? "POST" : "GET",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    ...(body ? { "Content-Type": "application/json" } : {}),
                },
                body: body ? JSON.stringify(body) : undefined,
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            },
        );
    let res = await send();
    if (res.status === 401 && found.oauth) {
        const fresh = await refreshInactiveAccount(userId, accessToken);
        if (fresh.accessToken) {
            accessToken = fresh.accessToken;
            res = await send();
        }
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
}

/** Remove this device's pushers of the account, but for the one at `keep`. */
async function removePushers(
    userId: string,
    deviceName: string,
    app: PusherApp,
    keep: string | null,
): Promise<void> {
    const { pushers } = await request(userId, "/pushers");
    for (const p of Array.isArray(pushers) ? pushers : []) {
        if (
            p?.app_id !== app.appId ||
            p.device_display_name !== deviceName ||
            typeof p.pushkey !== "string" ||
            p.pushkey === keep
        )
            continue;
        await request(userId, "/pushers/set", {
            kind: null,
            app_id: app.appId,
            pushkey: p.pushkey,
            app_display_name: "",
            device_display_name: "",
            lang: "en",
            data: {},
        });
    }
}

async function apply(
    userId: string,
    address: AccountPushAddress | null,
    app: PusherApp,
): Promise<void> {
    const account = stored(userId);
    if (!account?.deviceId) return;
    const state = address ? `${address.endpoint}\n${address.gateway}` : null;
    if (applied.has(userId) && applied.get(userId) === state) return;
    const deviceName = `${app.label} (${account.deviceId})`;
    if (address)
        await request(userId, "/pushers/set", {
            kind: "http",
            app_id: app.appId,
            app_display_name: "Zam",
            device_display_name: deviceName,
            pushkey: address.endpoint,
            lang: navigator.language || "en",
            data: {
                url: address.gateway,
                format: "event_id_only",
                ...pushTagPayload(ensurePushTag(userId)),
            },
            append: true,
        });
    await removePushers(userId, deviceName, app, address?.endpoint ?? null);
    applied.set(userId, state);
}

async function enqueue(
    userId: string,
    address: AccountPushAddress | null,
    app: PusherApp,
    isCurrent: () => boolean,
): Promise<void> {
    for (let attempt = 0; ; attempt++) {
        let failed = false;
        const run = (queues.get(userId) ?? Promise.resolve()).then(async () => {
            if (!isCurrent()) return;
            try {
                await apply(userId, address, app);
            } catch (err) {
                failed = true;
                // No account name: logs get shared.
                console.warn("[push] another account's pusher:", err);
            }
        });
        queues.set(userId, run);
        await run;
        const delay = RETRY_DELAYS_MS[attempt];
        if (!failed || delay === undefined) return;
        await new Promise((resolve) => setTimeout(resolve, delay));
    }
}

let generation = 0;

/** Point the other accounts' pushers at their addresses. `openUserId`, whose
 *  client sets its own, is left out. */
export async function syncOtherPushers(
    openUserId: string,
    addresses: AccountPushAddress[],
    app: PusherApp,
): Promise<void> {
    const mine = ++generation;
    // The open account's pusher changes without this module.
    applied.delete(openUserId);
    await Promise.all(
        addresses
            .filter((a) => a.userId !== openUserId)
            .map((a) => enqueue(a.userId, a, app, () => mine === generation)),
    );
}

/** Push is off on this device: remove the other accounts' pushers. */
export async function removeOtherPushers(
    openUserId: string,
    app: PusherApp,
): Promise<void> {
    const mine = ++generation;
    await Promise.all(
        accountsState.registry.accounts
            .filter((a) => a.userId !== openUserId)
            .map((a) =>
                enqueue(a.userId, null, app, () => mine === generation),
            ),
    );
}

/** The session is being left: start nothing more. */
export function stopOtherPushers(): void {
    generation++;
}
