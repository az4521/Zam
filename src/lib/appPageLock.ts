// Every app page holds APP_PAGE_LOCK in shared mode while active. The
// Android push service's hidden page (and the Service Worker on web/iOS PWA)
// refreshes an expired OAuth token only while it can take that lock
// exclusively, i.e. while no active app page holds it (headlessTokenRefresh.ts):
// the refresh token rotates, so two parties refreshing would leave one of them
// holding a dead token.
//
// A page that boots (or resumes from background release) while such a refresh
// is under way waits here for it, and re-reads the registry afterwards: the
// copy it loaded earlier may hold the refresh token that was just used up.

import { APP_PAGE_LOCK } from "$lib/utils/headlessTokenRefresh";

/** A headless refresh is two bounded requests; never hold boot much longer. */
const WAIT_MS = 15_000;

let held = false;
let releaseLock: (() => void) | null = null;

/**
 * Resolves once this page holds the lock (true), or false when the wait ran
 * out or Web Locks are unusable (boot then goes on: an old WebView has no
 * headless refresh either, since that needs the same locks).
 */
export function holdAppPageLock(): Promise<boolean> {
    if (held) return Promise.resolve(true);
    const locks =
        typeof navigator !== "undefined" ? navigator.locks : undefined;
    if (!locks) return Promise.resolve(false);
    const abort = new AbortController();
    return new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => {
            abort.abort();
            console.warn("[appPageLock] still waiting, booting without it");
            resolve(false);
        }, WAIT_MS);
        locks
            .request(
                APP_PAGE_LOCK,
                { mode: "shared", signal: abort.signal },
                () => {
                    clearTimeout(timer);
                    held = true;
                    resolve(true);
                    return new Promise<void>((release) => {
                        releaseLock = release;
                    });
                },
            )
            .catch(() => {
                clearTimeout(timer);
                resolve(false);
            });
    });
}

/** Whether this page holds the lock, i.e. keeps the headless refresh out. */
export function isAppPageLockHeld(): boolean {
    return held;
}

/**
 * Release the shared app-page lock (when backgroundRelease stops the client
 * and frees the crypto store), so a background push can refresh an expired
 * OAuth token while the page is suspended.
 */
export function releaseAppPageLock(): void {
    if (releaseLock) {
        releaseLock();
        releaseLock = null;
    }
    held = false;
}
