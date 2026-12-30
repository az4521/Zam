// Pushers of the signed-in accounts this page does not run. An account's pusher
// used to follow a changed push address only once the account was opened, so
// one that was not opened again got no pushes. Requests go out as that account
// (accountFetch.ts).

import { accountFetch } from "$lib/accountFetch";
import {
    refreshInactiveAccount,
    withUsableToken,
} from "$lib/inactiveAccountTokens";
import { accountsState } from "$lib/stores/accounts.svelte";
import type { PusherSpec } from "$lib/utils/pushRoute";

export interface AccountPusher {
    userId: string;
    pusher: PusherSpec;
    /** The server sends to it only once it is confirmed (MSC4174): the pushers it
     *  replaces stay until then. False when it never was. `again` sets it once
     *  more: a server drops one whose address the push server does not know,
     *  which for a new address can be a matter of seconds. */
    confirmed?: (again: () => Promise<unknown>) => Promise<boolean>;
}

export interface PusherApp {
    /** The app ids this device's pushers can have. */
    appIds: string[];
    /** The pusher's device_display_name, which has the device id in it. */
    deviceName: (deviceId: string) => string;
}

const PUSHERS = "/_matrix/client/v3/pushers";
const REQUEST_TIMEOUT_MS = 20_000;
const RETRY_DELAYS_MS = [30_000, 120_000];

/** What each account's pusher was last set to; null once removed. */
const applied = new Map<string, string | null>();
/** One at a time per account, so an older address can't be set last. */
const queues = new Map<string, Promise<void>>();

const stored = (userId: string) =>
    accountsState.registry.accounts.find((a) => a.userId === userId);

/** A request to the account's homeserver, as that account. */
export async function accountRequest(
    userId: string,
    path: string,
    body?: object,
): Promise<Record<string, unknown>> {
    const found = stored(userId);
    if (!found) throw new Error("signed out");
    let { accessToken } = await withUsableToken(found);
    const send = () =>
        accountFetch(userId)(
            `${found.homeserverUrl.replace(/\/+$/, "")}${path}`,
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
    const { pushers } = await accountRequest(userId, PUSHERS);
    for (const p of Array.isArray(pushers) ? pushers : []) {
        if (
            !app.appIds.includes(p?.app_id) ||
            p.device_display_name !== deviceName ||
            typeof p.pushkey !== "string" ||
            p.pushkey === keep
        )
            continue;
        await accountRequest(userId, `${PUSHERS}/set`, {
            kind: null,
            app_id: p.app_id,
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
    wanted: AccountPusher | null,
    app: PusherApp,
): Promise<void> {
    const account = stored(userId);
    if (!account?.deviceId) return;
    const state = wanted ? JSON.stringify(wanted.pusher) : null;
    if (applied.has(userId) && applied.get(userId) === state) return;
    const deviceName = app.deviceName(account.deviceId);
    const set = async () =>
        wanted &&
        accountRequest(userId, `${PUSHERS}/set`, {
            ...wanted.pusher,
            app_display_name: "Zam",
            device_display_name: deviceName,
            lang: navigator.language || "en",
            append: true,
        });
    await set();
    applied.set(userId, state);
    // Not once pushes were turned off.
    const again = async () => applied.get(userId) === state && set();
    if (wanted?.confirmed && !(await wanted.confirmed(again))) return;
    await removePushers(
        userId,
        deviceName,
        app,
        wanted?.pusher.pushkey ?? null,
    );
}

/** Set every account's pusher again at the next sync, though it is the same. */
export function resetOtherPushers(): void {
    applied.clear();
}

async function enqueue(
    userId: string,
    wanted: AccountPusher | null,
    app: PusherApp,
    isCurrent: () => boolean,
): Promise<void> {
    for (let attempt = 0; ; attempt++) {
        let failed = false;
        const run = (queues.get(userId) ?? Promise.resolve()).then(async () => {
            if (!isCurrent()) return;
            try {
                await apply(userId, wanted, app);
            } catch (err) {
                failed = true;
                applied.delete(userId);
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

/** Set the other accounts' pushers. `openUserId`, whose client sets its own, is
 *  left out. */
export async function syncOtherPushers(
    openUserId: string,
    pushers: AccountPusher[],
    app: PusherApp,
    /** Accounts that can get no pushes the chosen way: theirs are removed. */
    without: string[] = [],
): Promise<void> {
    const mine = ++generation;
    // The open account's pusher changes without this module.
    applied.delete(openUserId);
    const isCurrent = () => mine === generation;
    await Promise.all([
        ...pushers
            .filter((a) => a.userId !== openUserId)
            .map((a) => enqueue(a.userId, a, app, isCurrent)),
        ...without
            .filter((id) => id !== openUserId)
            .map((id) => enqueue(id, null, app, isCurrent)),
    ]);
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
