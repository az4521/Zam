// Keeping the OAuth tokens of the accounts this page does NOT run alive.
//
// OAuth access tokens stop working after a few minutes. The SDK refreshes the
// active account's; the hidden push page (pushDecryptHeadless.ts) refreshes any
// account's, but only while no app page is open. So while Zam was open, every
// other OAuth account's token expired and stayed dead: the desktop poller
// (inactiveAccountNotifier.ts), web and Android pushes for those accounts, and
// their pictures in the switcher all got 401. This page does it for them, and
// the registry's own mirroring hands the new token to the service worker and
// the native push service.
//
// The refresh token ROTATES: whoever uses it second may be signed out. So:
// - only while this page holds the app-page lock, which keeps the hidden push
//   page out (appPageLock.ts);
// - one refresh per account across tabs, under a per-account lock;
// - never for a session some tab runs (its SDK owns the refresh). A tab that
//   starts running one claims it FIRST, then waits for the per-account lock
//   (waitForTokenRefresh), so it either sees this refresh's result or is seen;
// - the new pair is stored before the lock is let go;
// - leaving the page waits for a refresh under way (settleTokenRefreshes).

import { accountFetch } from "$lib/accountFetch";
import { isAppPageLockHeld } from "$lib/appPageLock";
import {
    accountsState,
    takeNewerStoredTokens,
    updateTokens,
} from "$lib/stores/accounts.svelte";
import { auth } from "$lib/stores/auth.svelte";
import type { StoredAccount } from "$lib/utils/accounts";
import { getCryptoOwnerLockName } from "$lib/utils/cryptoStore";
import { refreshStoredAccount } from "$lib/utils/headlessTokenRefresh";

export type InactiveRefreshOutcome =
    | { accessToken: string }
    /** `refused`: the provider ended the session; asking again is pointless. */
    | { accessToken: null; refused: boolean };

/**
 * Refresh this long before the expiry. More than the margins of the readers
 * (60s in static/sw.js, 30s in PushTokens.java) plus the one-minute timer
 * steps of a hidden tab, so they always find a token that still works.
 */
const REFRESH_MARGIN_MS = 150_000;
/** Never sooner after the last attempt, however short the token's life. */
const MIN_SPACING_MS = 60_000;
const MAX_BACKOFF_MS = 5 * 60_000;
/** A new account, or a token another tab stored, is noticed within this. */
const MAX_SLEEP_MS = 60_000;
/** Generous: giving up on an answer can lose the rotated refresh token. */
const FETCH_TIMEOUT_MS = 20_000;
const LOCK_WAIT_MS = 45_000;

const FAILED: InactiveRefreshOutcome = { accessToken: null, refused: false };
const REFUSED: InactiveRefreshOutcome = { accessToken: null, refused: true };

const inFlight = new Map<string, Promise<InactiveRefreshOutcome>>();
/** The refresh token the provider refused, per account: not sent again. */
const refusedTokens = new Map<string, string>();
/** The page is about to be left: start nothing new. */
let leaving = false;

function lockName(userId: string): string {
    return `zam-token-refresh:${userId}`;
}

function lockManager(): LockManager | undefined {
    return typeof navigator !== "undefined" ? navigator.locks : undefined;
}

function storedAccount(userId: string): StoredAccount | undefined {
    return accountsState.registry.accounts.find((a) => a.userId === userId);
}

function isActive(userId: string): boolean {
    return (
        auth.userId === userId || accountsState.registry.activeUserId === userId
    );
}

/** Whether some page (this one included) runs the session. */
async function sessionIsRunning(
    locks: LockManager,
    account: StoredAccount,
): Promise<boolean> {
    const name = getCryptoOwnerLockName(account.userId, account.deviceId);
    const { held } = await locks.query();
    return (held ?? []).some((l) => l.name === name);
}

/**
 * A working access token for a signed-in account this page does not run, given
 * the one found (nearly) expired. Never throws. Concurrent calls share one
 * refresh.
 */
export function refreshInactiveAccount(
    userId: string,
    staleAccessToken: string,
): Promise<InactiveRefreshOutcome> {
    const current = inFlight.get(userId);
    if (current) return current;
    const run = refresh(userId, staleAccessToken)
        .catch((err): InactiveRefreshOutcome => {
            console.warn("[accounts] token refresh failed", err);
            return FAILED;
        })
        .finally(() => inFlight.delete(userId));
    inFlight.set(userId, run);
    return run;
}

async function refresh(
    userId: string,
    staleAccessToken: string,
): Promise<InactiveRefreshOutcome> {
    const locks = lockManager();
    if (!locks || leaving || !isAppPageLockHeld()) return FAILED;
    return await locks.request(
        lockName(userId),
        { signal: AbortSignal.timeout(LOCK_WAIT_MS) },
        async () => {
            // Another tab may have refreshed while this one waited.
            await takeNewerStoredTokens();
            const account = storedAccount(userId);
            if (!account || isActive(userId)) return FAILED;
            if (await sessionIsRunning(locks, account))
                return account.accessToken !== staleAccessToken
                    ? { accessToken: account.accessToken }
                    : FAILED;
            if (
                account.refreshToken &&
                refusedTokens.get(userId) === account.refreshToken
            )
                return REFUSED;
            // Re-checked after the awaits: from here on a refresh happens.
            if (leaving || !isAppPageLockHeld()) return FAILED;
            const outcome = await refreshStoredAccount({
                registryRaw: JSON.stringify(accountsState.registry),
                userId,
                staleAccessToken,
                now: Date.now(),
                fetchFn: accountFetch(userId),
                timeoutMs: FETCH_TIMEOUT_MS,
            });
            if (!outcome.ok) {
                console.warn(`[accounts] token refresh: ${outcome.reason}`);
                if (!outcome.refused) return FAILED;
                if (account.refreshToken)
                    refusedTokens.set(userId, account.refreshToken);
                return REFUSED;
            }
            // Stored everywhere before the next holder of the lock reads it.
            if (outcome.registryRaw !== null)
                await updateTokens(userId, {
                    accessToken: outcome.accessToken,
                    refreshToken: outcome.refreshToken,
                    expiresAt: outcome.expiresAt,
                });
            return { accessToken: outcome.accessToken };
        },
    );
}

/**
 * The account with a token that works, refreshed first when it is known to
 * have expired; as it was when that is not possible.
 */
export async function withUsableToken<
    T extends { userId: string; accessToken: string },
>(account: T): Promise<T> {
    const stored = storedAccount(account.userId);
    if (!stored?.oauth || isActive(account.userId)) return account;
    const expired =
        typeof stored.accessTokenExpiresAt === "number" &&
        stored.accessTokenExpiresAt <= Date.now();
    if (!expired) return { ...account, accessToken: stored.accessToken };
    const { accessToken } = await refreshInactiveAccount(
        account.userId,
        stored.accessToken,
    );
    return accessToken ? { ...account, accessToken } : account;
}

/**
 * Wait out a refresh of this account, in any tab. For a page that has just
 * claimed the session, before it reads the tokens it will run with.
 */
export async function waitForTokenRefresh(userId: string): Promise<void> {
    const locks = lockManager();
    if (!locks) return;
    try {
        await locks.request(
            lockName(userId),
            { signal: AbortSignal.timeout(LOCK_WAIT_MS) },
            () => {},
        );
    } catch {
        // Still held after the wait, or locks don't work here: go on.
    }
}

/**
 * Resolves once no refresh is under way here, or after `maxMs`. A page torn
 * down mid-refresh loses the rotated token. `leave`: the page is going away,
 * so no new one may start either.
 */
export async function settleTokenRefreshes(
    opts: { maxMs?: number; leave?: boolean } = {},
): Promise<void> {
    if (opts.leave) leaving = true;
    const settled = (async () => {
        while (inFlight.size > 0) await Promise.all(inFlight.values());
    })();
    if (opts.maxMs === undefined) return settled;
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
        settled,
        new Promise<void>((resolve) => {
            timer = setTimeout(resolve, opts.maxMs);
        }),
    ]);
    clearTimeout(timer);
}

/**
 * Refresh every inactive OAuth account's token shortly before it expires, for
 * as long as the app shell is up. Returns the teardown.
 */
export function startInactiveAccountRefresher(): () => void {
    const attempts = new Map<string, { nextAt: number; failures: number }>();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const dueAt = (a: StoredAccount): number => {
        if (
            !a.oauth ||
            !a.refreshToken ||
            typeof a.accessTokenExpiresAt !== "number" ||
            isActive(a.userId) ||
            refusedTokens.get(a.userId) === a.refreshToken
        )
            return Infinity;
        return Math.max(
            a.accessTokenExpiresAt - REFRESH_MARGIN_MS,
            attempts.get(a.userId)?.nextAt ?? 0,
        );
    };

    const tick = async () => {
        // Released in the background: the hidden push page has the refresh.
        if (isAppPageLockHeld()) {
            const now = Date.now();
            await Promise.all(
                accountsState.registry.accounts
                    .filter((a) => dueAt(a) <= now)
                    .map(async ({ userId, accessToken }) => {
                        const res = await refreshInactiveAccount(
                            userId,
                            accessToken,
                        );
                        const failures = res.accessToken
                            ? 0
                            : (attempts.get(userId)?.failures ?? 0) + 1;
                        attempts.set(userId, {
                            failures,
                            nextAt:
                                Date.now() +
                                Math.min(
                                    MIN_SPACING_MS *
                                        2 ** Math.max(0, failures - 1),
                                    MAX_BACKOFF_MS,
                                ),
                        });
                    }),
            );
        }
        if (stopped) return;
        const next = Math.min(
            ...accountsState.registry.accounts.map(dueAt),
            Date.now() + MAX_SLEEP_MS,
        );
        timer = setTimeout(tick, Math.max(1000, next - Date.now()));
    };

    void tick();
    return () => {
        stopped = true;
        clearTimeout(timer);
    };
}
