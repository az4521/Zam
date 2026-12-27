// Multi-account registry store. Persists to localStorage["matrix_accounts"];
// pure semantics live in $lib/utils/accounts. On first load a legacy
// single-session "matrix_session" value is migrated in and deleted.

import {
    emptyRegistry,
    parseRegistry,
    migrateLegacySession,
    upsertAccount,
    setActive,
    removeAccount,
    updateAccountTokens,
    setAccountPushTag,
    getActive,
    type AccountRegistry,
    type StoredAccount,
} from "$lib/utils/accounts";

import { syncNativeAccounts } from "$lib/nativeSession";
import { clearAccountStorage } from "$lib/utils/accountStorage";
import { clearTinyAvatars } from "$lib/utils/avatarTiny";
import { takeQuickReplyStashes } from "$lib/utils/notifReplyStash";
import { clearThemeCacheLocal } from "$lib/utils/themeStorage";
import { clearInvitePreviews } from "$lib/utils/invitePreview";
import { clearRoomKeyRecipients } from "$lib/utils/roomKeyRecipients";
import { syncServiceWorkerAccounts } from "$lib/swAccounts";
import { isValidPushTag, newPushTag } from "$lib/utils/pushTag";
import {
    mergeNewerTokens,
    pickRecoveredRegistry,
    readRegistryBackup,
    writeRegistryBackup,
} from "$lib/utils/registryBackup";
import { kvGet, kvSet, vaultAvailable } from "$lib/nativeVault";

const REGISTRY_KEY = "matrix_accounts";
const LEGACY_KEY = "matrix_session";

function loadRegistry(): AccountRegistry {
    try {
        const raw = localStorage.getItem(REGISTRY_KEY);
        if (raw !== null) return parseRegistry(raw);
        const migrated = migrateLegacySession(localStorage.getItem(LEGACY_KEY));
        if (migrated) {
            localStorage.setItem(REGISTRY_KEY, JSON.stringify(migrated));
            localStorage.removeItem(LEGACY_KEY);
            return migrated;
        }
        return emptyRegistry();
    } catch {
        return emptyRegistry();
    }
}

export const accountsState = $state({ registry: loadRegistry() });

/**
 * Copy in token pairs from `raw` that are newer than this page's. An account
 * whose expiry is unknown here keeps its tokens: there is nothing to compare.
 */
function mergeTokensFrom(raw: string | null): void {
    const current = accountsState.registry;
    const merged = mergeNewerTokens(current, raw);
    if (!merged) return;
    accountsState.registry = {
        ...merged,
        accounts: merged.accounts.map((a, i) =>
            typeof current.accounts[i].accessTokenExpiresAt === "number"
                ? a
                : current.accounts[i],
        ),
    };
}

function readStoredRegistry(): string | null {
    try {
        return localStorage.getItem(REGISTRY_KEY);
    } catch {
        return null;
    }
}

/**
 * Take tokens another tab refreshed and stored. The IndexedDB copy is read
 * too: another tab's localStorage write can take a moment to show up here.
 */
export async function takeNewerStoredTokens(): Promise<void> {
    const backup = await readRegistryBackup();
    mergeTokensFrom(readStoredRegistry());
    mergeTokensFrom(backup);
}

/** Save the registry everywhere. Resolves once every copy is written. */
async function persist(): Promise<void> {
    // Another tab may have refreshed one of the other accounts: writing this
    // page's older pair over it would leave a used-up refresh token stored.
    mergeTokensFrom(readStoredRegistry());
    const raw = JSON.stringify(accountsState.registry);
    try {
        localStorage.setItem(REGISTRY_KEY, raw);
    } catch {
        // ignore (private mode / storage full)
    }
    // The IndexedDB copy survives Chromium wiping localStorage (registryBackup.ts).
    const copies: Promise<unknown>[] = [writeRegistryBackup(raw)];
    // The native vault copy survives Chromium wiping both of the above.
    if (vaultAvailable()) copies.push(kvSet("registry", raw).catch(() => {}));
    // Every account's credentials, for pushes to non-active accounts: the
    // Android push service and the web service worker.
    copies.push(syncNativeAccounts(accountsState.registry.accounts));
    syncServiceWorkerAccounts(accountsState.registry.accounts);
    await Promise.all(copies);
}

/**
 * Whether the stored registry says that no account is signed in. A wiped
 * localStorage holds no registry at all, so this tells the two apart.
 */
function everyoneSignedOut(): boolean {
    try {
        const raw = localStorage.getItem(REGISTRY_KEY);
        if (raw === null) return false;
        const { accounts } = JSON.parse(raw);
        return Array.isArray(accounts) && accounts.length === 0;
    } catch {
        return false;
    }
}

/**
 * Boot step, once this page holds the app-page lock (appPageLock.ts): take
 * the registry from storage again. The Android push service may have
 * refreshed an OAuth token while this page was starting, which rotated the
 * refresh token; the copy loaded at module init would still hold the used-up
 * one, and the next persist() would write it back over the live one.
 */
export function reloadRegistryFromStorage(): void {
    const fresh = loadRegistry();
    if (JSON.stringify(fresh) === JSON.stringify(accountsState.registry))
        return;
    accountsState.registry = fresh;
}

/**
 * Re-read the registry and merge any newer OAuth tokens written by a headless
 * push refresh (IndexedDB backup or native vault) while the app was suspended.
 */
export async function syncRefreshedTokensFromStorage(): Promise<void> {
    const [backup, vault] = await Promise.all([
        readRegistryBackup(),
        readVaultRegistry(),
    ]);
    // Reload synchronously AFTER awaits so an in-flight read cannot overwrite a
    // concurrent switchActive() call's activeUserId.
    reloadRegistryFromStorage();
    let merged = mergeNewerTokens(accountsState.registry, backup);
    const fromVault = mergeNewerTokens(merged ?? accountsState.registry, vault);
    if (fromVault) merged = fromVault;
    if (merged) {
        accountsState.registry = merged;
        void persist();
    }
}

/** The vault's registry copy, or null (no vault, or the read failed). */
async function readVaultRegistry(): Promise<string | null> {
    if (!vaultAvailable()) return null;
    try {
        return await kvGet("registry");
    } catch {
        return null;
    }
}

/**
 * Boot step, before session restore: when the registry is empty but the
 * IndexedDB copy has accounts, localStorage was wiped under us (Chromium does
 * that after failed writes on a full disk), so put the accounts back. When the
 * registry is not empty, or its last account was signed out, refresh the copy
 * instead (covers installs from before the copy existed). Resolves true when
 * accounts were restored.
 */
export async function recoverRegistryFromBackup(): Promise<boolean> {
    if (accountsState.registry.accounts.length > 0) {
        // The copy may hold a token pair localStorage lost (mergeNewerTokens):
        // take it before the copy is overwritten with the stale one.
        const backup = await readRegistryBackup();
        let merged = mergeNewerTokens(accountsState.registry, backup);
        // The vault copy is a third source for the same token pair.
        const fromVault = mergeNewerTokens(
            merged ?? accountsState.registry,
            await readVaultRegistry(),
        );
        if (fromVault) merged = fromVault;
        if (merged) {
            console.warn("[accounts] took newer tokens from the backup");
            accountsState.registry = merged;
            void persist();
        } else {
            writeRegistryBackup(JSON.stringify(accountsState.registry));
        }
        return false;
    }
    if (everyoneSignedOut()) {
        // The page can close before the copies are written on sign-out.
        void persist();
        return false;
    }
    let recovered = pickRecoveredRegistry(
        accountsState.registry,
        await readRegistryBackup(),
    );
    if (!recovered) {
        recovered = pickRecoveredRegistry(
            accountsState.registry,
            await readVaultRegistry(),
        );
    }
    // Something may have signed in while the read was in flight.
    if (!recovered || accountsState.registry.accounts.length > 0) return false;
    accountsState.registry = recovered;
    void persist();
    return true;
}

export function upsertAndActivate(account: StoredAccount): void {
    accountsState.registry = setActive(
        upsertAccount(accountsState.registry, account),
        account.userId,
    );
    void persist();
}

export function switchActive(userId: string): void {
    const fresh = loadRegistry();
    const base =
        fresh.accounts.length > 0 &&
        fresh.accounts.some((a) => a.userId === userId)
            ? (mergeNewerTokens(
                  fresh,
                  JSON.stringify(accountsState.registry),
              ) ?? fresh)
            : accountsState.registry;
    accountsState.registry = setActive(base, userId);
    void persist();
}

/**
 * Write a refreshed OAuth token pair onto an account (no-op if it is gone).
 * Resolves once every copy is written.
 */
export function updateTokens(
    userId: string,
    tokens: { accessToken: string; refreshToken?: string; expiresAt?: number },
): Promise<void> {
    accountsState.registry = updateAccountTokens(
        accountsState.registry,
        userId,
        tokens,
    );
    return persist();
}

/**
 * Remove an account; when it was active, the successor becomes active.
 * `expired`: the server ended the session, the user did not sign out. The
 * promise settles once nothing of the account is left to delete; the registry
 * itself changes at once.
 */
export async function removeAccountById(
    userId: string,
    expired = false,
): Promise<void> {
    accountsState.registry = removeAccount(accountsState.registry, userId);
    clearAccountStorage(userId, { expired });
    clearTinyAvatars();
    clearThemeCacheLocal(userId);
    await Promise.all([
        persist(),
        clearInvitePreviews(userId),
        clearRoomKeyRecipients(userId),
        // Reading an account's unsent notification replies also deletes them.
        expired ? undefined : takeQuickReplyStashes(userId),
    ]);
}

/** Expiry path: keep the surviving accounts but activate none of them. */
export function clearActiveAccount(): void {
    accountsState.registry = {
        ...accountsState.registry,
        activeUserId: null,
    };
    void persist();
}

export function getActiveAccount(): StoredAccount | null {
    return getActive(accountsState.registry);
}

/** Refresh the cached switcher-row profile of an account. */
export function updateAccountProfile(
    userId: string,
    profile: { displayName?: string | null; avatarUrl?: string | null },
): void {
    const existing = accountsState.registry.accounts.find(
        (a) => a.userId === userId,
    );
    if (!existing) return;
    accountsState.registry = upsertAccount(accountsState.registry, {
        ...existing,
        displayName:
            profile.displayName !== undefined
                ? (profile.displayName ?? undefined)
                : existing.displayName,
        avatarUrl:
            profile.avatarUrl !== undefined
                ? (profile.avatarUrl ?? undefined)
                : existing.avatarUrl,
    });
    void persist();
}

/**
 * The account's push tag (pushTag.ts), generated and persisted on first use.
 * Null when the account is not in the registry: the pusher then names no
 * account, which the push readers treat as the active one.
 */
export function ensurePushTag(userId: string): string | null {
    const existing = accountsState.registry.accounts.find(
        (a) => a.userId === userId,
    );
    if (!existing) return null;
    if (isValidPushTag(existing.pushTag)) return existing.pushTag;
    const tag = newPushTag();
    accountsState.registry = setAccountPushTag(
        accountsState.registry,
        userId,
        tag,
    );
    void persist();
    return tag;
}
