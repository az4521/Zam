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
    DecryptedToDeviceEvent,
    DeviceLists,
    OlmMachine,
    RoomId,
    TrustRequirement,
    initAsync,
} from "@matrix-org/matrix-sdk-crypto-wasm";
import { getCryptoLockName } from "./utils/cryptoStore";
import { withHeadlessMachine } from "./headlessMachine";
import { acquireExclusiveLock, hasSharedLock } from "./utils/pushDecryptLock";
import {
    APP_PAGE_LOCK,
    REGISTRY_STORAGE_KEY,
    refreshStoredAccount,
} from "./utils/headlessTokenRefresh";
import { parseRegistry } from "./utils/accounts";
import {
    INVITE_PREVIEW_TYPE,
    parseInvitePreview,
    storeInvitePreview,
} from "./utils/invitePreview";
import {
    mergeNewerTokens,
    pickRecoveredRegistry,
    readRegistryBackup,
    writeRegistryBackup,
} from "./utils/registryBackup";
import { kvGet, kvSet, vaultAvailable } from "./nativeVault";
// AbortSignal.timeout, below, is newer than some Android WebViews.
import "./polyfills";

// The page's "reply" mode (a reply typed into an Android notification).
export { replyHeadless } from "./pushReplyHeadless";
// How the worker and the hidden page reach the native app's requests.
export { createHostFetch } from "./utils/hostFetch";
// What a message replies to, for the worker's notifications.
export { quotedText, replyLine, replyTargetId } from "./utils/replyQuote";

export interface HeadlessDecryptParams {
    homeserverUrl: string;
    accessToken: string;
    userId: string;
    deviceId: string;
    roomId: string;
    /** The m.room.encrypted event as the homeserver returned it. */
    event: Record<string, unknown>;
    /** The message it replies to, to decrypt with it when it is encrypted. */
    quoted?: Record<string, unknown>;
    /** Where the crypto WASM is served from. */
    wasmUrl: string;
    /** Makes the homeserver requests (hostFetch.ts); plain fetch if absent. */
    fetchFn?: typeof fetch;
}

export interface HeadlessDecryptResult {
    type: string;
    content: Record<string, unknown>;
    /** `quoted` decrypted, when its key was at hand. */
    quoted?: { type: string; content: Record<string, unknown> };
}

/**
 * Bound on the to-device fetch made while holding the store lock. A page that
 * opens meanwhile waits for the lock (crypto.ts, 30s), so everything done
 * under it has to finish well inside that.
 */
const TO_DEVICE_MSC4186_TIMEOUT_MS = 4000;
const TO_DEVICE_CLASSIC_TIMEOUT_MS = 5000;
const TO_DEVICE_RETRY_DELAY_MS = 1200;
const BACKUP_KEY_FETCH_TIMEOUT_MS = 2500;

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
 * Whether a running page currently holds the crypto store lock in shared mode.
 * Used by the Service Worker to skip waiting on a backgrounded page.
 */
export async function hasSharedStoreLock(
    userId: string,
    deviceId: string,
): Promise<boolean | null> {
    if (!userId || !deviceId) return null;
    const locks = (globalThis.navigator as Navigator | undefined)?.locks;
    return hasSharedLock(locks, getCryptoLockName(userId, deviceId));
}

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
        return await acquireExclusiveLock(
            locks,
            getCryptoLockName(params.userId, params.deviceId),
            {
                sharedWaitMs: 2000,
                exclusiveWaitMs: 9000,
                onBusy: (reason) => trace(reason),
            },
            () => decryptWithStore(params),
        );
    } catch (e) {
        trace("failed", e);
        return null;
    }
}

async function decryptWithStore(
    params: HeadlessDecryptParams,
): Promise<HeadlessDecryptResult | null> {
    return withHeadlessMachine(
        params.userId,
        params.deviceId,
        trace,
        async (machine) => {
            const result = await decryptWithMachine(machine, params);
            if (!result || params.quoted?.type !== "m.room.encrypted")
                return result;
            // An older message: its key is in the store or not worth a wait.
            const quoted = await tryDecrypt(machine, {
                ...params,
                event: params.quoted,
            });
            return quoted ? { ...result, quoted } : result;
        },
    );
}

async function decryptWithMachine(
    machine: OlmMachine,
    params: HeadlessDecryptParams,
): Promise<HeadlessDecryptResult | null> {
    const first = await tryDecrypt(machine, params);
    if (first) return first;
    // Usually the room key is already in the store. It is not when this
    // message started a new megolm session: its key came as a to-device
    // message in a sync no client has run yet. Fetch the pending ones and
    // try again. Nothing is acknowledged (no `since`), so the app's own
    // next sync still receives every one of them.
    await receivePendingToDevice(machine, params);
    const second = await tryDecrypt(machine, params);
    if (second) return second;

    // A federated room event can beat its m.room_key to-device message by
    // ~1s. Wait briefly and poll pending to-device events once more.
    await new Promise((resolve) =>
        setTimeout(resolve, TO_DEVICE_RETRY_DELAY_MS),
    );
    await receivePendingToDevice(machine, params);
    const third = await tryDecrypt(machine, params);
    if (third) return third;

    // Last resort: fetch the single session from server-side key backup if
    // this device already has the backup decryption key cached.
    if (await tryImportFromBackup(machine, params)) {
        const fourth = await tryDecrypt(machine, params);
        if (fourth) return fourth;
    }
    trace("no room key after retries and backup");
    return null;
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
    const fetchFn = params.fetchFn ?? fetch;
    let events: unknown[] | null = null;

    try {
        const mscRes = await fetchFn(
            `${base}/_matrix/client/unstable/org.matrix.simplified_msc3575/sync?timeout=0`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${params.accessToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    conn_id: "zam-push-todevice",
                    extensions: { to_device: { enabled: true } },
                }),
                signal: AbortSignal.timeout(TO_DEVICE_MSC4186_TIMEOUT_MS),
            },
        );
        if (mscRes.ok) {
            const sync = (await mscRes.json()) as {
                extensions?: { to_device?: { events?: unknown[] } };
            };
            events = sync.extensions?.to_device?.events ?? [];
            trace(`to-device msc4186: ${events.length} events`);
        } else {
            trace(`to-device msc4186: HTTP ${mscRes.status}`);
        }
    } catch (e) {
        trace("to-device msc4186", e);
    }

    if (events === null) {
        const url =
            `${base}/_matrix/client/v3/sync?timeout=0&set_presence=offline` +
            `&filter=${encodeURIComponent(TO_DEVICE_ONLY_FILTER)}`;
        const res = await fetchFn(url, {
            headers: { Authorization: `Bearer ${params.accessToken}` },
            signal: AbortSignal.timeout(TO_DEVICE_CLASSIC_TIMEOUT_MS),
        });
        if (!res.ok) {
            trace(`to-device fetch: HTTP ${res.status}`);
            return false;
        }
        const sync = (await res.json()) as {
            to_device?: { events?: unknown[] };
        };
        events = sync.to_device?.events ?? [];
        trace(`to-device fetch: ${events.length} events`);
    }

    if (!events.length) return false;
    const processed: unknown[] = await machine.receiveSyncChangesMsc4186(
        JSON.stringify(events),
        new DeviceLists(),
        new Map(),
        undefined,
    );
    await keepInvitePreviews(processed, params.userId);
    return true;
}

/**
 * The app still gets these messages from its own sync, but an Olm message
 * decrypts only once and that was just now. Room keys are in the store; an
 * invite preview would be lost, so keep it where the app looks for it.
 */
async function keepInvitePreviews(
    processed: unknown[],
    ownUserId: string,
): Promise<void> {
    for (const item of processed) {
        if (!(item instanceof DecryptedToDeviceEvent)) continue;
        try {
            const event = JSON.parse(item.rawEvent) as {
                type?: unknown;
                sender?: unknown;
                content?: unknown;
            };
            if (event.type !== INVITE_PREVIEW_TYPE) continue;
            const parsed = parseInvitePreview(event.content);
            const sender = event.sender;
            if (!parsed || typeof sender !== "string" || sender === ownUserId)
                continue;
            await storeInvitePreview(ownUserId, sender, parsed);
        } catch (e) {
            trace("invite preview", e);
        }
    }
}

/**
 * Fetch the single Megolm session from server key backup if the crypto store
 * already holds a backup decryption key. Best-effort, never throws.
 */
async function tryImportFromBackup(
    machine: OlmMachine,
    params: HeadlessDecryptParams,
): Promise<boolean> {
    try {
        const content = params.event.content as
            Record<string, unknown> | undefined;
        const sessionId = content?.session_id;
        if (typeof sessionId !== "string" || !sessionId) return false;
        const bk = await machine.getBackupKeys();
        if (!bk.backupVersion || !bk.decryptionKey) return false;

        const base = params.homeserverUrl.replace(/\/+$/, "");
        const url =
            `${base}/_matrix/client/v3/room_keys/keys/` +
            `${encodeURIComponent(params.roomId)}/${encodeURIComponent(sessionId)}` +
            `?version=${encodeURIComponent(bk.backupVersion)}`;
        const res = await (params.fetchFn ?? fetch)(url, {
            headers: { Authorization: `Bearer ${params.accessToken}` },
            signal: AbortSignal.timeout(BACKUP_KEY_FETCH_TIMEOUT_MS),
        });
        if (!res.ok) {
            trace(`backup fetch: HTTP ${res.status}`);
            return false;
        }
        const body = (await res.json()) as {
            session_data?: {
                ephemeral?: unknown;
                mac?: unknown;
                ciphertext?: unknown;
            };
        };
        const sd = body.session_data;
        if (
            !sd ||
            typeof sd.ephemeral !== "string" ||
            typeof sd.mac !== "string" ||
            typeof sd.ciphertext !== "string"
        ) {
            return false;
        }
        const decrypted = JSON.parse(
            bk.decryptionKey.decryptV1(sd.ephemeral, sd.mac, sd.ciphertext),
        ) as Record<string, unknown>;
        decrypted.session_id = sessionId;
        decrypted.room_id = params.roomId;
        const keysByRoom = new Map([
            [new RoomId(params.roomId), new Map([[sessionId, decrypted]])],
        ]);
        await machine.importBackedUpRoomKeys(
            keysByRoom,
            () => {},
            bk.backupVersion,
        );
        trace("imported key from backup");
        return true;
    } catch (e) {
        trace("backup", e);
        return false;
    }
}

export interface HeadlessRefreshParams {
    userId: string;
    /** The access token the push service found not working. */
    accessToken: string;
    /** As in HeadlessDecryptParams. */
    fetchFn?: typeof fetch;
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
        return await acquireExclusiveLock(
            locks,
            APP_PAGE_LOCK,
            {
                sharedWaitMs: 1500,
                exclusiveWaitMs: 6000,
                onBusy: (reason) => trace(`refresh: ${reason}`),
            },
            async () => {
                const hasLocalStorage = typeof localStorage !== "undefined";
                // localStorage may have lost the last refresh's write when the
                // process died before Chromium committed it (and Service
                // Workers have no localStorage at all); the IndexedDB copy
                // holds the live refresh token.
                const storedRaw = hasLocalStorage
                    ? localStorage.getItem(REGISTRY_STORAGE_KEY)
                    : null;
                const backupRaw = await readRegistryBackup();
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
                let tookFromBackup = false;
                if (base.accounts.length === 0) {
                    const recovered =
                        pickRecoveredRegistry(base, backupRaw) ??
                        pickRecoveredRegistry(base, vaultRaw);
                    if (recovered) {
                        base = recovered;
                        tookFromBackup = true;
                    }
                } else {
                    const fromBackup = mergeNewerTokens(base, backupRaw);
                    if (fromBackup) {
                        base = fromBackup;
                        tookFromBackup = true;
                    }
                    const fromVault = mergeNewerTokens(base, vaultRaw);
                    if (fromVault) {
                        base = fromVault;
                        tookFromBackup = true;
                    }
                }
                const registryRaw =
                    base.accounts.length > 0 ? JSON.stringify(base) : storedRaw;
                if (tookFromBackup && hasLocalStorage && registryRaw) {
                    trace("refresh: took newer tokens from the backup");
                    try {
                        localStorage.setItem(REGISTRY_STORAGE_KEY, registryRaw);
                    } catch (e) {
                        trace("refresh: registry write", e);
                    }
                }
                const outcome = await refreshStoredAccount({
                    registryRaw,
                    userId: params.userId,
                    staleAccessToken: params.accessToken,
                    now: Date.now(),
                    fetchFn:
                        params.fetchFn ?? ((input, init) => fetch(input, init)),
                    timeoutMs: REFRESH_FETCH_TIMEOUT_MS,
                });
                if (!outcome.ok) {
                    trace(`refresh: ${outcome.reason}`);
                    return null;
                }
                if (outcome.registryRaw !== null) {
                    // Still under the lock: the rotated refresh token must be
                    // stored before any app page can read the registry.
                    if (hasLocalStorage) {
                        try {
                            localStorage.setItem(
                                REGISTRY_STORAGE_KEY,
                                outcome.registryRaw,
                            );
                        } catch (e) {
                            trace("refresh: registry write", e);
                        }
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
