// Decrypting a pushed event with NO app running.
//
// pushDecrypt.ts covers the case where a page is open: the notification
// surface asks it, and the live client decrypts. When nothing is running (the
// Android app was swiped away, no browser tab is open) there is no client to
// ask, so this opens the account's rust-crypto store directly with the crypto
// WASM, decrypts the one event, and closes it again.
//
// It is bundled on its own (scripts/build-push-decrypt.mjs) and loaded by the
// service worker and by the hidden WebView MatrixMessagingService.java starts,
// so it must not import anything from the app beyond the store naming.
//
// Two OlmMachines on one store corrupt it, so this only runs while it holds the
// store's Web Lock exclusively; every page running crypto holds the same lock
// in shared mode (see holdCryptoStoreLock in crypto.ts). If a page has it, this
// gives up at once: that page is the one to ask.

import {
    DecryptionSettings,
    DeviceId,
    DeviceLists,
    OlmMachine,
    RoomId,
    StoreHandle,
    TrustRequirement,
    UserId,
    initAsync,
} from "@matrix-org/matrix-sdk-crypto-wasm";
import { getCryptoDbName, getCryptoLockName } from "./utils/cryptoStore";
import {
    APP_PAGE_LOCK,
    REGISTRY_STORAGE_KEY,
    refreshStoredAccount,
} from "./utils/headlessTokenRefresh";
import { parseRegistry } from "./utils/accounts";
import {
    mergeNewerTokens,
    readRegistryBackup,
    writeRegistryBackup,
} from "./utils/registryBackup";
import { cryptoDbNames } from "./utils/pendingCryptoWipe";
import {
    flushMirror,
    installIdbMirrorHook,
    restoreMissingDatabases,
    startMirroring,
} from "./idbMirror";
import { kvGet, kvSet, vaultAvailable } from "./nativeVault";
// AbortSignal.timeout, below, is newer than some Android WebViews.
import "./polyfills";

export interface HeadlessDecryptParams {
    homeserverUrl: string;
    accessToken: string;
    userId: string;
    deviceId: string;
    roomId: string;
    /** The m.room.encrypted event as the homeserver returned it. */
    event: Record<string, unknown>;
    /** Where the crypto WASM is served from. */
    wasmUrl: string;
}

export interface HeadlessDecryptResult {
    type: string;
    content: Record<string, unknown>;
}

/**
 * Bound on the to-device fetch made while holding the store lock. A page that
 * opens meanwhile waits for the lock (crypto.ts, 30s), so everything done
 * under it has to finish well inside that.
 */
const TO_DEVICE_FETCH_TIMEOUT_MS = 8000;

/**
 * Progress for logcat (HeadlessDecryptor forwards the console) and the worker
 * console. Stage names and error messages only: never keys, tokens or text.
 */
function trace(stage: string, err?: unknown): void {
    const detail =
        err === undefined
            ? ""
            : `: ${(err as { name?: string })?.name ?? "Error"} ${(err as { message?: string })?.message ?? String(err)}`;
    console.info(`[push-decrypt] ${stage}${detail}`);
}

/** A sync that carries only to-device messages and key counts. */
const TO_DEVICE_ONLY_FILTER = JSON.stringify({
    room: { rooms: [] },
    presence: { types: [] },
    account_data: { types: [] },
});

/**
 * Decrypt one event without a running client. Null when the store is in use
 * by a page, the room key is not available, or anything fails. Never throws.
 */
export async function decryptHeadless(
    params: HeadlessDecryptParams,
): Promise<HeadlessDecryptResult | null> {
    try {
        const locks = (globalThis.navigator as Navigator | undefined)?.locks;
        // Without locks there is no way to stay out of a running page's way.
        if (!locks) {
            trace("no Web Locks, giving up");
            return null;
        }
        // Load the WASM BEFORE taking the lock: it is the slow part (download
        // and compile on a cold worker), and a page opening meanwhile has to
        // wait for us.
        await initAsync(params.wasmUrl);
        trace("wasm ready");
        return await locks.request(
            getCryptoLockName(params.userId, params.deviceId),
            { mode: "exclusive", ifAvailable: true },
            (lock) => {
                if (lock) return decryptWithStore(params);
                trace("store in use by a running page");
                return null;
            },
        );
    } catch (e) {
        trace("failed", e);
        return null;
    }
}

/** Bound on the vault flush, so a slow vault never delays the notification. */
const VAULT_FLUSH_TIMEOUT_MS = 3000;

/** Flush pending store writes to the native vault, giving up after a bound. */
async function flushVaultBounded(): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            flushMirror(),
            new Promise<void>((resolve) => {
                timer = setTimeout(resolve, VAULT_FLUSH_TIMEOUT_MS);
            }),
        ]);
    } finally {
        if (timer !== undefined) clearTimeout(timer);
    }
}

async function decryptWithStore(
    params: HeadlessDecryptParams,
): Promise<HeadlessDecryptResult | null> {
    const prefix = getCryptoDbName(params.userId, params.deviceId);
    const mirrorNames = cryptoDbNames(prefix);
    // Restore BEFORE opening: opening a missing store creates an empty one,
    // which the app could then never recover from. Never throws.
    installIdbMirrorHook();
    try {
        await restoreMissingDatabases(mirrorNames);
    } catch (e) {
        trace("vault restore", e);
    }
    const store = await StoreHandle.open(prefix, undefined);
    startMirroring(mirrorNames, { verify: false });
    let machine: OlmMachine | null = null;
    try {
        machine = await OlmMachine.initFromStore(
            new UserId(params.userId),
            new DeviceId(params.deviceId),
            store,
        );
        trace("store open");
        const first = await tryDecrypt(machine, params);
        if (first) return first;
        // Usually the room key is already in the store. It is not when this
        // message started a new megolm session: its key came as a to-device
        // message in a sync no client has run yet. Fetch the pending ones and
        // try again. Nothing is acknowledged (no `since`), so the app's own
        // next sync still receives every one of them.
        if (!(await receivePendingToDevice(machine, params))) {
            trace("no room key, and no pending to-device messages");
            return null;
        }
        const second = await tryDecrypt(machine, params);
        if (!second) trace("no room key after to-device messages");
        return second;
    } finally {
        try {
            machine?.close();
        } catch {
            /* already closed */
        }
        try {
            store.free();
        } catch {
            /* already freed */
        }
        // Every exit after the open, errors included, writes what changed
        // before the page reports its result.
        await flushVaultBounded();
    }
}

async function tryDecrypt(
    machine: OlmMachine,
    params: HeadlessDecryptParams,
): Promise<HeadlessDecryptResult | null> {
    try {
        const res = await machine.decryptRoomEvent(
            JSON.stringify(params.event),
            new RoomId(params.roomId),
            new DecryptionSettings(TrustRequirement.Untrusted),
        );
        const clear = JSON.parse(res.event) as {
            type?: unknown;
            content?: unknown;
        };
        if (
            typeof clear.type !== "string" ||
            clear.type === "m.room.encrypted" ||
            !clear.content ||
            typeof clear.content !== "object"
        )
            return null;
        trace("decrypted");
        return {
            type: clear.type,
            content: clear.content as Record<string, unknown>,
        };
    } catch (e) {
        trace("decrypt", e);
        return null;
    }
}

/** Feed the server's pending to-device messages to the machine. */
async function receivePendingToDevice(
    machine: OlmMachine,
    params: HeadlessDecryptParams,
): Promise<boolean> {
    const base = params.homeserverUrl.replace(/\/+$/, "");
    const url =
        `${base}/_matrix/client/v3/sync?timeout=0&set_presence=offline` +
        `&filter=${encodeURIComponent(TO_DEVICE_ONLY_FILTER)}`;
    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${params.accessToken}` },
        signal: AbortSignal.timeout(TO_DEVICE_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
        trace(`to-device fetch: HTTP ${res.status}`);
        return false;
    }
    const sync = (await res.json()) as {
        to_device?: { events?: unknown[] };
        device_one_time_keys_count?: Record<string, number>;
        device_unused_fallback_key_types?: string[];
    };
    const events = sync.to_device?.events ?? [];
    trace(`to-device fetch: ${events.length} events`);
    if (!events.length) return false;
    await machine.receiveSyncChanges(
        JSON.stringify(events),
        new DeviceLists(),
        new Map(Object.entries(sync.device_one_time_keys_count ?? {})),
        sync.device_unused_fallback_key_types
            ? new Set(sync.device_unused_fallback_key_types)
            : undefined,
    );
    return true;
}

export interface HeadlessRefreshParams {
    userId: string;
    /** The access token the push service found not working. */
    accessToken: string;
}

export interface HeadlessRefreshResult {
    accessToken: string;
    /** Epoch ms the new token stops working, when the provider said. */
    expiresAt?: number;
}

/** Bound on each request the refresh makes (metadata, token endpoint). */
const REFRESH_FETCH_TIMEOUT_MS = 5000;

/**
 * Refresh an account's OAuth access token while no app page runs, and store
 * the rotated pair in the registry the app reads (headlessTokenRefresh.ts).
 * Null when an app page is running (it owns the refresh), the account is not
 * an OAuth one, or anything fails. Never throws.
 */
export async function refreshHeadless(
    params: HeadlessRefreshParams,
): Promise<HeadlessRefreshResult | null> {
    try {
        const locks = (globalThis.navigator as Navigator | undefined)?.locks;
        // Without locks there is no way to know no page is refreshing too.
        if (!locks) {
            trace("refresh: no Web Locks, giving up");
            return null;
        }
        return await locks.request(
            APP_PAGE_LOCK,
            { mode: "exclusive", ifAvailable: true },
            async (lock) => {
                if (!lock) {
                    trace("refresh: an app page is running, it refreshes");
                    return null;
                }
                // localStorage may have lost the last refresh's write when the
                // process died before Chromium committed it; the IndexedDB
                // copy then holds the live refresh token (mergeNewerTokens).
                const storedRaw = localStorage.getItem(REGISTRY_STORAGE_KEY);
                // The native vault copy is a third source for the same pair.
                let vaultRaw: string | null = null;
                if (vaultAvailable()) {
                    try {
                        vaultRaw = await kvGet("registry");
                    } catch (e) {
                        trace("refresh: vault read", e);
                    }
                }
                let base = parseRegistry(storedRaw);
                const fromBackup = mergeNewerTokens(
                    base,
                    await readRegistryBackup(),
                );
                if (fromBackup) base = fromBackup;
                const merged = mergeNewerTokens(base, vaultRaw) ?? fromBackup;
                const registryRaw = merged ? JSON.stringify(merged) : storedRaw;
                if (merged) {
                    trace("refresh: took newer tokens from the backup");
                    try {
                        localStorage.setItem(
                            REGISTRY_STORAGE_KEY,
                            registryRaw!,
                        );
                    } catch (e) {
                        trace("refresh: registry write", e);
                    }
                }
                const outcome = await refreshStoredAccount({
                    registryRaw,
                    userId: params.userId,
                    staleAccessToken: params.accessToken,
                    now: Date.now(),
                    fetchFn: (input, init) => fetch(input, init),
                    timeoutMs: REFRESH_FETCH_TIMEOUT_MS,
                });
                if (!outcome.ok) {
                    trace(`refresh: ${outcome.reason}`);
                    return null;
                }
                if (outcome.registryRaw !== null) {
                    // Still under the lock: the rotated refresh token must be
                    // stored before any app page can read the registry.
                    try {
                        localStorage.setItem(
                            REGISTRY_STORAGE_KEY,
                            outcome.registryRaw,
                        );
                    } catch (e) {
                        trace("refresh: registry write", e);
                    }
                    await writeRegistryBackup(outcome.registryRaw);
                    if (vaultAvailable()) {
                        try {
                            await kvSet("registry", outcome.registryRaw);
                        } catch (e) {
                            trace("refresh: vault write", e);
                        }
                    }
                    trace("refresh: refreshed");
                } else {
                    trace("refresh: stored token is newer, used as is");
                }
                return {
                    accessToken: outcome.accessToken,
                    ...(outcome.expiresAt !== undefined
                        ? { expiresAt: outcome.expiresAt }
                        : {}),
                };
            },
        );
    } catch (e) {
        trace("refresh: failed", e);
        return null;
    }
}
