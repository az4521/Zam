/**
 * E2EE (rust-crypto) boundary. Kept out of the 3.6k-line `client.ts` because
 * crypto is a whole subsystem with several stacked layers; it shares the single
 * `matrixClient` via the `getClient()` accessor exported from `runtime.ts`.
 *
 * Layer 0: initialise crypto so incoming `m.room.encrypted` events decrypt and
 * outgoing messages auto-encrypt in already-encrypted rooms.
 * Layer 1 (this file too): device & user verification by emoji (SAS) or QR code
 * — request wrappers, an incoming-request subscription, and trust-status reads.
 * The raw `VerificationRequest`/`Verifier` SDK objects never leave this module;
 * callers drive a plain `VerificationController`. Cross-signing, key backup,
 * and enable-encryption UI are Layers 2–4.
 */

import { tForPlatform } from "$lib/i18n/appText";
import { t, type MessageKey } from "$lib/i18n";
import { clearDecryptedImageCache } from "$lib/utils/decryptedImageCache";
import { bootMark } from "$lib/utils/bootTiming";
import {
    ownKeysCheckMode,
    type OwnKeysCheckMode,
    type OwnKeysVerdict,
} from "$lib/utils/ownDeviceKeysCheck";
import { decryptedBlobs } from "$lib/utils/decryptedBlobCache";
import {
    dehydrationOptions,
    STARTUP_DEHYDRATION_DELAY_MS,
    type DehydrationTrigger,
} from "$lib/utils/dehydration";
import {
    ClientEvent,
    EventTimeline,
    MatrixEvent,
    MatrixEventEvent,
    Method,
    RoomMemberEvent,
    RoomStateEvent,
} from "matrix-js-sdk";
import type {
    AuthDict,
    MatrixClient,
    MatrixError,
    Room,
    UIAuthCallback,
} from "matrix-js-sdk";
import {
    CryptoEvent,
    VerificationRequestEvent,
    VerifierEvent,
    ImportRoomKeyStage,
    decodeRecoveryKey,
    deriveRecoveryKeyFromPassphrase,
    DecryptionKeyDoesNotMatchError,
    AllDevicesIsolationMode,
    OnlySignedDevicesIsolationMode,
} from "matrix-js-sdk/lib/crypto-api";
import type {
    VerificationRequest,
    Verifier,
    ShowSasCallbacks,
    ShowQrCodeCallbacks,
    EmojiMapping,
    CryptoCallbacks,
    ImportRoomKeyProgressData,
} from "matrix-js-sdk/lib/crypto-api";
import { createDirectMessage, holdSlidingSyncRoom } from "$lib/matrix/client";
import { VerificationPhaseValue } from "$lib/utils/verification";
import { getClient } from "$lib/matrix/runtime";
import {
    attachKeyBackfill,
    keyRecipients,
    recordKeyRecipients,
} from "$lib/matrix/keyBackfill";
import {
    installKeyBundleGuard,
    type KeyBundleBackend,
} from "$lib/matrix/keyBundleGuard";
import { attachPushKeys } from "$lib/pushKeys";
import { attachFileTransfer } from "$lib/matrix/fileTransfer";
import { attachInvitePreviews } from "$lib/matrix/invitePreview";
import { installRekeyRepair } from "$lib/matrix/rekeyRepair";
import {
    ROOM_ENCRYPTION_EVENT_TYPE,
    shouldEncryptNewDm,
} from "$lib/utils/roomEncryption";
import { settingsState } from "$lib/stores/settings.svelte";
import {
    getCryptoDbName,
    getCryptoLockName,
    getCryptoOwnerLockName,
} from "$lib/utils/cryptoStore";
import { createAsyncWorkTracker } from "$lib/utils/asyncWorkTracker";
import {
    cryptoDbNames,
    readPendingWipes,
    rememberPendingWipe,
    writePendingWipes,
    wipesToRetry,
    type PendingWipe,
} from "$lib/utils/pendingCryptoWipe";
import {
    readScoped,
    removeScoped,
    writeScoped,
} from "$lib/utils/scopedStorage";
import {
    dropMirror,
    installIdbMirrorHook,
    restoreMissingDatabases,
    startMirroring,
} from "$lib/idbMirror";
import { normalizeRecoveryKey } from "$lib/utils/recoveryKey";
import { passphraseParams } from "$lib/utils/recoveryPassphrase";
import {
    qrMethodOptions,
    NO_METHOD_OPTIONS,
    VerificationMethodValue,
    type QrMethodOptions,
} from "$lib/utils/qrVerification";
import { restoreResultLabel, type RestoreProgress } from "$lib/utils/keyBackup";
import {
    beginKeyRestore,
    endKeyRestore,
    keyRestoreState,
    setKeyRestoreProgress,
} from "$lib/stores/keyRestore.svelte";
import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
import {
    decryptKeyExportFile,
    encryptKeyExportFile,
} from "$lib/utils/keyExportFile";
import type {
    SecurityRead,
    SecurityPosture,
    SecuritySetupState,
} from "$lib/utils/securityStatusView";
import { securitySetupState } from "$lib/utils/securityStatusView";
import {
    accountApprovalStage,
    supportsPasswordUia,
} from "$lib/utils/deviceSessions";
import { bumpTimelineTick } from "$lib/stores/messages.svelte";
import { bumpSecurityTick } from "$lib/stores/security.svelte";
import { setSessionCryptoStatus } from "$lib/stores/sessionHealth.svelte";
import { reportStorageError } from "$lib/stores/storageHealth.svelte";
import { cryptoFailureKind } from "$lib/utils/storageFull";
import {
    setIdentityAlert,
    clearIdentityAlerts,
} from "$lib/stores/identityAlerts.svelte";

// Graceful-degradation flag. Stays false if rust-crypto fails to initialise
// (e.g. WASM can't load, or the device is out of storage): the app keeps
// working for unencrypted rooms and encrypted rooms render UTD placeholders
// instead of crashing. That is never silent: the failure and its reason go
// to sessionHealth, whose banner says encryption is off on this device and
// why, and a storage-full cause also raises the out-of-storage banner.
let cryptoAvailable = false;

// The client events initRustCrypto subscribes the crypto engine it creates to
// (matrix-js-sdk client.js). A restart (restartCrypto) has to take the old
// engine's handlers off first: they are bound to an engine that is closed by
// then, and would throw in the middle of sync processing.
const RUST_CRYPTO_CLIENT_EVENTS = [
    RoomMemberEvent.Membership,
    RoomStateEvent.Events,
    ClientEvent.Event,
] as const;
// Every call into the crypto engine (OlmMachine) still running, whoever made
// it: the SDK hands the machine to several internal helpers, so its class is
// wrapped rather than one reference. Closing the machine stops new calls but
// not ones already inside it, and those still write to the store; letting go
// of the store's lock before they finish would let the push decryptor write
// underneath them (see waitForCryptoEngineIdle).
const engineWork = createAsyncWorkTracker();
let engineWorkTracked = false;

async function trackEngineWork(): Promise<void> {
    if (engineWorkTracked) return;
    try {
        // The same module instance matrix-js-sdk loads (it's deduplicated),
        // fetched lazily as the SDK does, so it stays out of the main bundle.
        const { OlmMachine } =
            await import("@matrix-org/matrix-sdk-crypto-wasm");
        engineWork.track(OlmMachine.prototype, ["free", "close"]);
        engineWorkTracked = true;
    } catch (err) {
        console.warn("[matrix] can't track crypto engine work", err);
    }
}

/**
 * Wait until every call already running inside the crypto engine has
 * finished. True once idle; false if that took longer than `timeoutMs`, or
 * the engine's work can't be tracked here (then nothing can be promised).
 */
export async function waitForCryptoEngineIdle(
    timeoutMs: number,
): Promise<boolean> {
    if (!engineWorkTracked) return false;
    return engineWork.waitForIdle(timeoutMs);
}

// Teardown for the key backfill attached to the running engine's client.
let detachKeyBackfill: (() => void) | null = null;
let detachPushKeys: (() => void) | null = null;
let detachFileTransfer: (() => void) | null = null;
let detachInvitePreviews: (() => void) | null = null;

// How many times initCrypto tries to start the engine, and the pause before
// each retry. Most failures are passing (the WASM download, an IndexedDB
// hiccup), and running without crypto loses the room keys sent meanwhile.
const CRYPTO_INIT_ATTEMPTS = 3;
const CRYPTO_INIT_RETRY_MS = 2000;

// Those handlers, as added by the last initRustCrypto on `engineClient`.
let engineHandlers: [string, (...args: unknown[]) => void][] = [];
let engineClient: MatrixClient | null = null;

// Remembers the last client we attached the decryption listener to so a
// re-init (account switch) doesn't stack duplicate listeners.
let decryptionListenerClient: MatrixClient | null = null;
let decryptionHandler: ((event: MatrixEvent) => void) | null = null;

/** Whether rust-crypto initialised successfully for the current session. */
export function isCryptoAvailable(): boolean {
    return cryptoAvailable;
}

// Why the last initCrypto failed, for the client-log export header.
let cryptoInitError: string | null = null;

function describeError(err: unknown): string {
    if (err instanceof Error) return `${err.name}: ${err.message}`;
    return String(err);
}

/** The last initCrypto failure ("Name: message"), or null if it succeeded. */
export function getCryptoInitError(): string | null {
    return cryptoInitError;
}

/**
 * Apply the account's "only send to verified devices" preference.
 *
 * `globalBlacklistUnverifiedDevices` is a plain mutable property on the crypto
 * api and is IN-MEMORY ONLY — it is not persisted by the SDK, so it has to be
 * re-applied after every `initCrypto` (see the call there), not just when the
 * user flips the toggle. Deliberately NOT `setDeviceIsolationMode`: that also
 * refuses to DECRYPT from non-cross-signed devices, which is a much bigger
 * behaviour change than this setting promises.
 */
export function applyVerifiedOnlySending(enabled: boolean): void {
    const crypto = getClient()?.getCrypto();
    if (!crypto) return;
    crypto.globalBlacklistUnverifiedDevices = enabled;
}

/**
 * MSC4153: apply the device isolation mode. When enabled, keys are only shared
 * with cross-signed devices (others get `m.room_key.withheld` /
 * `m.unverified`) and events from non-cross-signed devices fail to decrypt
 * instead of rendering. Like `globalBlacklistUnverifiedDevices` this is
 * in-memory only, so it is re-applied on every `initCrypto`.
 */
export function applyDeviceIsolation(excludeInsecure: boolean): void {
    const client = getClient();
    const crypto = client?.getCrypto();
    crypto?.setDeviceIsolationMode(
        excludeInsecure
            ? new OnlySignedDevicesIsolationMode()
            : new AllDevicesIsolationMode(false),
    );
    // The SDK only retries a failed decryption when a new room key arrives, so
    // messages refused under the strict mode would stay locked until reload
    // after the user relaxes it. Retry the loaded ones now.
    if (client && crypto && !excludeInsecure) {
        for (const room of client.getRooms()) {
            for (const ev of room.getLiveTimeline().getEvents()) {
                if (!ev.isDecryptionFailure()) continue;
                ev.attemptDecryption(crypto as never, { isRetry: true }).catch(
                    () => {},
                );
            }
        }
    }
    clearEventShieldCache();
    bumpTimelineTick();
}

// Store locks this page holds, each with the call that lets it go; see
// holdCryptoStoreLock and releaseCryptoStoreLocks.
const heldCryptoStoreLocks = new Map<string, () => void>();
// How long to wait for a push-notification decrypt to let go of the store.
// Its work under the lock is bounded well below this (pushDecryptHeadless.ts);
// this only stops a wedged one from hanging boot forever.
const CRYPTO_LOCK_WAIT_MS = 30000;

/**
 * Take the crypto store's Web Lock in shared mode and keep it for the life of
 * the page. The push-notification decryptor (pushDecryptHeadless.ts) needs it
 * exclusively, so it never opens the store while a page has it open. Tabs are
 * kept apart by claimSessionOwnership, not by this lock.
 *
 * Resolves true once granted (or where Web Locks are unusable, in which case
 * the decryptor refuses to run at all). Resolves false if the decryptor still
 * holds it after the wait: the caller must then NOT open the store, since two
 * OlmMachines on one store corrupt it. The queued request is withdrawn so a
 * later grant can't be mistaken for one this session holds.
 */
async function holdCryptoStoreLock(name: string): Promise<boolean> {
    if (heldCryptoStoreLocks.has(name)) return true;
    const locks =
        typeof navigator !== "undefined" ? navigator.locks : undefined;
    if (!locks) return true;
    const abort = new AbortController();
    return new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => {
            abort.abort();
            resolve(false);
        }, CRYPTO_LOCK_WAIT_MS);
        locks
            .request(name, { mode: "shared", signal: abort.signal }, () => {
                clearTimeout(timer);
                resolve(true);
                // Held until releaseCryptoStoreLocks resolves this.
                return new Promise<void>((release) => {
                    heldCryptoStoreLocks.set(name, release);
                });
            })
            .catch((e: unknown) => {
                clearTimeout(timer);
                // Our own abort: not granted. Anything else means locks don't
                // work in this context, and the decryptor can't take them
                // either, so there is nobody to collide with.
                resolve((e as { name?: string })?.name !== "AbortError");
            });
    });
}

/**
 * Let go of every crypto store lock this page holds, so the push decryptor
 * can open the store. ONLY once this page's OlmMachine is closed for good
 * (the client stopped, and the page reloads before it uses crypto again):
 * two OlmMachines on one store corrupt it. See backgroundRelease.ts.
 */
export function releaseCryptoStoreLocks(): void {
    for (const release of heldCryptoStoreLocks.values()) release();
    heldCryptoStoreLocks.clear();
}

// Sessions this page runs; see claimSessionOwnership.
const ownedSessions = new Set<string>();

function sessionOwnerLocks(): LockManager | undefined {
    return typeof navigator !== "undefined" ? navigator.locks : undefined;
}

/**
 * Make this page the only one running a session, for the rest of its life.
 * A second tab must stay out completely: each OlmMachine keeps its own copy
 * of the account in memory, so two of them hand out different one-time keys
 * under the same ids (the server then refuses every key upload from one of
 * them), and each tab's sync acknowledges to-device messages, room keys
 * included, that only the other one saw.
 *
 * False when another page runs the session. The browser drops the lock when a
 * page closes or crashes, so it can't go stale. True where Web Locks are
 * unusable: nothing can be enforced there, and those contexts (old Android
 * WebViews) only ever have the one page.
 */
export function claimSessionOwnership(
    userId: string,
    deviceId: string,
): Promise<boolean> {
    const name = getCryptoOwnerLockName(userId, deviceId);
    const locks = sessionOwnerLocks();
    if (!locks || ownedSessions.has(name)) return Promise.resolve(true);
    return new Promise<boolean>((resolve) => {
        locks
            .request(name, { mode: "exclusive", ifAvailable: true }, (lock) => {
                resolve(!!lock);
                if (!lock) return undefined;
                ownedSessions.add(name);
                return new Promise<void>(() => {});
            })
            .catch(() => resolve(true));
    });
}

/**
 * Resolves once the page running this session has gone. The caller reloads:
 * that page may have signed out, so nothing read at boot can be trusted.
 */
export function waitForSessionOwnership(
    userId: string,
    deviceId: string,
): Promise<void> {
    const locks = sessionOwnerLocks();
    if (!locks) return Promise.resolve();
    return new Promise<void>((resolve) => {
        locks
            .request(getCryptoOwnerLockName(userId, deviceId), () => {
                resolve();
                return new Promise<void>(() => {});
            })
            .catch(() => resolve());
    });
}

/** How long a release or restart waits for the crypto engine to go idle. */
export const ENGINE_IDLE_TIMEOUT_MS = 15_000;

/**
 * Start a fresh crypto engine on a client whose engine was stopped (by
 * stopClient) to free the store in the background (backgroundRelease.ts).
 * matrix-js-sdk refuses a second initRustCrypto while it still has the old
 * engine, so that is cleared first, along with the client event handlers it
 * bound to the closed engine. Waits for the store lock, which a push
 * decrypt may hold. True when crypto is running again.
 */
export async function restartCrypto(
    client: MatrixClient,
    userId: string,
    deviceId: string,
): Promise<boolean> {
    // The old engine may still be finishing calls it took before it closed
    // (if it was never released, nobody waited for them). A new engine must
    // not open the store underneath them; the caller reloads instead, which
    // ends them for certain.
    if (!(await waitForCryptoEngineIdle(ENGINE_IDLE_TIMEOUT_MS))) return false;
    if (engineClient === client) {
        for (const [event, handler] of engineHandlers)
            client.off(event as never, handler as never);
    }
    engineHandlers = [];
    engineClient = null;
    // Private in the typings; the only thing initRustCrypto checks.
    (client as unknown as { cryptoBackend?: unknown }).cryptoBackend =
        undefined;
    await initCrypto(client, userId, deviceId);
    return cryptoAvailable && !!client.getCrypto();
}

/**
 * Initialise rust-crypto for a freshly-authenticated client. Call at the end of
 * `createAuthenticatedClient`, before `startClient`, so the crypto layer is
 * ready before sync processes to-device / encrypted events.
 *
 * The crypto IndexedDB is keyed per account via `cryptoDatabasePrefix` — the
 * SDK warns that sharing one crypto store across accounts corrupts data and
 * breaks decryption. At-rest encryption of the store is deferred (Layer 0 uses
 * a plaintext store, same as Element Web's default).
 *
 * Never throws: on failure it logs, leaves `cryptoAvailable` false, and returns
 * so sync can proceed unencrypted.
 */
export async function initCrypto(
    client: MatrixClient,
    userId: string,
    deviceId: string,
): Promise<void> {
    cryptoAvailable = false;
    cryptoInitError = null;
    setSessionCryptoStatus(null);
    console.info(`[matrix] rust-crypto init starting for device ${deviceId}`);
    bootMark("crypto-start");
    detachKeyBackfill?.();
    detachKeyBackfill = null;
    detachPushKeys?.();
    detachPushKeys = null;
    detachFileTransfer?.();
    detachFileTransfer = null;
    detachInvitePreviews?.();
    detachInvitePreviews = null;
    // Session expiry drops back to the login view in place (no reload), so a
    // re-login re-enters here in the same JS context — against a fresh crypto
    // store that knows nothing about sender devices. Verdicts memoised for the
    // old session would be served for the same event ids and under-warn.
    clearEventShieldCache();
    clearDecryptedImageCache();
    decryptedBlobs.clear();
    backupSessionsRemaining = null;
    // The 4S key cache backs the cryptoCallbacks of whichever client is live;
    // a previous account's recovery key must not outlive its session.
    secretStorageKeys.clear();
    try {
        if (!(await holdCryptoStoreLock(getCryptoLockName(userId, deviceId)))) {
            throw new Error(
                "crypto store is still held by a push-notification decrypt",
            );
        }
        bootMark("crypto-lock");
        // Restore the store from the native vault if Chromium deleted it, before
        // the engine opens (and so creates an empty one). Never throws.
        const mirrorNames = cryptoDbNames(getCryptoDbName(userId, deviceId));
        try {
            installIdbMirrorHook();
            const restored = await restoreMissingDatabases(mirrorNames);
            if (restored.length > 0) {
                console.warn(
                    "[crypto] restored the encryption store from the device vault",
                    restored,
                );
                showToast(t("crypto.restoredFromVault"), { tone: "accent" });
            }
        } catch (e) {
            console.warn("[crypto] vault restore failed", e);
        }
        await trackEngineWork();
        bootMark("crypto-wasm");
        const emitter = client as unknown as {
            listeners?(event: string): ((...args: unknown[]) => void)[];
        };
        const handlersOf = (e: string) => emitter.listeners?.(e) ?? [];
        const before = new Map(
            RUST_CRYPTO_CLIENT_EVENTS.map((e) => [e, handlersOf(e)]),
        );
        for (let attempt = 1; ; attempt++) {
            try {
                await client.initRustCrypto({
                    cryptoDatabasePrefix: getCryptoDbName(userId, deviceId),
                });
                break;
            } catch (err) {
                console.error(
                    `[matrix] rust-crypto init attempt ${attempt}/${CRYPTO_INIT_ATTEMPTS} failed: ${describeError(err)}`,
                    err,
                );
                reportStorageError(err, { fromIndexedDB: true });
                if (attempt >= CRYPTO_INIT_ATTEMPTS) throw err;
                await new Promise((r) =>
                    setTimeout(r, CRYPTO_INIT_RETRY_MS * attempt),
                );
            }
        }
        bootMark("crypto-ready");
        startMirroring(mirrorNames);
        engineClient = client;
        engineHandlers = RUST_CRYPTO_CLIENT_EVENTS.flatMap((e) =>
            handlersOf(e)
                .filter((l) => !before.get(e)!.includes(l))
                .map((l): [string, (...args: unknown[]) => void] => [e, l]),
        );
        cryptoAvailable = true;
        setSessionCryptoStatus(true);
        console.info(`[matrix] rust-crypto initialised for device ${deviceId}`);
        // `globalBlacklistUnverifiedDevices` is in-memory only on the crypto
        // api, so the persisted preference has to be re-applied every session.
        // Read straight from storage, scoped to the `userId` we were handed,
        // rather than from the settings store: initCrypto runs during login
        // (from `createAuthenticatedClient` in client.ts) but the store is
        // only repointed at the new account by `reloadAccountSettings()`,
        // which AppShell.svelte calls after mount — so on an account switch
        // the store still holds the PREVIOUS account's preference right here.
        const cryptoApi = client.getCrypto();
        if (cryptoApi) {
            cryptoApi.globalBlacklistUnverifiedDevices =
                readScoped("settings:sendToVerifiedOnly", userId) === "true";
            // MSC4153 isolation is opt-in: only an explicit "true" enables it.
            cryptoApi.setDeviceIsolationMode(
                readScoped("settings:excludeInsecureDevices", userId) === "true"
                    ? new OnlySignedDevicesIsolationMode()
                    : new AllDevicesIsolationMode(false),
            );
        }
        attachDecryptionListener(client);
        attachSecurityListeners(client);
        detachKeyBackfill = attachKeyBackfill(client);
        try {
            detachPushKeys = attachPushKeys(client);
        } catch (e) {
            console.warn("[push-keys] not started", e);
        }
        detachFileTransfer = attachFileTransfer(client);
        detachInvitePreviews = attachInvitePreviews(client);
        // Every send goes through the backend's encryptEvent, which throws when
        // the room has no in-memory encryptor. Configure the room first.
        installEncryptGuard(cryptoApi as CryptoSyncHooks | null, userId);
        installKeyBundleGuard(
            cryptoApi as KeyBundleBackend | null,
            () => getClient() === client,
        );
        if (!(await installRekeyRepair(cryptoApi, { userId, deviceId })))
            console.warn("[matrix] can't watch for re-keyed sessions");
        bootMark("rekey-repair-done");
        scheduleStartupDehydration(client);
    } catch (err) {
        cryptoInitError = describeError(err);
        console.error(
            `[matrix] RUST-CRYPTO INIT FAILED for device ${deviceId}: ` +
                `${cryptoInitError}. Encrypted rooms will show placeholders, ` +
                "this session can't send to encrypted rooms and its device " +
                "keys won't be published",
            err,
        );
        reportStorageError(err, { fromIndexedDB: true });
        setSessionCryptoStatus(false, {
            kind: cryptoFailureKind(err),
            detail: cryptoInitError,
        });
    }
}

// ─── MSC3814 dehydrated devices ──────────────────────────────────────────────
//
// A dehydrated device is an offline stand-in the server holds for the account:
// senders share room keys with it like any other device, so a session that
// logs in after every other device went away can rehydrate it and read what
// arrived meanwhile. The SDK does the work (key in 4S as `org.matrix.msc3814`,
// weekly rotation); we only decide when to start it (utils/dehydration.ts).

let dehydrationChain: Promise<void> = Promise.resolve();
let startupDehydrationTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Start (or refresh) device dehydration for `client`. Runs are serialised so
 * two triggers never upload two devices at once. Best-effort: an unsupporting
 * server, missing cross-signing or 4S, or any failure only logs.
 */
function runDehydration(client: MatrixClient, trigger: DehydrationTrigger) {
    dehydrationChain = dehydrationChain.then(async () => {
        const crypto = client.getCrypto();
        if (!crypto || getClient() !== client) return;
        try {
            if (!(await crypto.isDehydrationSupported())) return;
            // startDehydration throws without these; on startup that is the
            // ordinary state of an account without recovery, so skip quietly.
            if (
                !(await crypto.isCrossSigningReady()) ||
                !(await crypto.isSecretStorageReady())
            )
                return;
            if (getClient() !== client) return;
            await crypto.startDehydration(dehydrationOptions(trigger));
            bumpSecurityTick();
        } catch (e) {
            console.warn(`[matrix] device dehydration (${trigger}) failed`, e);
        }
    });
}

/** Resolves once every dehydration run started so far has finished. */
export function dehydrationSettled(): Promise<void> {
    return dehydrationChain;
}

export type DehydrationStatus = "unsupported" | "off" | "on";

/**
 * Whether the account has a dehydrated device on the server: `on` when one
 * exists, `off` when the server supports them but holds none, `unsupported`
 * when it does not know the endpoint. Null when it can't be read.
 */
export async function getDehydrationStatus(): Promise<DehydrationStatus | null> {
    const client = getClient();
    if (!client) return null;
    try {
        await client.http.authedRequest(
            Method.Get,
            "/dehydrated_device",
            undefined,
            undefined,
            { prefix: "/_matrix/client/unstable/org.matrix.msc3814.v1" },
        );
        return "on";
    } catch (e) {
        const code = (e as MatrixError).errcode;
        if (code === "M_UNRECOGNIZED") return "unsupported";
        if (code === "M_NOT_FOUND") return "off";
        return null;
    }
}

/** Refresh the dehydrated device a little after boot, off the critical path. */
function scheduleStartupDehydration(client: MatrixClient): void {
    if (startupDehydrationTimer) clearTimeout(startupDehydrationTimer);
    startupDehydrationTimer = setTimeout(() => {
        startupDehydrationTimer = null;
        runDehydration(client, "startup");
    }, STARTUP_DEHYDRATION_DELAY_MS);
}

/**
 * Bump the timeline tick when an event decrypts after it was first rendered
 * (keys arrived mid-session). The derived timeline re-runs and the UTD
 * placeholder row swaps to real content. The MatrixClient re-emits
 * `MatrixEventEvent.Decrypted` for events it manages.
 */
function attachDecryptionListener(client: MatrixClient): void {
    if (decryptionListenerClient === client) return;
    detachDecryptionListener();
    const handler = (event: MatrixEvent): void => {
        // A re-decryption can change the verdict (e.g. a backup-restored key
        // later superseded by the sender's own), so forget the memoised one.
        const id = event.getId();
        if (id) eventShieldCache.delete(id);
        bumpTimelineTick();
    };
    client.on(MatrixEventEvent.Decrypted as never, handler as never);
    decryptionListenerClient = client;
    decryptionHandler = handler;
}

function detachDecryptionListener(): void {
    if (decryptionListenerClient && decryptionHandler) {
        decryptionListenerClient.off(
            MatrixEventEvent.Decrypted as never,
            decryptionHandler as never,
        );
    }
    decryptionListenerClient = null;
    decryptionHandler = null;
}

// Crypto events that change the Security & Encryption view-model (Layers 2-3):
// cross-signing keys appearing/changing, and key-backup state flipping (backup
// enabled/disabled, the backup key getting cached on unlock, a backup failure).
// Any of them bumps `securityTick` so the settings section re-reads
// `getSecurityStatus()` / `getBackupStatus()`.
//
// The last two are about TRUST rather than settings: verifying a device or
// re-fetching a user's device list changes the shield on every message they
// sent, so they also drop the per-event shield memo. Without them a shield
// goes stale the moment a device is verified.
const SECURITY_EVENTS = [
    CryptoEvent.KeysChanged,
    CryptoEvent.KeyBackupStatus,
    CryptoEvent.KeyBackupDecryptionKeyCached,
    CryptoEvent.KeyBackupFailed,
    CryptoEvent.UserTrustStatusChanged,
    CryptoEvent.DevicesUpdated,
] as const;

// Last `CryptoEvent.KeyBackupSessionsRemaining` payload — how many room keys
// this session still has to upload to the backup. Null until the SDK reports
// (it only emits while a backup is active), and reset per session because it
// describes THIS client's upload queue, not account state.
let backupSessionsRemaining: number | null = null;
let sessionsRemainingClient: MatrixClient | null = null;
let sessionsRemainingHandler: ((remaining: number) => void) | null = null;

let securityListenerClient: MatrixClient | null = null;
let securityHandler: (() => void) | null = null;

function attachSecurityListeners(client: MatrixClient): void {
    if (securityListenerClient === client) return;
    detachSecurityListeners();
    const handler = (): void => {
        // Trust changed somewhere: every cached shield verdict is now suspect.
        clearEventShieldCache();
        bumpSecurityTick();
    };
    for (const event of SECURITY_EVENTS) {
        client.on(event as never, handler as never);
    }
    // MSC4153: a cross-signing identity changing must be surfaced. The trust
    // event carries the affected user; our own keys changing arrives as
    // `KeysChanged`.
    const trustHandler = (userId: string): void => {
        void refreshIdentityAlert(userId);
    };
    const keysHandler = (): void => {
        const me = getClient()?.getUserId();
        if (me) void refreshIdentityAlert(me);
    };
    client.on(
        CryptoEvent.UserTrustStatusChanged as never,
        trustHandler as never,
    );
    client.on(CryptoEvent.KeysChanged as never, keysHandler as never);
    identityHandlers = { trustHandler, keysHandler };
    keysHandler();
    // `KeyBackupSessionsRemaining` carries a `(remaining: number)` payload, so
    // it can't ride the shared no-arg handler above — it gets its own pair.
    const remainingHandler = (remaining: number): void => {
        backupSessionsRemaining = remaining;
        bumpSecurityTick();
    };
    client.on(
        CryptoEvent.KeyBackupSessionsRemaining as never,
        remainingHandler as never,
    );
    sessionsRemainingClient = client;
    sessionsRemainingHandler = remainingHandler;
    securityListenerClient = client;
    securityHandler = handler;
}

let identityHandlers: {
    trustHandler: (userId: string) => void;
    keysHandler: () => void;
} | null = null;

/**
 * Re-read one user's cross-signing status and raise or clear their identity
 * alert. Other users alert on `needsUserApproval` (identity replaced since we
 * pinned it). Our own account alerts when we were verified before but this
 * session no longer is: our keys were replaced and devices must re-sign.
 */
export async function refreshIdentityAlert(userId: string): Promise<void> {
    const client = getClient();
    const crypto = client?.getCrypto();
    if (!crypto) return;
    try {
        const status = await crypto.getUserVerificationStatus(userId);
        const own = userId === client?.getUserId();
        const raised = own
            ? status.known &&
              !status.isVerified() &&
              status.wasCrossSigningVerified()
            : status.needsUserApproval;
        setIdentityAlert(
            raised
                ? {
                      userId,
                      own,
                      wasVerified: status.wasCrossSigningVerified(),
                  }
                : null,
            userId,
        );
    } catch {
        // Never let an alert lookup break sync or rendering.
    }
}

/** Check every joined member of an encrypted room (bounded) for a changed identity. */
export async function checkRoomIdentities(roomId: string): Promise<void> {
    const room = getClient()?.getRoom(roomId);
    if (!room || !isRoomEncrypted(room)) return;
    const me = getClient()?.getUserId();
    const members = room
        .getJoinedMembers()
        .map((m) => m.userId)
        .filter((id) => id !== me)
        .slice(0, 200);
    await Promise.all(members.map((id) => refreshIdentityAlert(id)));
}

/** Accept a user's new identity (pin it) so sending to them resumes. */
export async function acceptIdentityChange(userId: string): Promise<void> {
    await getClient()?.getCrypto()?.pinCurrentUserIdentity(userId);
    await refreshIdentityAlert(userId);
}

/** Drop the "must stay verified" requirement for a user whose identity changed. */
export async function withdrawVerificationRequirement(
    userId: string,
): Promise<void> {
    await getClient()?.getCrypto()?.withdrawVerificationRequirement(userId);
    await refreshIdentityAlert(userId);
}

function detachSecurityListeners(): void {
    if (securityListenerClient && identityHandlers) {
        securityListenerClient.off(
            CryptoEvent.UserTrustStatusChanged as never,
            identityHandlers.trustHandler as never,
        );
        securityListenerClient.off(
            CryptoEvent.KeysChanged as never,
            identityHandlers.keysHandler as never,
        );
    }
    identityHandlers = null;
    clearIdentityAlerts();
    if (securityListenerClient && securityHandler) {
        for (const event of SECURITY_EVENTS) {
            securityListenerClient.off(
                event as never,
                securityHandler as never,
            );
        }
    }
    if (sessionsRemainingClient && sessionsRemainingHandler) {
        sessionsRemainingClient.off(
            CryptoEvent.KeyBackupSessionsRemaining as never,
            sessionsRemainingHandler as never,
        );
    }
    sessionsRemainingClient = null;
    sessionsRemainingHandler = null;
    securityListenerClient = null;
    securityHandler = null;
}

/**
 * The internal SDK surface the sync loop uses to configure room encryption.
 * `onCryptoEvent` is declared on `CryptoBackend`, not the public `CryptoApi`,
 * and `roomEncryptors` is rust-crypto's in-memory map of configured rooms —
 * read here only to skip redundant work, never mutated.
 */
interface CryptoSyncHooks {
    onCryptoEvent?: (room: Room, event: MatrixEvent) => Promise<void>;
    roomEncryptors?: Record<string, unknown>;
    /** rust-crypto's send path; throws when the room has no encryptor. */
    encryptEvent?: (event: MatrixEvent, room: Room) => Promise<void>;
}

/** Marks a backend's encryptEvent as already wrapped by installEncryptGuard. */
const ENCRYPT_GUARD_MARK = Symbol.for("zam.encryptGuard");

/** Stored room settings, as read from the crypto store (matrix-sdk-crypto-wasm). */
interface StoredRoomSettings {
    algorithm?: unknown;
    encryptStateEvents?: boolean;
    sessionRotationPeriodMs?: number;
    sessionRotationPeriodMessages?: number;
}

/** Per-backend, per-room in-flight configuration, so concurrent sends share one run. */
const roomConfigInFlight = new WeakMap<object, Map<string, Promise<void>>>();

/**
 * Teach the crypto layer about a room whose `m.room.encryption` state event
 * reached the Room model WITHOUT passing through the sync loop.
 *
 * The SDK builds a room's `RoomEncryptor` in exactly one place: `onCryptoEvent`,
 * called from the sync loop for encryption events in a /sync response. Our
 * federated-stub heal (`seedRoomStateIfMissing`) injects state straight into the
 * Room model for rooms the homeserver omits from sync, so a healed encrypted
 * room ends up known-encrypted to the UI while crypto was never configured —
 * and every send fails with "Cannot encrypt event in unconfigured room" even
 * though incoming messages still decrypt (Megolm keys arrive over to-device,
 * which doesn't need an encryptor). Replaying the event through the same hook is
 * precisely what the sync loop would have done.
 *
 * The gate is the in-memory `roomEncryptors` map, NOT
 * `isEncryptionEnabledInRoom()`: the room's algorithm is persisted in the crypto
 * store, so that call answers "yes, encrypted" while the encryptor map — rebuilt
 * from sync each session — is still empty. Never throws: a room we can't
 * configure fails at send time exactly as it does today.
 */
export async function ensureRoomCryptoConfigured(room: Room): Promise<void> {
    if (!cryptoAvailable) return;
    const crypto = getClient()?.getCrypto() as
        (CryptoSyncHooks | undefined) | undefined;
    if (!crypto) return;
    await configureRoomOn(crypto, room);
}

/**
 * Make sure `backend` has an encryptor for `room`, trying sources in order and
 * stopping as soon as `roomEncryptors` has one:
 *   (a) the local m.room.encryption state event. onCryptoEvent silently keeps no
 *       encryptor for a non-megolm (e.g. redacted) event, so re-check after it.
 *   (b) the room settings persisted in the crypto store, read locally. The SDK
 *       encrypts a room if it has a state event OR these settings exist, so this
 *       covers rooms whose state event is absent from the Room model.
 *   (c) the server's m.room.encryption state, fetched last.
 * Never throws; a room that stays unconfigured fails at send time as before.
 * Concurrent calls for the same room on the same backend share one run.
 */
function configureRoomOn(backend: CryptoSyncHooks, room: Room): Promise<void> {
    if (!backend.onCryptoEvent) return Promise.resolve();
    if (backend.roomEncryptors?.[room.roomId]) return Promise.resolve();
    let perRoom = roomConfigInFlight.get(backend);
    if (!perRoom) {
        perRoom = new Map();
        roomConfigInFlight.set(backend, perRoom);
    }
    const map = perRoom;
    const existing = map.get(room.roomId);
    if (existing) return existing;
    const run: Promise<void> = runRoomConfiguration(backend, room).finally(
        () => {
            if (map.get(room.roomId) === run) map.delete(room.roomId);
        },
    );
    map.set(room.roomId, run);
    return run;
}

async function runRoomConfiguration(
    backend: CryptoSyncHooks,
    room: Room,
): Promise<void> {
    const roomId = room.roomId;
    const configured = (): boolean => !!backend.roomEncryptors?.[roomId];
    const replay = async (event: MatrixEvent | null): Promise<void> => {
        if (!event || configured()) return;
        try {
            await backend.onCryptoEvent!(room, event);
        } catch (err) {
            console.warn(
                `[matrix] could not configure crypto for ${roomId}`,
                err,
            );
        }
    };
    try {
        // (a) the local state event.
        await replay(localEncryptionEvent(room));
        // (b) the crypto store's own settings for this room.
        if (!configured())
            await replay(await storedEncryptionEvent(backend, room));
        // (c) the server, for a room with neither of the above locally.
        if (!configured()) await replay(await fetchEncryptionEvent(room));
    } catch (err) {
        console.warn(`[matrix] could not configure crypto for ${roomId}`, err);
    }
}

function localEncryptionEvent(room: Room): MatrixEvent | null {
    const event = room
        .getLiveTimeline()
        .getState(EventTimeline.FORWARDS)
        ?.getStateEvents(ROOM_ENCRYPTION_EVENT_TYPE, "");
    return (event as MatrixEvent | undefined) ?? null;
}

/**
 * Build a synthetic m.room.encryption event from the crypto store's settings.
 * Reads the backend's private olmMachine the same way the SDK does; no network.
 * Returns null when the room has no stored algorithm.
 */
async function storedEncryptionEvent(
    backend: CryptoSyncHooks,
    room: Room,
): Promise<MatrixEvent | null> {
    const machine = (
        backend as unknown as {
            olmMachine?: {
                getRoomSettings?: (
                    id: unknown,
                ) => Promise<StoredRoomSettings | undefined>;
            };
        }
    ).olmMachine;
    if (!machine?.getRoomSettings) return null;
    try {
        const { RoomId } = await import("@matrix-org/matrix-sdk-crypto-wasm");
        const settings = await machine.getRoomSettings(new RoomId(room.roomId));
        if (!settings?.algorithm) return null;
        const content: Record<string, unknown> = {
            algorithm: "m.megolm.v1.aes-sha2",
        };
        if (settings.sessionRotationPeriodMs !== undefined)
            content.rotation_period_ms = settings.sessionRotationPeriodMs;
        if (settings.sessionRotationPeriodMessages !== undefined)
            content.rotation_period_msgs =
                settings.sessionRotationPeriodMessages;
        if (settings.encryptStateEvents)
            content["io.element.msc4362.encrypt_state_events"] = true;
        return buildSyntheticEncryptionEvent(room.roomId, content, "stored");
    } catch {
        return null;
    }
}

/**
 * Fetch the room's m.room.encryption state from the server. Any failure (404
 * for an unencrypted room, network, permissions) gives up quietly.
 */
async function fetchEncryptionEvent(room: Room): Promise<MatrixEvent | null> {
    const client = (room as { client?: MatrixClient }).client;
    if (!client) return null;
    try {
        const content = await client.getStateEvent(
            room.roomId,
            ROOM_ENCRYPTION_EVENT_TYPE,
            "",
        );
        if (!content || typeof content !== "object") return null;
        return buildSyntheticEncryptionEvent(
            room.roomId,
            content as Record<string, unknown>,
            "server",
        );
    } catch {
        return null;
    }
}

function buildSyntheticEncryptionEvent(
    roomId: string,
    content: Record<string, unknown>,
    source: string,
): MatrixEvent {
    // A placeholder id: this event never leaves the client, it only feeds
    // onCryptoEvent, which needs an event object and nothing else from it.
    return new MatrixEvent({
        type: ROOM_ENCRYPTION_EVENT_TYPE,
        state_key: "",
        content,
        room_id: roomId,
        event_id: `$local-encryption-${source}-${roomId}`,
        sender: "",
        origin_server_ts: Date.now(),
    });
}

/**
 * Wrap the backend's encryptEvent so a send into a room whose encryptor was
 * never built (the in-memory map is filled only by the sync loop, so it is
 * empty after a resume or restart from cache) configures the room first.
 * With `ownUserId`, the recipients of each new room key are recorded for
 * keyBackfill. Idempotent: a backend already wrapped is left alone.
 */
export function installEncryptGuard(
    backend: CryptoSyncHooks | null,
    ownUserId?: string,
): void {
    if (!backend?.encryptEvent) return;
    const original = backend.encryptEvent;
    if ((original as unknown as Record<symbol, unknown>)[ENCRYPT_GUARD_MARK])
        return;
    const guarded = async (event: MatrixEvent, room: Room): Promise<void> => {
        await configureRoomOn(backend, room);
        // Read before the key is shared: that takes network requests, and
        // someone who joins meanwhile is not a recipient.
        const recipients = ownUserId ? keyRecipients(room) : null;
        await original.call(backend, event, room);
        if (ownUserId && recipients)
            void recordKeyRecipients(ownUserId, event, room.roomId, recipients);
    };
    Object.defineProperty(guarded, ENCRYPT_GUARD_MARK, { value: true });
    backend.encryptEvent = guarded;
}

/**
 * Drop this session's outgoing room key for `roomId`, so the next message
 * starts a new one and shares it with every session in the room again. The
 * SDK only shares a room key once per session and keeps using it for up to a
 * week or 100 messages; if that one share never arrived, the recipient can't
 * read anything this session sends until it rotates. Throws when crypto isn't
 * running or the room isn't encrypted.
 */
export async function discardRoomSession(roomId: string): Promise<void> {
    const client = getClient();
    const crypto = client?.getCrypto();
    if (!cryptoAvailable || !crypto) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }
    const room = client!.getRoom(roomId);
    if (!room || !isRoomEncrypted(room)) {
        throw new Error(t("crypto.roomIsNotEncrypted"));
    }
    // forceDiscardSession is a no-op for a room whose encryptor hasn't been
    // built yet this run.
    await ensureRoomCryptoConfigured(room);
    await crypto.forceDiscardSession(roomId);
}

/**
 * Synchronous read of whether a room has encryption switched on, from its
 * `m.room.encryption` state event. Depends on `roomsState.roomsTick` at the
 * call site to re-run (the Room object mutates in place).
 */
export function isRoomEncrypted(room: Room | null | undefined): boolean {
    if (!room) return false;
    try {
        return room.hasEncryptionStateEvent();
    } catch {
        return false;
    }
}

/**
 * Whether a send into this room must encrypt its attachments. Mirrors the
 * SDK's own send-time decision: the room state event OR the crypto store's
 * persisted algorithm. The state event alone fails open for a federated room
 * whose state the server omitted from sync, where the SDK still Megolm-encrypts
 * the event and a plaintext `url` inside it would leak the file (PRIV-E1).
 */
export async function isRoomEncryptedForSend(roomId: string): Promise<boolean> {
    const client = getClient();
    if (isRoomEncrypted(client?.getRoom(roomId))) return true;
    try {
        return (
            (await client?.getCrypto()?.isEncryptionEnabledInRoom(roomId)) ===
            true
        );
    } catch {
        // Fail closed: an encrypted attachment in a plaintext room still
        // decrypts for everyone (the key rides in the event), but a plaintext
        // `url` in an encrypted room leaks the file (PRIV-E1).
        return true;
    }
}

/** How long a single deleteDatabase gets before we call it blocked. Boot
 *  never waits on the sweep, but an unbounded wait would keep the request
 *  and its closure alive for the life of the page. */
const DELETE_DB_TIMEOUT_MS = 5000;

export type DeleteDbOutcome = "deleted" | "failed" | "blocked";

/**
 * `indexedDB.deleteDatabase`, bounded and honest about which of the three
 * things happened. The SDK's own version (`client.js:736`) leaves `onblocked`
 * as a log-only handler, so its promise never settles — that is the bug this
 * whole module exists for, and it must not be reproduced here.
 *
 * "blocked" means another connection still holds the database: nothing was
 * deleted and the caller must keep its record. Exported for unit tests.
 */
export function deleteDatabaseWithOutcome(
    factory: IDBFactory,
    name: string,
    timeoutMs: number,
): Promise<DeleteDbOutcome> {
    return new Promise<DeleteDbOutcome>((resolve) => {
        let settled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const finish = (outcome: DeleteDbOutcome) => {
            if (settled) return;
            settled = true;
            if (timer !== undefined) clearTimeout(timer);
            resolve(outcome);
        };
        try {
            const req = factory.deleteDatabase(name);
            req.onsuccess = () => finish("deleted");
            // Private-mode Firefox rejects every delete, even of a database
            // that does not exist; there is nothing to do but report it.
            req.onerror = () => finish("failed");
            req.onblocked = () => finish("blocked");
            timer = setTimeout(() => finish("blocked"), timeoutMs);
        } catch {
            finish("failed");
        }
    });
}

function getIndexedDB(): IDBFactory | null {
    try {
        return globalThis.indexedDB ?? null;
    } catch {
        return null;
    }
}

/** Deletes both databases for a prefix; true only if BOTH are really gone. */
async function deleteCryptoDbs(
    factory: IDBFactory,
    prefix: string,
): Promise<boolean> {
    // Drop the vault mirror first: a deliberate wipe must never be restored.
    await dropMirror(cryptoDbNames(prefix));
    const outcomes = await Promise.all(
        cryptoDbNames(prefix).map((name) =>
            deleteDatabaseWithOutcome(factory, name, DELETE_DB_TIMEOUT_MS),
        ),
    );
    return outcomes.every((o) => o === "deleted");
}

/**
 * Best-effort wipe of a NON-active account's rust-crypto IndexedDB when it is
 * removed from this device (the account has no live client, so `clearStores`
 * isn't available). Deletes the same two databases the SDK's `clearStores`
 * targets, keyed by the per-account prefix — so it can only ever touch that
 * account's stores, never the active session's. Failures are ignored (private
 * browsing rejects deleteDatabase; a missing DB is a no-op) but recorded, so
 * the next boot can finish a wipe another tab blocked.
 *
 * The active account's own sign-out already wipes its crypto store via
 * `client.clearStores({ cryptoDatabasePrefix })` in `logout()`.
 */
export async function deleteCryptoStore(
    userId: string,
    deviceId: string,
): Promise<void> {
    forgetOwnDeviceKey(userId, deviceId);
    const factory = getIndexedDB();
    if (!factory) return;
    const cryptoDbPrefix = getCryptoDbName(userId, deviceId);
    const deleted = await deleteCryptoDbs(factory, cryptoDbPrefix);
    if (!deleted) {
        // Blocked by another tab, or refused: leave a marker so the next boot
        // finishes it. Resolving here regardless keeps this function's
        // never-rejects contract for its two callers.
        rememberPendingWipe({ userId, deviceId, cryptoDbPrefix });
    }
}

/**
 * Whether a record's delete target is the one its own identity implies.
 *
 * The live-session guard (`wipesToRetry`) matches on user + device, but the
 * irreversible call takes `cryptoDbPrefix` — a string read verbatim off
 * localStorage, which the parser only checks is non-empty. A record whose
 * prefix does not derive from its own ids therefore aims the delete at a
 * database the guard never inspected, which could be the ACTIVE account's
 * crypto store. Corruption, a hand-edited entry, an extension, or a future
 * change to `getCryptoDbName` all produce exactly that.
 *
 * Mismatched records are SKIPPED AND KEPT, the same rule as a live session: we
 * never delete on a guess, and we never claim a wipe finished that didn't.
 */
function prefixMatchesIdentity(wipe: PendingWipe): boolean {
    return wipe.cryptoDbPrefix === getCryptoDbName(wipe.userId, wipe.deviceId);
}

let sweepInFlight = false;

/**
 * Finish any crypto-store wipe a previous sign-out could not complete.
 *
 * `clearStores()` never resolves when another tab holds the rust-crypto
 * IndexedDB open (matrix-js-sdk's `req.onblocked` only logs), and the logout
 * reload wins that race — so the plaintext key material of a signed-out
 * account can survive on disk. This re-issues those deletes at boot.
 *
 * Never touches a session still known to this device, never blocks boot, and
 * never rejects. Records whose deletes are STILL blocked are kept for the next
 * boot rather than reported as done. Call it fire-and-forget.
 *
 * Nothing awaits it, but it is not instant: records are swept serially, so the
 * worst case is `MAX_PENDING_WIPES` (16) × 2 databases × `DELETE_DB_TIMEOUT_MS`
 * ≈ 160s holding `sweepInFlight`, during which a second call is a no-op. Only a
 * store that never fires an event at all gets anywhere near that.
 *
 * An EMPTY `liveSessions` means "no session on this device is live", i.e. every
 * recorded wipe is eligible — and `loadRegistry()` fails open to `[]` on a
 * corrupt `matrix_accounts`, so that is a reachable state, not a hypothetical.
 * What bounds the damage there is `prefixMatchesIdentity`: a record can only
 * ever delete the two databases its own user id and device id name.
 */
export async function retryPendingCryptoWipes(
    liveSessions: Array<{ userId: string; deviceId?: string | null }>,
): Promise<void> {
    if (sweepInFlight) return;
    sweepInFlight = true;
    try {
        const stored = readPendingWipes();
        if (stored.length === 0) return;
        const factory = getIndexedDB();
        if (!factory) return;
        const targets = wipesToRetry(stored, liveSessions).filter(
            prefixMatchesIdentity,
        );
        if (targets.length === 0) return;
        const finished: typeof targets = [];
        for (const wipe of targets) {
            if (await deleteCryptoDbs(factory, wipe.cryptoDbPrefix)) {
                finished.push(wipe);
            }
        }
        if (finished.length === 0) return;
        // Re-read: another tab may have written since, and a wipe we just
        // finished must not resurrect its list.
        const remaining = readPendingWipes().filter(
            (w) =>
                !finished.some(
                    (f) => f.userId === w.userId && f.deviceId === w.deviceId,
                ),
        );
        writePendingWipes(remaining);
    } catch (e) {
        // Boot must never fail on a best-effort cleanup — but this is the one
        // place in the sweep that does something irreversible, so a silent
        // no-op would leave live-verify no signal at all that it gave up.
        console.warn("[matrix] pending crypto wipe sweep failed", e);
    } finally {
        sweepInFlight = false;
    }
}

/**
 * This device's public identity keys, for the read-only Settings status line.
 * Null when crypto isn't available yet.
 */
export async function getOwnDeviceKeyInfo(): Promise<{
    ed25519: string;
    curve25519: string;
} | null> {
    const crypto = getClient()?.getCrypto();
    if (!crypto) return null;
    try {
        return await crypto.getOwnDeviceKeys();
    } catch {
        return null;
    }
}

// ─── Layer 1: device & user verification (SAS emoji / QR) ────────────────────
//
// The raw `VerificationRequest`/`Verifier` SDK objects never leave this module.
// Components and stores drive a plain `VerificationController` instead — a small
// state machine that owns the request/verifier plumbing and hands out a
// `VerificationView` snapshot plus a `subscribe()` for re-renders.

/** Plain snapshot of a verification's state, for the store/UI. */
export interface VerificationView {
    /** Stable id for keying UI (transaction id once assigned, else synthetic). */
    id: string;
    /** The other party's user id. */
    otherUserId: string;
    /** For to-device (own-device) verifications, the other device id; else null. */
    otherDeviceId: string | null;
    /** True when the other party is one of our own devices. */
    isSelfVerification: boolean;
    /** True if we started this request (vs received it from the other side). */
    initiatedByMe: boolean;
    /** Raw `VerificationPhase` number (map via utils/verification). */
    phase: number;
    /** The 7 SAS emoji `[symbol, name]` tuples, or null before they're ready. */
    sasEmoji: EmojiMapping[] | null;
    /** Which method affordances to offer right now (all false once settled). */
    methodOptions: QrMethodOptions;
    /**
     * A `.start` we sent is in flight: sent, but no verifier hooked yet. Goes
     * false again the moment one is (success) or the send fails (retryable).
     * `methodOptions` can't cover this window because the phase is still
     * `Ready`, so disable the chooser while true — a second tap during it is
     * swallowed by the start latch.
     */
    startPending: boolean;
    /** Our QR payload once generated, for display. Null until `showQrCode()` succeeds. */
    qrBytes: Uint8ClampedArray | null;
    /** The other side scanned our code and we must confirm it really was them. */
    awaitingReciprocateConfirm: boolean;
    /**
     * Last failure from ANY method action — showing/scanning a QR *or* starting
     * the emoji check. Render it outside the QR pane so a `startVerification()`
     * failure can't go invisible. Null when fine.
     */
    qrError: string | null;
}

/** A driven verification flow. All SDK types stay hidden behind it. */
export interface VerificationController {
    readonly id: string;
    /** Current snapshot. Call after each `subscribe` notification. */
    view(): VerificationView;
    /** Register a change listener; returns an unsubscribe. */
    subscribe(cb: () => void): () => void;
    /** Accept an incoming request (sends `.ready`). */
    accept(): Promise<void>;
    /** Confirm the SAS matches. */
    confirm(): Promise<void>;
    /** Report the SAS does NOT match (security event). */
    mismatch(): void;
    /** Cancel / decline at any point. Always safe. */
    cancel(): void;
    /** Generate our QR payload and expose it via `view().qrBytes`. */
    showQrCode(): Promise<void>;
    /** Hand a payload our camera decoded to the SDK; starts the reciprocate flow. */
    submitScannedQr(bytes: Uint8ClampedArray): Promise<void>;
    /** Explicitly choose the emoji (SAS) method. */
    startSas(): Promise<void>;
    /** Confirm the other side really scanned our code. */
    confirmReciprocate(): void;
    /** Deny the reciprocate prompt (they did not scan our code). */
    denyReciprocate(): void;
    /** Tear down SDK listeners and clear subscriptions. Call when finished. */
    dispose(): void;
}

let verificationCounter = 0;

/** True when this host exposes a camera API at all, so scanning is possible. */
function hasCameraApi(): boolean {
    return (
        typeof navigator !== "undefined" &&
        typeof navigator.mediaDevices?.getUserMedia === "function"
    );
}

/**
 * User-facing text for a failed verification action. The SDK's throws on these
 * paths are developer strings ("generateQRCode(): other device is unknown",
 * "Still no verifier after scanQrCode() call"), so the plain-language message
 * is what we show and the raw error goes to the console for debugging.
 */
function verificationFailureText(error: unknown, fallback: string): string {
    console.warn(`[matrix] verification action failed: ${fallback}`, error);
    return fallback;
}

/**
 * Wrap a live `VerificationRequest` in a `VerificationController`. Once the
 * request is `Ready` the controller offers whichever methods both sides can
 * actually do (`view().methodOptions`, decided by the pure `qrMethodOptions`):
 * show our QR, scan theirs, or compare emoji. When neither side can do QR there
 * is nothing to choose, so it starts the SAS verifier unprompted — the exact
 * pre-QR behaviour, no extra taps. Whichever method wins, the verifier is
 * hooked, `verify()` runs, and the user decides match / no-match / cancel.
 */
function createVerificationController(
    request: VerificationRequest,
): VerificationController {
    const id = request.transactionId ?? `verification-${++verificationCounter}`;
    let sasCallbacks: ShowSasCallbacks | null = null;
    let reciprocateCallbacks: ShowQrCodeCallbacks | null = null;
    let qrBytes: Uint8ClampedArray | null = null;
    let qrError: string | null = null;
    let startRequested = false;
    let verifierHooked = false;
    let hookedVerifier: Verifier | null = null;
    let onShowSas: ((callbacks: ShowSasCallbacks) => void) | null = null;
    let onShowReciprocateQr: ((callbacks: ShowQrCodeCallbacks) => void) | null =
        null;
    let onVerifierCancel: (() => void) | null = null;
    // The user has answered the "they scanned my code" prompt. Needed because
    // the SDK NEVER clears its own `callbacks` once the QR has been scanned
    // (rust-crypto/verification.js assigns it and nothing ever nulls it), so
    // the live re-read below would otherwise resurrect a dismissed prompt on
    // the very next change event — confirming or cancelling itself fires one.
    let reciprocateSettled = false;
    const subscribers = new Set<() => void>();
    const emit = (): void => {
        for (const cb of subscribers) cb();
    };

    // An in-room flow lives in the DM's timeline, so keep that room at full
    // sliding-sync depth until it settles: as an unviewed room it would only get
    // the newest event per update, and a lost step stalls the check on
    // "Verifying…" until it times out. To-device flows have no room.
    let releaseRoom: (() => void) | null = request.roomId
        ? holdSlidingSyncRoom(request.roomId)
        : null;
    const releaseRoomHold = (): void => {
        releaseRoom?.();
        releaseRoom = null;
    };
    const settled = (): boolean =>
        request.phase === VerificationPhaseValue.Done ||
        request.phase === VerificationPhaseValue.Cancelled;

    // `otherPartySupportsMethod` reads state that only exists once the other
    // side's `.ready` has landed; treat any throw as "not supported" so a probe
    // in an early phase can never break the flow.
    const otherSupports = (method: string): boolean => {
        try {
            return request.otherPartySupportsMethod(method);
        } catch {
            return false;
        }
    };

    const currentOptions = (): QrMethodOptions => {
        if (verifierHooked || request.verifier) return NO_METHOD_OPTIONS;
        return qrMethodOptions({
            phase: request.phase,
            otherCanScan: otherSupports(VerificationMethodValue.ScanQrCode),
            otherCanShow: otherSupports(VerificationMethodValue.ShowQrCode),
            hasVerifier: false,
            cameraAvailable: hasCameraApi(),
        });
    };

    // Pick up whatever the verifier already has pending. Both callback objects
    // live on the verifier and are populated by its OWN rust change callback,
    // which fires independently of the request's — so neither the `ShowSas` /
    // `ShowReciprocateQr` events nor a single read at hook time can be trusted
    // to have happened yet. These accessors are live state reads (they just
    // return the verifier's current `callbacks`), so re-reading on every change
    // makes us independent of which callback the SDK delivers first.
    // `sasCallbacks` needs no settled latch: we never null it, so there is
    // nothing for a re-read to resurrect.
    const syncVerifierCallbacks = (): void => {
        if (!hookedVerifier) return;
        sasCallbacks ??= hookedVerifier.getShowSasCallbacks();
        if (!reciprocateSettled) {
            reciprocateCallbacks ??=
                hookedVerifier.getReciprocateQrCodeCallbacks();
        }
    };

    const hookVerifier = (verifier: Verifier): void => {
        // Idempotent, and deliberately keeps the FIRST verifier — `advance()`,
        // `startSas()` and `submitScannedQr()` can all reach here. Dropping a
        // later, DIFFERENT verifier object is only safe because
        // `request.verifier` is phase-gated: the SDK returns undefined until
        // phase `Started` precisely so the app can't grab a QR verifier that a
        // switch to SAS would replace (a QR→SAS transition constructs a brand
        // new RustSASVerifier — only the SAS-vs-SAS start tie-break preserves
        // identity, via replaceInner). If `advance()` is ever changed to hook
        // earlier than `Started`, this guard silently drops the real verifier
        // and `verify()` is never called on it.
        if (verifierHooked) return;
        verifierHooked = true;
        hookedVerifier = verifier;
        // A method is now settled, so any earlier failure (e.g. a premature
        // "show my code") is stale — don't let it linger over the live flow.
        qrError = null;
        onShowSas = (callbacks: ShowSasCallbacks) => {
            sasCallbacks = callbacks;
            emit();
        };
        onShowReciprocateQr = (callbacks: ShowQrCodeCallbacks) => {
            reciprocateCallbacks = callbacks;
            emit();
        };
        onVerifierCancel = () => emit();
        verifier.on(VerifierEvent.ShowSas, onShowSas);
        verifier.on(VerifierEvent.ShowReciprocateQr, onShowReciprocateQr);
        verifier.on(VerifierEvent.Cancel, onVerifierCancel);
        // The prompt can fire before we attach — the SDK builds the verifier
        // straight from an inbound `.start` — so read anything already pending
        // before kicking off verify(). The Change handler covers the late half.
        syncVerifierCallbacks();
        // verify() resolves when both sides confirm and rejects on cancel /
        // mismatch / timeout; either way the terminal state shows via `phase`.
        // Log the rejection: a failed `.accept` send also lands here, and
        // swallowing it leaves both sides on "Verifying…" with no trace of why.
        verifier.verify().catch((e) => {
            console.warn(`[matrix] verification ${id}: verify() ended`, e);
            emit();
        });
    };

    const startSas = async (): Promise<void> => {
        // Re-render even when the latch swallows the call, so a chooser that is
        // still on screen during the round-trip doesn't look simply dead.
        if (startRequested || request.verifier) {
            emit();
            return;
        }
        startRequested = true;
        try {
            hookVerifier(
                await request.startVerification(VerificationMethodValue.Sas),
            );
            qrError = null;
        } catch (e) {
            startRequested = false;
            qrError = verificationFailureText(
                e,
                t("crypto.couldNotStartTheEmojiCheck"),
            );
        }
        emit();
    };

    const advance = (): void => {
        if (request.verifier) {
            hookVerifier(request.verifier);
            return;
        }
        // With no QR option on either side there is nothing to choose, so start
        // the emoji check unprompted — the exact pre-QR behaviour. `advance()`
        // re-runs on every change event and the `.start` send is async, so the
        // `startRequested` latch is what stops a duplicate `.start` going out.
        if (!startRequested && currentOptions().shouldAutoStartSas) {
            void startSas();
        }
    };

    // Phase trail for debugging stalled flows: which phases this side saw, and
    // the spec cancel code (m.timeout, m.user, m.unexpected_message, ...).
    let loggedPhase = -1;
    const onRequestChange = () => {
        if (request.phase !== loggedPhase) {
            loggedPhase = request.phase;
            console.info(
                `[matrix] verification ${id}: phase ${request.phase}`,
                request.phase === VerificationPhaseValue.Cancelled
                    ? {
                          code: request.cancellationCode,
                          by: request.cancellingUserId,
                      }
                    : "",
            );
        }
        if (settled()) releaseRoomHold();
        advance();
        // The verifier's own change callback re-emits Change onto the request,
        // so by the time we get here its callbacks are set even when the
        // request's callback was delivered first. Without this re-read, that
        // ordering leaves `awaitingReciprocateConfirm` false forever and the
        // "they scanned my code" confirm button never appears.
        syncVerifierCallbacks();
        emit();
    };
    request.on(VerificationRequestEvent.Change, onRequestChange);
    // The request may already be past `Requested` when we wrap it.
    advance();

    return {
        id,
        view: () => ({
            id,
            otherUserId: request.otherUserId,
            otherDeviceId: request.otherDeviceId ?? null,
            isSelfVerification: request.isSelfVerification,
            initiatedByMe: request.initiatedByMe,
            phase: request.phase,
            sasEmoji: sasCallbacks?.sas.emoji ?? null,
            methodOptions: currentOptions(),
            // The internal latch stays true for the controller's life (it is
            // the swallow-guard); "pending" to a consumer means only the
            // window before the verifier lands.
            startPending: startRequested && !verifierHooked,
            qrBytes,
            awaitingReciprocateConfirm: reciprocateCallbacks !== null,
            qrError,
        }),
        subscribe: (cb) => {
            subscribers.add(cb);
            return () => subscribers.delete(cb);
        },
        accept: () => request.accept(),
        confirm: async () => {
            await sasCallbacks?.confirm();
        },
        mismatch: () => sasCallbacks?.mismatch(),
        cancel: () => {
            void request.cancel().catch((e) => {
                verificationFailureText(
                    e,
                    t("crypto.couldNotCancelTheVerification"),
                );
            });
        },
        startSas,
        showQrCode: async () => {
            // Past Ready the method is settled and generateQRCode() returns
            // undefined for that reason, not because they can't scan — so bail
            // out rather than show a misleading message. Nothing changed here,
            // hence no emit.
            if (verifierHooked || request.verifier) return;
            // Never regenerate. The first call drives the rust request into
            // `Transitioned`, so a second one returns undefined — which would
            // null a code that is on screen and working, and blame it on the
            // other side being unable to scan. Two taps reach this: Show ->
            // "Choose a different method" -> Show.
            if (qrBytes) {
                emit();
                return;
            }
            // Clear BEFORE the attempt, not just on success: nothing else ever
            // clears it short of a hooked verifier, so a retry would otherwise
            // run under the previous attempt's red error text. Emit, or the
            // cleared value stays invisible until the post-await emit —
            // `view()` captures it by value and only a notification re-renders.
            qrError = null;
            emit();
            try {
                const bytes = await request.generateQRCode();
                qrBytes = bytes ?? null;
                qrError = bytes
                    ? null
                    : t("crypto.noCodeAvailableTheOtherSide");
            } catch (e) {
                qrBytes = null;
                qrError = verificationFailureText(
                    e,
                    t("crypto.couldNotGenerateAQrCode"),
                );
            }
            emit();
        },
        submitScannedQr: async (bytes) => {
            // Same as startSas: emit even when swallowed, so a chooser still on
            // screen re-renders instead of the button appearing dead.
            if (startRequested || request.verifier) {
                emit();
                return;
            }
            startRequested = true;
            // Same as showQrCode: clear before the attempt so a re-scan after a
            // rejected one doesn't run under the old error, and emit so the
            // clear is actually visible. Strictly AFTER the latch — that stays
            // the first statement on this path, with no await ahead of it, so a
            // duplicate `m.key.verification.start` remains impossible. `emit()`
            // is synchronous and re-entry would hit the guard above anyway.
            qrError = null;
            emit();
            try {
                hookVerifier(await request.scanQRCode(bytes));
                qrError = null;
            } catch (e) {
                startRequested = false;
                qrError = verificationFailureText(
                    e,
                    t("crypto.thatCodeDoesnTMatchThis"),
                );
            }
            emit();
        },
        // Both reciprocate handlers latch `reciprocateSettled`, clear our
        // reference, and notify BEFORE calling into the SDK — so a throw from
        // the callback can't leave the prompt stuck on screen with no
        // re-render, and the change event the SDK call itself triggers can't
        // re-populate the prompt from the callbacks it never clears.
        confirmReciprocate: () => {
            const callbacks = reciprocateCallbacks;
            reciprocateSettled = true;
            reciprocateCallbacks = null;
            emit();
            try {
                callbacks?.confirm();
            } catch (e) {
                verificationFailureText(
                    e,
                    t("crypto.couldNotConfirmTheQrMatch"),
                );
            }
        },
        denyReciprocate: () => {
            const callbacks = reciprocateCallbacks;
            reciprocateSettled = true;
            reciprocateCallbacks = null;
            emit();
            if (callbacks) {
                try {
                    callbacks.cancel();
                } catch (e) {
                    verificationFailureText(
                        e,
                        t("crypto.couldNotCancelTheQrMatch"),
                    );
                }
            } else {
                void request.cancel().catch((e) => {
                    verificationFailureText(
                        e,
                        t("crypto.couldNotCancelTheVerification"),
                    );
                });
            }
        },
        dispose: () => {
            request.off(VerificationRequestEvent.Change, onRequestChange);
            releaseRoomHold();
            if (hookedVerifier) {
                if (onShowSas)
                    hookedVerifier.off(VerifierEvent.ShowSas, onShowSas);
                if (onShowReciprocateQr)
                    hookedVerifier.off(
                        VerifierEvent.ShowReciprocateQr,
                        onShowReciprocateQr,
                    );
                if (onVerifierCancel)
                    hookedVerifier.off(VerifierEvent.Cancel, onVerifierCancel);
            }
            subscribers.clear();
        },
    };
}

/**
 * Start verifying one of our OWN other sessions (to-device SAS). The target
 * device shows an incoming request; both sides then compare emoji.
 */
export async function startDeviceVerification(
    deviceId: string,
): Promise<VerificationController> {
    const client = getClient();
    const crypto = client?.getCrypto();
    const userId = client?.getUserId();
    if (!crypto || !userId) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }
    // A device that just signed in may not be in our crypto store yet;
    // requestDeviceVerification throws "Not a known device" for unknown
    // devices. Make sure the fresh device is resolvable first.
    if (!(await ensureOwnDeviceKnown(crypto, userId, deviceId))) {
        throw new Error(
            t(await whyOwnDeviceUnknown(client!, userId, deviceId)),
        );
    }
    const request = await crypto.requestDeviceVerification(userId, deviceId);
    return createVerificationController(request);
}

/** RustCrypto internals used to refresh just our own device list. */
interface RustKeysQueryHooks {
    olmMachine?: {
        readonly userId: unknown;
        queryKeysForUsers(users: unknown[]): unknown;
    };
    outgoingRequestProcessor?: {
        makeOutgoingRequest(request: unknown): Promise<unknown>;
    };
    markAllTrackedUsersAsDirty?: () => Promise<void>;
    onSyncCompleted?: (d: object) => void;
}

/**
 * Make sure our crypto store knows `deviceId`. getUserDeviceInfo's
 * `downloadUncached` never re-downloads our OWN list (we're always tracked),
 * so a device whose `device_lists.changed` hasn't reached us yet stays unknown
 * until the next sync.
 *
 * Queries ONLY our own keys and waits for the answer, the same way the SDK
 * fetches a sender's devices before an in-room verification request. Marking
 * every tracked user dirty instead re-queries everyone we share an encrypted
 * room with, which over federation easily outlasts any sensible wait. That is
 * kept only as a fallback for an SDK without those internals.
 */
async function ensureOwnDeviceKnown(
    crypto: NonNullable<ReturnType<MatrixClient["getCrypto"]>>,
    userId: string,
    deviceId: string,
    fallbackAttempts = 20,
): Promise<boolean> {
    // getUserDeviceInfo waits up to 1s for an in-flight keys query itself.
    const known = async () =>
        (await crypto.getUserDeviceInfo([userId])).get(userId)?.has(deviceId) ??
        false;
    if (await known()) return true;
    const rust = crypto as RustKeysQueryHooks;
    if (rust.olmMachine && rust.outgoingRequestProcessor) {
        const request = rust.olmMachine.queryKeysForUsers([
            rust.olmMachine.userId,
        ]);
        await rust.outgoingRequestProcessor.makeOutgoingRequest(request);
        return known();
    }
    await rust.markAllTrackedUsersAsDirty?.();
    // RustCrypto sends queued key queries when a sync completes; calling its
    // sync hook sends them now instead of after the next long-poll returns.
    rust.onSyncCompleted?.({});
    for (let i = 0; i < fallbackAttempts; i++) {
        if (await known()) return true;
        await new Promise((r) => setTimeout(r, 500));
    }
    return false;
}

/**
 * Our crypto store still doesn't know `deviceId` after a fresh keys query.
 * Ask the server directly which of two very different problems it is: the
 * session never published encryption keys (its encryption never started, or
 * its upload failed), or it did and our crypto rejected them. Falls back to
 * the generic "not known yet" when the server can't be asked.
 */
async function whyOwnDeviceUnknown(
    client: MatrixClient,
    userId: string,
    deviceId: string,
): Promise<MessageKey> {
    try {
        const result = await client.downloadKeysForUsers([userId]);
        const onServer = !!result.device_keys?.[userId]?.[deviceId];
        console.warn(
            `[matrix] own device ${deviceId} unknown to crypto after a keys ` +
                `query; server ${onServer ? "has" : "has no"} keys for it`,
        );
        return onServer
            ? "verification.sessionKeysRejected"
            : "verification.sessionHasNoKeys";
    } catch {
        return "verification.sessionNotKnownYet";
    }
}

/**
 * Ask ALL of our other sessions to verify THIS one (to-device broadcast), the
 * way Element's "Use another device" works. Meant for an unverified session:
 * it can't tell which of its siblings are trusted (it doesn't trust its own
 * master key yet), so it lets any of them answer. The first one to accept
 * takes the flow; the SDK cancels the request on the rest.
 */
export async function requestOwnVerification(): Promise<VerificationController> {
    const client = getClient();
    const crypto = client?.getCrypto();
    const userId = client?.getUserId();
    if (!crypto || !userId) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }
    // Same freshness concern as startDeviceVerification: the broadcast goes to
    // the devices in our store, and the SDK refuses outright when the store
    // has no master key for us. getUserDeviceInfo never re-queries our own
    // (always tracked) user, but userHasCrossSigningKeys does, so it both
    // refreshes the store and tells us whether there's an identity at all.
    // None means the account never set up cross-signing: no other session
    // can vouch for this one, so say how to fix that instead of the SDK's
    // "no existing cross-signing key".
    if (!(await crypto.userHasCrossSigningKeys(userId))) {
        throw new Error(t("verification.accountHasNoIdentity"));
    }
    const request = await crypto.requestOwnUserVerification();
    return createVerificationController(request);
}

/**
 * Start verifying ANOTHER user. Verification rides in a DM with them (created
 * if one doesn't exist yet), matching Element's in-room verification model.
 */
export async function startUserVerification(
    userId: string,
): Promise<VerificationController> {
    const crypto = getClient()?.getCrypto();
    if (!crypto) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }
    // Only the room id matters here — verification rides in the room itself.
    // A failed m.direct write leaves the room unfiled, not unusable; it stays
    // pending so the next DM open retries it (see retryRoomFollowUp).
    //
    // Create it honouring the account's "encrypt new DMs" setting. The spec does
    // NOT require the verification channel to be encrypted — SAS is secure over
    // cleartext (MSC2241: "key verification does not rely on secrecy"). But this
    // DM becomes the CANONICAL DM with the contact (createDirectMessage dedupes
    // on account+contact), so leaving it plaintext while the setting is on would
    // hand the user a permanent unencryptable chat room the next "Message" click
    // silently reuses. Crypto readiness is already proven above (we threw if
    // getCrypto() was falsy), so the setting is the only remaining question.
    const { roomId } = await createDirectMessage(
        userId,
        shouldEncryptNewDm({
            cryptoReady: isCryptoAvailable(),
            setting: settingsState.encryptNewDms,
        }),
    );
    const request = await crypto.requestVerificationDM(userId, roomId);
    return createVerificationController(request);
}

/**
 * Subscribe to incoming verification requests (from another of our devices or
 * from another user). Each is wrapped in a controller and handed to `cb`; the
 * caller decides whether to surface it (we never auto-accept). Returns an
 * unsubscribe. No-op (returns a no-op unsub) when there's no client yet.
 */
export function onIncomingVerificationRequest(
    cb: (controller: VerificationController) => void,
): () => void {
    const client = getClient();
    if (!client) return () => {};
    const handler = (request: VerificationRequest): void => {
        cb(createVerificationController(request));
    };
    client.on(CryptoEvent.VerificationRequestReceived, handler);
    return () => client.off(CryptoEvent.VerificationRequestReceived, handler);
}

/**
 * Any to-device verification requests already in progress for us when the app
 * boots (arrived before the listener attached). Empty when crypto isn't ready.
 */
export function getPendingVerificationControllers(): VerificationController[] {
    const client = getClient();
    const crypto = client?.getCrypto();
    const userId = client?.getUserId();
    if (!crypto || !userId) return [];
    try {
        return crypto
            .getVerificationRequestsToDeviceInProgress(userId)
            .map(createVerificationController);
    } catch {
        return [];
    }
}

/**
 * Trust badge inputs for a single device (reduced from the SDK's
 * `DeviceVerificationStatus`). Null when unknown or crypto isn't ready.
 */
export async function getDeviceTrust(
    userId: string,
    deviceId: string,
): Promise<{ isVerified: boolean; signedByOwner: boolean } | null> {
    const crypto = getClient()?.getCrypto();
    if (!crypto) return null;
    try {
        const status = await crypto.getDeviceVerificationStatus(
            userId,
            deviceId,
        );
        if (!status) return null;
        return {
            isVerified: status.isVerified(),
            signedByOwner: status.signedByOwner,
        };
    } catch {
        return null;
    }
}

/** One of another user's sessions, as THIS session's crypto store knows it. */
export interface KnownDevice {
    deviceId: string;
    displayName: string | null;
    isVerified: boolean;
    /** Null when its trust couldn't be read (the keys query failed). */
    signedByOwner: boolean | null;
    /**
     * The server has different identity keys for this session than our store
     * does. The crypto engine never takes on new keys for a session it already
     * knows, so it keeps encrypting to the old ones and that session can't read
     * anything we send. Happens when the session lost its encryption data but
     * stayed signed in; it has to sign out and back in.
     */
    keysChanged: boolean;
}

/**
 * The identity keys the server has for each of `userId`'s sessions, read
 * straight from /keys/query (not through the crypto store, which ignores a
 * change). Empty when the server can't be asked.
 */
async function fetchServerIdentityKeys(
    client: MatrixClient,
    userId: string,
): Promise<Map<string, { curve25519?: string; ed25519?: string }>> {
    const keys = new Map<string, { curve25519?: string; ed25519?: string }>();
    const result = await client.downloadKeysForUsers([userId]);
    for (const [deviceId, device] of Object.entries(
        result.device_keys?.[userId] ?? {},
    )) {
        keys.set(deviceId, {
            curve25519: device.keys?.[`curve25519:${deviceId}`],
            ed25519: device.keys?.[`ed25519:${deviceId}`],
        });
    }
    return keys;
}

async function serverIdentityKeys(
    client: MatrixClient,
    userId: string,
): Promise<Map<string, { curve25519?: string; ed25519?: string }>> {
    try {
        return await fetchServerIdentityKeys(client, userId);
    } catch (err) {
        console.warn(`[matrix] couldn't read ${userId}'s keys`, err);
        return new Map();
    }
}

/** Ask the server for `userId`'s keys now and wait for the store to have them. */
async function queryUserKeysNow(
    crypto: NonNullable<ReturnType<MatrixClient["getCrypto"]>>,
    userId: string,
): Promise<boolean> {
    const rust = crypto as RustKeysQueryHooks;
    if (!rust.olmMachine || !rust.outgoingRequestProcessor) return false;
    const { UserId } = await import("@matrix-org/matrix-sdk-crypto-wasm");
    const request = rust.olmMachine.queryKeysForUsers([new UserId(userId)]);
    await rust.outgoingRequestProcessor.makeOutgoingRequest(request);
    return true;
}

/**
 * Thrown when this session's encryption data is gone but the server still has
 * the device's old keys (see ownDeviceKeysReplaced). The device has been
 * signed out; the user has to sign in again.
 */
export class CryptoStoreLostError extends Error {
    constructor() {
        super(tForPlatform("crypto.encryptionDataLost"));
        this.name = "CryptoStoreLostError";
    }
}

/**
 * Thrown when neither this device nor the server can show that the crypto
 * store is the one this device has always had. Sync would upload its keys, so
 * the session doesn't start.
 */
export class CryptoKeysUncheckedError extends Error {
    constructor() {
        super(tForPlatform("crypto.encryptionKeysUnchecked"));
        this.name = "CryptoKeysUncheckedError";
    }
}

/** Thrown when another tab is running this session (claimSessionOwnership). */
export class SessionInUseError extends Error {
    constructor() {
        super(tForPlatform("rootPage.sessionOpenInAnotherTab"));
        this.name = "SessionInUseError";
    }
}

const OWN_KEYS_CHECK_ATTEMPTS = 3;
const OWN_KEYS_CHECK_RETRY_MS = 1000;

function ownDeviceKeyName(deviceId: string): string {
    return `crypto:ownDeviceKey:${deviceId}`;
}

/** Drop the record ownDeviceKeysReplaced keeps, with the device's store. */
export function forgetOwnDeviceKey(userId: string, deviceId: string): void {
    removeScoped(ownDeviceKeyName(deviceId), userId);
}

/**
 * Whether the crypto engine just opened isn't the one that made this device.
 * That means its store is gone (cleared site data, storage eviction, a
 * reinstall that kept the login) and a fresh one was created under the same
 * device id. Carrying on would upload new keys for a device everyone already
 * knows, and their crypto keeps the old ones for good: nothing they send this
 * device could be read, and no reset on their side fixes it. Call after
 * initCrypto and before sync, which is what uploads our keys.
 *
 * The device's public key is recorded once it checks out, so a later boot can
 * tell without the network, and being offline only matters before that first
 * check. False when the server has no keys for us yet (a new sign-in). Throws
 * CryptoKeysUncheckedError if there is no record and the server can't be asked.
 */
export async function ownDeviceKeysReplaced(
    client: MatrixClient,
): Promise<boolean> {
    const crypto = client.getCrypto();
    const userId = client.getUserId();
    const deviceId = client.getDeviceId();
    if (!cryptoAvailable || !crypto || !userId || !deviceId) return false;
    const ours = await crypto.getOwnDeviceKeys();
    const recorded = readScoped(ownDeviceKeyName(deviceId), userId);
    if (recorded && recorded !== ours.ed25519) return true;
    let onServer: Awaited<ReturnType<typeof fetchServerIdentityKeys>>;
    for (let attempt = 1; ; attempt++) {
        try {
            onServer = await fetchServerIdentityKeys(client, userId);
            break;
        } catch (err) {
            console.warn(`[matrix] couldn't read ${userId}'s keys`, err);
            if (recorded) return false;
            if (attempt >= OWN_KEYS_CHECK_ATTEMPTS)
                throw new CryptoKeysUncheckedError();
            await new Promise((r) =>
                setTimeout(r, OWN_KEYS_CHECK_RETRY_MS * attempt),
            );
        }
    }
    const server = onServer.get(deviceId);
    const replaced =
        (!!server?.curve25519 && server.curve25519 !== ours.curve25519) ||
        (!!server?.ed25519 && server.ed25519 !== ours.ed25519);
    if (!replaced)
        writeScoped(ownDeviceKeyName(deviceId), userId, ours.ed25519);
    return replaced;
}

/**
 * Local only, no network: whether this boot can run the own-device check in
 * the background (see ownKeysCheckMode). Blocking when crypto is down, since
 * the check is then a no-op anyway.
 */
export async function ownDeviceKeysCheckMode(
    client: MatrixClient,
): Promise<OwnKeysCheckMode> {
    const crypto = client.getCrypto();
    const userId = client.getUserId();
    const deviceId = client.getDeviceId();
    if (!cryptoAvailable || !crypto || !userId || !deviceId) return "blocking";
    const ours = await crypto.getOwnDeviceKeys();
    return ownKeysCheckMode(
        readScoped(ownDeviceKeyName(deviceId), userId),
        ours.ed25519,
    );
}

/**
 * Background form of ownDeviceKeysReplaced, for a routine boot only (call when
 * ownDeviceKeysCheckMode said "background").
 *
 * It holds every outgoing crypto request (the SDK's outgoing loop, and direct
 * calls such as cross-signing uploads) until the verdict is "safe". Those
 * requests are the only way this device publishes keys or sends to-device
 * messages, so a replaced device never uploads or sends anything. Incoming sync
 * is not held. A "replaced" verdict keeps the hold in place forever: the
 * caller signs the device out. "unknown" (an unexpected failure) holds too,
 * which fails closed. Never rejects.
 */
export function deferOwnDeviceKeysCheck(
    client: MatrixClient,
): Promise<OwnKeysVerdict> {
    const verdict: Promise<OwnKeysVerdict> = ownDeviceKeysReplaced(client).then(
        (replaced) => (replaced ? "replaced" : "safe"),
        (err) => {
            console.error(
                "[matrix] own-device keys check failed; holding outgoing crypto requests",
                err,
            );
            return "unknown";
        },
    );
    const processor = (client.getCrypto() as RustKeysQueryHooks | undefined)
        ?.outgoingRequestProcessor;
    if (processor) {
        const send = processor.makeOutgoingRequest.bind(processor);
        processor.makeOutgoingRequest = async (request: unknown) => {
            if ((await verdict) !== "safe") {
                // Never settles: nothing is sent, and nothing is marked sent,
                // so the SDK keeps the request for later.
                return new Promise<never>(() => {});
            }
            return send(request);
        };
    }
    return verdict;
}

/**
 * Display names of the devices already in this session's crypto store, for
 * the given users, keyed userId -> deviceId -> displayName. Never downloads
 * anything (`false`), so it is cheap to call from UI and only reports devices
 * we already track. Empty when crypto isn't ready or the lookup fails.
 */
export async function getCachedDeviceDisplayNames(
    userIds: string[],
): Promise<Map<string, Map<string, string | null>>> {
    const out = new Map<string, Map<string, string | null>>();
    const crypto = getClient()?.getCrypto();
    if (!crypto || userIds.length === 0) return out;
    try {
        const info = await crypto.getUserDeviceInfo(userIds, false);
        for (const [userId, devices] of info) {
            const names = new Map<string, string | null>();
            for (const [deviceId, device] of devices) {
                names.set(deviceId, device.displayName ?? null);
            }
            out.set(userId, names);
        }
    } catch {
        return new Map();
    }
    return out;
}

/**
 * Every session of `userId` that this session's crypto knows, with its trust.
 * For someone we share an encrypted room with, these are exactly the sessions
 * our messages are encrypted for: one missing here gets no keys from us. With
 * `refresh`, their keys are queried from the server first and the answer
 * awaited, rather than waiting for a sync to report the change (which also
 * brings our room-key sharing up to date). Null when crypto isn't ready.
 */
export async function getKnownDevices(
    userId: string,
    {
        refresh = false,
        repaired = false,
    }: { refresh?: boolean; repaired?: boolean } = {},
): Promise<KnownDevice[] | null> {
    const client = getClient();
    const crypto = client?.getCrypto();
    if (!client || !crypto) return null;
    let queried = refresh && (await queryUserKeysNow(crypto, userId));
    // Downloads the list when we don't track this user, but without storing
    // it, so their trust can't be read from the store yet.
    const devices = (await crypto.getUserDeviceInfo([userId], true)).get(
        userId,
    );
    // A dehydrated device (MSC3814) is the account's offline stand-in, not a
    // session anyone uses: never list it.
    const list = [...(devices?.values() ?? [])].filter((d) => !d.dehydrated);
    const readTrust = () =>
        Promise.all(list.map((d) => getDeviceTrust(userId, d.deviceId)));
    let trust = await readTrust();
    // A keys query stores what it gets, tracked or not.
    if (!queried && trust.some((t) => t === null)) {
        queried = await queryUserKeysNow(crypto, userId);
        if (queried) trust = await readTrust();
    }
    const onServer = await serverIdentityKeys(client, userId);
    const known = list
        .map((device, i): KnownDevice => {
            const server = onServer.get(device.deviceId);
            const changed = (theirs: string | undefined, ours: unknown) =>
                !!theirs && theirs !== ours;
            return {
                deviceId: device.deviceId,
                displayName: device.displayName ?? null,
                isVerified: trust[i]?.isVerified ?? false,
                signedByOwner: trust[i]?.signedByOwner ?? null,
                keysChanged:
                    !!server &&
                    (changed(server.curve25519, device.getIdentityKey()) ||
                        changed(server.ed25519, device.getFingerprint())),
            };
        })
        .sort((a, b) => a.deviceId.localeCompare(b.deviceId));
    // A re-keyed session is replaced by the next keys query (rekeyRepair.ts):
    // the first drops our stale copy, the second stores its new keys.
    if (!repaired && known.some((d) => d.keysChanged)) {
        if (
            (await queryUserKeysNow(crypto, userId)) &&
            (await queryUserKeysNow(crypto, userId))
        )
            return getKnownDevices(userId, { repaired: true });
    }
    return known;
}

/**
 * Shield inputs for a single timeline event, reduced from the SDK's
 * `EventEncryptionInfo` to plain numbers so the pure view-model in
 * `utils/eventShield.ts` can stay SDK-free. Null when the event is
 * unencrypted, has not decrypted yet, has no id, or crypto isn't ready.
 */
export interface EventShieldInfo {
    colour: number;
    reason: number | null;
    /** Who shared the message's key, if not its sender (keyBundleGuard.ts). */
    sharedBy: string | null;
}

// Memo of shield verdicts by event id. Computing one is a rust-crypto round
// trip, and the timeline re-renders on every tick, so an unmemoised read would
// be one call per rendered row per tick. Bounded so a long session can't leak;
// dropped wholesale by `clearEventShieldCache()` whenever trust changes.
const EVENT_SHIELD_CACHE_MAX = 1000;
const eventShieldCache = new Map<string, EventShieldInfo>();

// Bumped on every invalidation so a fetch that was already in flight can tell
// that the world changed under it and decline to write its stale verdict back.
let shieldCacheEpoch = 0;

/**
 * Drop every memoised shield verdict. Called from the security-event handler
 * (a verification or device-list update invalidates every shield at once), from
 * `initCrypto` (session expiry returns to login in place, with no reload, so a
 * memo would otherwise outlive the crypto store it was computed against), and
 * available to tests.
 */
export function clearEventShieldCache(): void {
    eventShieldCache.clear();
    shieldCacheEpoch++;
}

/**
 * Shield verdict for one event. Memoised per event id — but only for real
 * verdicts: a `null` means "unencrypted, or not decrypted yet", and the second
 * is transient (keys arrive later over to-device), so caching it would pin a
 * message to "no shield" forever.
 */
// Lookups running in the crypto WASM at once. Each one holds its own working
// memory there, and WASM memory never shrinks: a room opening (or a trust
// change re-checking every row) used to start ~350 at once and grew the
// module from 4 MB to 61 MB in two seconds, for the rest of the session.
const SHIELD_CONCURRENCY = 4;
let shieldRunning = 0;
const shieldWaiting: (() => void)[] = [];
// One lookup per event and epoch, shared by every row that asks meanwhile.
const shieldInFlight = new Map<string, Promise<EventShieldInfo | null>>();

async function withShieldSlot<T>(run: () => Promise<T>): Promise<T> {
    if (shieldRunning >= SHIELD_CONCURRENCY) {
        await new Promise<void>((resolve) => shieldWaiting.push(resolve));
    } else {
        shieldRunning++;
    }
    try {
        return await run();
    } finally {
        // Hand the slot straight to the next waiter, or give it back.
        const next = shieldWaiting.shift();
        if (next) next();
        else shieldRunning--;
    }
}

export function getEventShield(
    event: MatrixEvent,
): Promise<EventShieldInfo | null> {
    const eventId = event.getId();
    if (!eventId) return Promise.resolve(null);

    const cached = eventShieldCache.get(eventId);
    if (cached) {
        // Promote to most-recently-used so scrollback keeps visible rows warm.
        eventShieldCache.delete(eventId);
        eventShieldCache.set(eventId, cached);
        return Promise.resolve(cached);
    }

    const key = `${shieldCacheEpoch}:${event.status ?? ""}:${eventId}`;
    const pending = shieldInFlight.get(key);
    if (pending) return pending;
    const p = withShieldSlot(() => fetchEventShield(event, eventId)).finally(
        () => shieldInFlight.delete(key),
    );
    shieldInFlight.set(key, p);
    return p;
}

async function fetchEventShield(
    event: MatrixEvent,
    eventId: string,
): Promise<EventShieldInfo | null> {
    // A verdict may have landed while this one waited for a slot.
    const cached = eventShieldCache.get(eventId);
    if (cached) {
        eventShieldCache.delete(eventId);
        eventShieldCache.set(eventId, cached);
        return cached;
    }

    const crypto = getClient()?.getCrypto();
    if (!crypto) return null;
    // Snapshot the epoch BEFORE the round trip. If trust changes while we are
    // in flight the map is cleared under us, and writing this now-stale verdict
    // back would hide the very change the shield exists to surface (the rust
    // callback fires after the store commit, so an identity change can easily
    // land mid-fetch). The value is still right for the caller that asked, so
    // it is returned either way — just not persisted across the boundary.
    const epoch = shieldCacheEpoch;
    try {
        const info = await crypto.getEncryptionInfoForEvent(event);
        if (!info) return null;
        const reduced: EventShieldInfo = {
            colour: info.shieldColour,
            reason: info.shieldReason ?? null,
            sharedBy: event.getKeyForwardingUser() ?? null,
        };
        // Local echo (`status !== null`) is skipped: the SDK short-circuits
        // outgoing events to a NONE shield without consulting the crypto store,
        // and the id is a transaction id that the remote echo replaces — so the
        // entry is instantly orphaned and would evict a real verdict.
        if (epoch === shieldCacheEpoch && event.status === null) {
            if (eventShieldCache.size >= EVENT_SHIELD_CACHE_MAX) {
                const oldest = eventShieldCache.keys().next().value;
                if (oldest !== undefined) eventShieldCache.delete(oldest);
            }
            eventShieldCache.set(eventId, reduced);
        }
        return reduced;
    } catch {
        return null;
    }
}

/**
 * Trust badge inputs for a user (reduced from the SDK's
 * `UserVerificationStatus`). Null when crypto isn't ready.
 */
export async function getUserTrust(userId: string): Promise<{
    isVerified: boolean;
    needsApproval: boolean;
    known: boolean;
} | null> {
    const crypto = getClient()?.getCrypto();
    if (!crypto) return null;
    try {
        const status = await crypto.getUserVerificationStatus(userId);
        return {
            isVerified: status.isVerified(),
            needsApproval: status.needsUserApproval,
            known: status.known,
        };
    } catch {
        return null;
    }
}

// ─── Layer 2: cross-signing + secret storage (4S) ────────────────────────────
//
// Establishes the user's cross-signing identity and a secret-storage (4S/SSSS)
// store protected by a recovery key, and mints the key backup in the same pass.
// The recovery key is shown to the user exactly once and never persisted by us.

// In-memory 4S key cache backing the `cryptoCallbacks` the SDK invokes when it
// needs to read/write secret storage (during setup, and when a new secret
// arrives). Keyed by secret-storage key id → raw private key. Never persisted;
// dropped when the tab/module tears down. Layer 3's unlock flow will populate
// this from a user-entered recovery key.
const secretStorageKeys = new Map<string, Uint8Array<ArrayBuffer>>();

/**
 * The application `cryptoCallbacks` passed to `createClient` (the Layer 0 seam).
 * The SDK calls these whenever it needs the secret-storage key — e.g. inside
 * `bootstrapSecretStorage`, or when it receives a secret from another session.
 * Backing them with a short-lived in-memory cache avoids prompting the user
 * repeatedly for the same key. We never persist the key or log it.
 */
export function getCryptoCallbacks(): CryptoCallbacks {
    return {
        getSecretStorageKey: async ({ keys }) => {
            for (const keyId of Object.keys(keys)) {
                const cached = secretStorageKeys.get(keyId);
                if (cached) return [keyId, cached];
            }
            return null;
        },
        cacheSecretStorageKey: (keyId, _keyInfo, key) => {
            secretStorageKeys.set(keyId, key);
        },
    };
}

/**
 * Asks the user to approve the signing-key upload on the server's account page
 * (`url`) and resolves once they say they have: true to retry the upload, false
 * to give up. `retry` is set when an earlier "done" turned out not to be (the
 * server still refused), so the prompt can say so.
 */
export type AccountApprovalPrompt = (
    url: string,
    retry: boolean,
) => Promise<boolean>;

/**
 * Build the `authUploadDeviceSigningKeys` callback that `bootstrapCrossSigning`
 * runs to upload the new signing keys. Servers guard that upload behind
 * User-Interactive Auth: probe once with no auth, expect the 401 challenge, then
 * complete it. Two shapes are driven:
 *   - a single `m.login.password` stage, as `deleteOwnDevice` /
 *     `completeWithPasswordUia` in client.ts do. Throws "Incorrect password" on
 *     a rejected retry.
 *   - an account-page approval (`m.oauth` / `org.matrix.cross_signing_reset`),
 *     which an OAuth-delegated server like matrix.org uses because it has no
 *     password to check: `approve` sends the user to the page, then the upload
 *     is retried with that stage's session until it passes or they give up.
 * Anything else (SSO, multi-stage) is surfaced as an actionable error.
 */
function makeUiaCallback(
    userId: string,
    password: string,
    approve?: AccountApprovalPrompt,
): UIAuthCallback<void> {
    return async (makeRequest) => {
        try {
            // Probe with no auth to trigger the server's UIA challenge.
            return await makeRequest(null);
        } catch (e) {
            const uia = e as MatrixError;
            const data = (uia.data ?? {}) as {
                session?: string;
                flows?: { stages: string[] }[];
                params?: Record<string, unknown>;
            };
            if (uia.httpStatus !== 401 || !data.flows) throw e;
            const approval = approve
                ? accountApprovalStage(data.flows, data.params)
                : null;
            if (approve && approval) {
                for (let retry = false; ; retry = true) {
                    if (!(await approve(approval.url, retry))) {
                        throw new Error(t("crypto.accountApprovalCancelled"));
                    }
                    try {
                        return await makeRequest({
                            type: approval.stage,
                            session: data.session,
                        });
                    } catch (retryError) {
                        // 401 again: not approved (yet). Ask again rather than
                        // failing a flow the user can still finish.
                        if ((retryError as MatrixError).httpStatus !== 401) {
                            throw retryError;
                        }
                    }
                }
            }
            if (!supportsPasswordUia(data.flows)) {
                throw new Error(t("crypto.thisServerCanTConfirmEncryption"));
            }
            if (!password) {
                throw new Error(t("crypto.accountPasswordRequired"));
            }
            const auth: AuthDict = {
                type: "m.login.password",
                identifier: { type: "m.id.user", user: userId },
                password,
                session: data.session,
            };
            try {
                return await makeRequest(auth);
            } catch (retryError) {
                if ((retryError as MatrixError).httpStatus === 401) {
                    throw new Error(t("crypto.incorrectPassword"));
                }
                throw retryError;
            }
        }
    };
}

const CROSS_SIGNING_SECRETS = [
    "m.cross_signing.master",
    "m.cross_signing.self_signing",
    "m.cross_signing.user_signing",
] as const;

/**
 * True when any cross-signing secret in account data is a deletion tombstone:
 * present, but with no `encrypted` map. Account data can't be removed, so the
 * SDK's own `resetEncryption` leaves exactly this behind.
 */
async function hasDeletedCrossSigningSecrets(
    client: MatrixClient,
): Promise<boolean> {
    for (const name of CROSS_SIGNING_SECRETS) {
        const content = await client.getAccountDataFromServer(name);
        if (content && !("encrypted" in content)) return true;
    }
    return false;
}

/** Whether the server publishes a master cross-signing key for `userId`. */
async function masterKeyOnServer(
    client: MatrixClient,
    userId: string,
): Promise<boolean> {
    const result = await client.downloadKeysForUsers([userId]);
    return !!result.master_keys?.[userId];
}

/**
 * Whether the account already has a cross-signing identity on the server
 * (another session set it up), asked of the server rather than read from
 * the local store, which may not have synced it yet. Setting up recovery
 * from a session that lacks those keys would mint a NEW identity over it,
 * so first-run setup verifies against it instead. Null when the server
 * can't be asked.
 */
export async function accountHasCrossSigning(): Promise<boolean | null> {
    const client = getClient();
    const userId = client?.getUserId();
    if (!client || !userId) return null;
    try {
        return await masterKeyOnServer(client, userId);
    } catch {
        return null;
    }
}

/** All three cross-signing private keys are held by this session's store. */
async function crossSigningKeysCachedLocally(
    crypto: NonNullable<ReturnType<MatrixClient["getCrypto"]>>,
): Promise<boolean> {
    const local = (await crypto.getCrossSigningStatus())
        .privateKeysCachedLocally;
    return !!(local?.masterKey && local.selfSigningKey && local.userSigningKey);
}

/** The rust crypto internals `publishLocalCrossSigning` drives directly. */
interface RustCrossSigningHooks {
    olmMachine?: {
        bootstrapCrossSigning(reset: boolean): Promise<{
            uploadKeysRequest?: unknown;
            uploadSigningKeysRequest?: unknown;
            uploadSignaturesRequest?: unknown;
        }>;
    };
    outgoingRequestProcessor?: {
        makeOutgoingRequest(
            request: unknown,
            uia?: UIAuthCallback<void>,
        ): Promise<unknown>;
    };
}

/**
 * Upload the cross-signing identity this session already holds. The SDK's
 * `resetCrossSigning` makes the keys locally BEFORE the UIA-guarded upload,
 * so a failed upload (wrong password, cancelled approval) leaves them here
 * unpublished, and every later `bootstrapCrossSigning` sees local keys and
 * skips the upload (its own TODO says so). `setupRecovery` then stores them
 * in 4S anyway: "Recovery is set up" on an account the server has no
 * identity for, so no session can verify another. `bootstrapCrossSigning(
 * false)` on the olm machine builds the upload for the EXISTING keys.
 */
async function publishLocalCrossSigning(
    crypto: NonNullable<ReturnType<MatrixClient["getCrypto"]>>,
    userId: string,
    uia: UIAuthCallback<void>,
): Promise<void> {
    const rust = crypto as RustCrossSigningHooks;
    if (!rust.olmMachine || !rust.outgoingRequestProcessor) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }
    const requests = await rust.olmMachine.bootstrapCrossSigning(false);
    for (const request of [
        requests.uploadKeysRequest,
        requests.uploadSigningKeysRequest,
        requests.uploadSignaturesRequest,
    ]) {
        if (request) {
            await rust.outgoingRequestProcessor.makeOutgoingRequest(
                request,
                uia,
            );
        }
    }
    // Pull our keys back so the store holds the identity as published.
    await queryUserKeysNow(crypto, userId);
}

/**
 * Repair an account stuck as described in `publishLocalCrossSigning`: this
 * session holds the cross-signing keys but the server never got them.
 * UIA-guarded like `setupRecovery`.
 */
export async function publishCrossSigningKeys(
    password: string,
    approve?: AccountApprovalPrompt,
): Promise<void> {
    const client = getClient();
    const crypto = client?.getCrypto();
    const userId = client?.getUserId();
    if (!client || !crypto || !userId) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }
    await publishLocalCrossSigning(
        crypto,
        userId,
        makeUiaCallback(userId, password, approve),
    );
    bumpSecurityTick();
}

/** Result of a successful `setupRecovery` run. */
export interface RecoverySetupResult {
    /** The encoded recovery key (`EsT…`), to display to the user exactly once. */
    recoveryKey: string;
    /** The key was ALSO derived from a passphrase the user can type instead. */
    hasPassphrase: boolean;
}

/**
 * Set up recovery for this account: establish cross-signing, mint a random
 * recovery key, create secret storage (4S) with that key as the default, and
 * create a new key backup — all in one pass. The UIA-guarded signing-key
 * upload needs the account password, or, on an OAuth-delegated server, the
 * user's approval on its account page via `approve`.
 *
 * Returns the encoded recovery key so the UI can show it once (we never persist
 * it). Throws with an actionable message on UIA failure or if crypto isn't ready.
 */
export async function setupRecovery(
    password: string,
    passphrase?: string,
    approve?: AccountApprovalPrompt,
): Promise<RecoverySetupResult> {
    const client = getClient();
    const crypto = client?.getCrypto();
    const userId = client?.getUserId();
    if (!client || !crypto || !userId) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }

    // 1. Establish (or confirm) the cross-signing identity. Uploading the new
    //    signing keys is UIA-guarded → drive the password dance.
    const authUploadDeviceSigningKeys = makeUiaCallback(
        userId,
        password,
        approve,
    );
    if (await hasDeletedCrossSigningSecrets(client)) {
        // A past reset (ours or another client's) "deleted" the 4S copies by
        // writing `{}`, and the SDK's plain bootstrap reads them back with a
        // get() that throws "Content is not encrypted!" on exactly that. Take
        // the branch it would have reached had the read returned nothing:
        // keys held locally wait for step 3 to export them into the new 4S;
        // otherwise mint a fresh identity (the setupNewCrossSigning path
        // never reads 4S).
        const status = await crypto.getCrossSigningStatus();
        const local = status.privateKeysCachedLocally;
        if (!(
            local.masterKey &&
            local.selfSigningKey &&
            local.userSigningKey
        )) {
            await crypto.bootstrapCrossSigning({
                setupNewCrossSigning: true,
                authUploadDeviceSigningKeys,
            });
        }
    } else {
        await crypto.bootstrapCrossSigning({ authUploadDeviceSigningKeys });
    }
    // A bootstrap that found keys already on this session uploads nothing, so
    // keys left behind by an earlier failed upload would otherwise go into
    // 4S below and never reach the server (see publishLocalCrossSigning).
    if (
        !(await masterKeyOnServer(client, userId)) &&
        (await crossSigningKeysCachedLocally(crypto))
    ) {
        await publishLocalCrossSigning(
            crypto,
            userId,
            authUploadDeviceSigningKeys,
        );
    }

    // 2. Mint the recovery key. With a passphrase the SDK derives the key via
    //    PBKDF2 and returns the derivation parameters in `keyInfo.passphrase`,
    //    which bootstrapSecretStorage then publishes in account_data — that is
    //    what makes "unlock with passphrase" possible later. The random key is
    //    still generated and shown either way: the passphrase is an ADDITIONAL
    //    path, never a replacement (v1 shipped random-only deliberately).
    const generated = await crypto.createRecoveryKeyFromPassphrase(
        passphrase && passphrase.length > 0 ? passphrase : undefined,
    );
    const encoded = generated.encodedPrivateKey;
    if (!encoded) {
        throw new Error(t("crypto.failedToGenerateARecoveryKey"));
    }

    // 3. Create secret storage with that key as the default and mint a new key
    //    backup in the same pass. bootstrapSecretStorage calls back into our
    //    cacheSecretStorageKey (via cryptoCallbacks) so the follow-up secret
    //    writes resolve without prompting.
    //    `setupNewSecretStorage` is required: without it the SDK keeps any
    //    existing default 4S key and never calls `createSecretStorageKey`, so
    //    the key returned below would be one that unlocks nothing.
    await crypto.bootstrapSecretStorage({
        createSecretStorageKey: async () => generated,
        setupNewSecretStorage: true,
        setupNewKeyBackup: true,
    });

    bumpSecurityTick();
    notifySecretStorageReady();
    runDehydration(client, "recovery-created");
    return {
        recoveryKey: encoded,
        hasPassphrase: generated.keyInfo?.passphrase != null,
    };
}

/**
 * `resetEncryption()` succeeded but minting the replacement recovery did not:
 * the old recovery key and backup are already gone, so retrying the
 * DESTRUCTIVE half is never right — only `setupRecovery()` may be retried.
 */
export class RecoverySetupIncompleteError extends Error {
    constructor(message: string, options?: { cause?: unknown }) {
        super(message, options);
        this.name = "RecoverySetupIncompleteError";
    }
}

export function isRecoverySetupIncomplete(
    error: unknown,
): error is RecoverySetupIncompleteError {
    return error instanceof RecoverySetupIncompleteError;
}

/**
 * Reset recovery when the recovery key has been lost. Wipes the existing setup
 * ({@link CryptoApi.resetEncryption}: resets cross-signing, removes the old 4S
 * default key, deletes backups, creates a fresh backup) then sets up recovery
 * again from the clean slate — minting a NEW recovery key to show once.
 *
 * Requires the account password or account-page approval (UIA-guarded
 * signing-key upload; see `setupRecovery`). Returns the
 * new encoded recovery key. Destructive: the previous recovery key and any
 * device verifications signed by the old cross-signing identity are invalidated.
 */
export async function resetRecovery(
    password: string,
    passphrase?: string,
    approve?: AccountApprovalPrompt,
): Promise<RecoverySetupResult> {
    const client = getClient();
    const crypto = client?.getCrypto();
    const userId = client?.getUserId();
    if (!crypto || !userId) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }

    // 1. Tear down the old (unusable) recovery. UIA-guarded → password dance.
    //    A failure HERE is reported as-is: from outside we cannot tell whether
    //    it destroyed anything, and re-running the reset is the only sane
    //    retry (it is idempotent on an already-reset account).
    await crypto.resetEncryption(makeUiaCallback(userId, password, approve));

    // 2. Set up fresh from the clean slate. bootstrapCrossSigning inside is a
    //    no-op now (resetEncryption just re-established it, so no re-upload/UIA),
    //    and a new recovery key is minted + returned for the UI to show once.
    //    Past this line the OLD recovery is gone, so a failure is not a plain
    //    retryable error — the caller must repair, not reset again (CRYPTO-01).
    try {
        return await setupRecovery(password, passphrase, approve);
    } catch (error) {
        throw new RecoverySetupIncompleteError(
            error instanceof Error && error.message.trim().length > 0
                ? error.message
                : t("crypto.yourOldRecoveryWasResetBut"),
            { cause: error },
        );
    }
}

/** Plain view-model of the account's crypto/security posture, for the UI. */
export interface SecurityStatus {
    /** Outcome of this read: ok, crypto-not-ready, or the read itself failed. */
    read: SecurityRead;
    /** Cross-signing identity is set up and usable. */
    crossSigningReady: boolean;
    /** Cross-signing private keys are stored (encrypted) in secret storage. */
    privateKeysInSecretStorage: boolean;
    /** Secret storage (4S) is fully set up — i.e. "recovery is set up". */
    secretStorageReady: boolean;
    /** The default secret-storage key id, if any. */
    defaultKeyId: string | null;
    /** The account's default 4S key can also be unlocked with a passphrase. */
    passphraseRecovery: boolean;
    /** This device is verified via cross-signing. */
    thisDeviceVerified: boolean;
    /**
     * This session holds cross-signing keys the server never got (a failed
     * upload; see publishLocalCrossSigning), so no session can verify another.
     */
    crossSigningUnpublished: boolean;
}

const EMPTY_SECURITY_STATUS: SecurityStatus = {
    read: "unavailable",
    crossSigningReady: false,
    privateKeysInSecretStorage: false,
    secretStorageReady: false,
    defaultKeyId: null,
    passphraseRecovery: false,
    thisDeviceVerified: false,
    crossSigningUnpublished: false,
};

/**
 * Read the account's cross-signing + secret-storage posture as a plain
 * view-model. Re-read whenever `securityState.securityTick` bumps. Never throws:
 * the outcome of the read is reported in `read` instead.
 *
 * Callers MUST branch on `read` before believing the rest: on `"error"` (and on
 * `"unavailable"`) every other field is an all-false placeholder, NOT a fact
 * about the account. Treating `"error"` as "nothing is set up" is exactly the
 * bug this field exists to prevent — it invites the user to set up (or reset)
 * recovery on top of keys that are working fine (audit CRYPTO-02).
 */
export async function getSecurityStatus(): Promise<SecurityStatus> {
    const client = getClient();
    const crypto = client?.getCrypto();
    if (!crypto || !client) return { ...EMPTY_SECURITY_STATUS };
    try {
        const [
            crossSigningReady,
            crossStatus,
            secretStorageReady,
            ssStatus,
            keyTuple,
        ] = await Promise.all([
            crypto.isCrossSigningReady(),
            crypto.getCrossSigningStatus(),
            crypto.isSecretStorageReady(),
            crypto.getSecretStorageStatus(),
            // Reading the default 4S key description tells us whether the user
            // can unlock by passphrase; `null` on an account with no recovery.
            client.secretStorage.getKey().catch(() => null),
        ]);
        let thisDeviceVerified = false;
        const userId = client?.getUserId();
        const deviceId = client?.getDeviceId();
        if (userId && deviceId) {
            const dev = await crypto.getDeviceVerificationStatus(
                userId,
                deviceId,
            );
            thisDeviceVerified = dev?.crossSigningVerified ?? false;
        }
        // Only a session holding all three keys can fix it, so only it asks
        // the server. A failed ask isn't evidence of anything: no nag.
        const local = crossStatus.privateKeysCachedLocally;
        let crossSigningUnpublished = false;
        if (
            userId &&
            local?.masterKey &&
            local.selfSigningKey &&
            local.userSigningKey
        ) {
            crossSigningUnpublished = !(await masterKeyOnServer(
                client,
                userId,
            ).catch(() => true));
        }
        return {
            read: "ok",
            crossSigningReady,
            privateKeysInSecretStorage: crossStatus.privateKeysInSecretStorage,
            secretStorageReady,
            defaultKeyId: ssStatus.defaultKeyId,
            passphraseRecovery: passphraseParams(keyTuple?.[1]) !== null,
            thisDeviceVerified,
            crossSigningUnpublished,
        };
    } catch {
        // The read failed — say so. The all-false payload underneath is a
        // placeholder the caller must not read as the account's posture.
        return { ...EMPTY_SECURITY_STATUS, read: "error" };
    }
}

// ─── Private account data key (secret storage) ───────────────────────────────
//
// The per-account key that encrypts private account data (favourites, see
// privateAccountData.svelte.ts) lives in 4S under this name, so the server only ever
// holds it encrypted by the recovery key.

export const PRIVATE_KEY_SECRET_NAME = "com.zam.private_account_data_key";
// The SDK types secret names as the keys of its own event map, which this app
// does not extend. The name is an ordinary secret-storage key, so the cast is
// only to get past that type.
const SECRET_NAME = PRIVATE_KEY_SECRET_NAME as never;

const secretStorageReadyListeners = new Set<() => void>();

/**
 * Run `callback` each time secret storage becomes readable in this session
 * (recovery key or passphrase unlock, or recovery set up). Returns an
 * unsubscribe function.
 */
export function onSecretStorageReady(callback: () => void): () => void {
    secretStorageReadyListeners.add(callback);
    return () => secretStorageReadyListeners.delete(callback);
}

function notifySecretStorageReady(): void {
    for (const listener of [...secretStorageReadyListeners]) {
        try {
            listener();
        } catch (err) {
            console.warn("[matrix] secret storage listener failed", err);
        }
    }
}

/**
 * Whether this account has a default secret-storage key at all. Reads account
 * data only, so it works before unlock. Treats an error as "yes": a caller
 * that wrongly concludes there is no secret storage would mint a key that
 * then never reaches the other devices.
 */
export async function hasSecretStorage(): Promise<boolean> {
    const client = getClient();
    if (!client) return false;
    try {
        return (await client.secretStorage.getKey()) !== null;
    } catch {
        return true;
    }
}

/**
 * The private account data key as 4S holds it. `absent` when never stored,
 * `unreadable` when a copy exists but this session cannot decrypt it (it was
 * written under an older secret storage key), or when the read fails.
 */
export async function readPrivateKeySecret(): Promise<
    | { state: "absent" }
    | { state: "value"; value: string }
    | { state: "unreadable" }
> {
    const client = getClient();
    if (!client) return { state: "unreadable" };
    try {
        const stored = await client.secretStorage.isStored(SECRET_NAME);
        if (!stored) return { state: "absent" };
        const value = await client.secretStorage.get(SECRET_NAME);
        return typeof value === "string"
            ? { state: "value", value }
            : { state: "unreadable" };
    } catch {
        return { state: "unreadable" };
    }
}

/** Whether this session is cross-signed by its own account. Never throws. */
export async function isThisDeviceCrossSigned(): Promise<boolean> {
    const client = getClient();
    const crypto = client?.getCrypto();
    const userId = client?.getUserId();
    const deviceId = client?.getDeviceId();
    if (!crypto || !userId || !deviceId) return false;
    try {
        const status = await crypto.getDeviceVerificationStatus(
            userId,
            deviceId,
        );
        return status?.crossSigningVerified ?? false;
    } catch {
        return false;
    }
}

/**
 * Whether this session can write to secret storage now: the account's default
 * 4S key has been unlocked (recovery key or passphrase) in this session. A
 * verified session can still have it locked, e.g. after a restart.
 */
export async function isSecretStorageUnlocked(): Promise<boolean> {
    const client = getClient();
    if (!client) return false;
    try {
        const found = await client.secretStorage.getKey();
        return found !== null && secretStorageKeys.has(found[0]);
    } catch {
        return false;
    }
}

/** Store the private account data key in 4S. Throws without an unlocked key. */
export async function storePrivateKeySecret(value: string): Promise<void> {
    const client = getClient();
    if (!client) throw new Error(t("client.notLoggedIn"));
    await client.secretStorage.store(SECRET_NAME, value);
}

/**
 * The message-history backup decryption key this session holds, with the backup
 * version it belongs to. Null when there is no active backup, or the held key
 * does not match the server's backup. Never throws. Verified sessions receive
 * this key by the SDK's secret gossip (m.megolm_backup.v1), without any recovery key.
 */
export async function readBackupDecryptionKey(): Promise<{
    key: Uint8Array<ArrayBuffer>;
    version: string;
} | null> {
    const client = getClient();
    const crypto = client?.getCrypto();
    if (!client || !crypto) return null;
    try {
        // Local only: no request unless the active version or held key moved.
        const version = await crypto.getActiveSessionBackupVersion();
        const held = await crypto.getSessionBackupPrivateKey();
        if (!version || !held) return null;
        const key = new Uint8Array(held);
        const memo = backupKeyMemo;
        if (
            memo &&
            memo.client === client &&
            memo.version === version &&
            memo.key.length === key.length &&
            memo.key.every((b, i) => b === key[i])
        ) {
            return memo.ok ? { key, version } : null;
        }
        const info = await crypto.getKeyBackupInfo();
        const ok =
            !!info &&
            info.version === version &&
            (await crypto.isKeyBackupTrusted(info)).matchesDecryptionKey;
        backupKeyMemo = { client, version, key, ok };
        return ok ? { key, version } : null;
    } catch {
        return null;
    }
}

/** Last checked (backup version, held key) pair; see readBackupDecryptionKey. */
let backupKeyMemo: {
    client: object;
    version: string;
    key: Uint8Array;
    ok: boolean;
} | null = null;

/**
 * Run `callback` with the backup version each time a backup decryption key is
 * cached in this session (received by gossip, restored, or created). Returns
 * an unsubscribe function.
 */
export function onBackupDecryptionKeyCached(
    callback: (version: string) => void,
): () => void {
    const client = getClient();
    if (!client) return () => {};
    const handler = (version: string): void => {
        try {
            callback(version);
        } catch (err) {
            console.warn("[matrix] backup key listener failed", err);
        }
    };
    client.on(
        CryptoEvent.KeyBackupDecryptionKeyCached as never,
        handler as never,
    );
    return () => {
        client.off(
            CryptoEvent.KeyBackupDecryptionKeyCached as never,
            handler as never,
        );
    };
}

// ─── Layer 3: key-backup restore & recovery on another session ───────────────
//
// The "recover" side of E2EE. On a session that lacks the keys, the user pastes
// their recovery key to unlock secret storage, which cross-signs (trusts) this
// session AND loads the message-history backup key so encrypted history restores.

/** Plain view-model of the account's key-backup posture, for the UI. */
export interface BackupStatus {
    /** Outcome of this read: ok, crypto-not-ready, or the read itself failed. */
    read: SecurityRead;
    /** The server holds a key backup for this account. */
    exists: boolean;
    /** This session is actively backing up to it (its backup key is loaded). */
    active: boolean;
    /** The backup carries a valid signature from a trusted device. */
    trusted: boolean;
    /** The loaded backup decryption key matches the server backup. */
    matchesDecryptionKey: boolean;
    /** Sessions the server holds in the backup (`KeyBackupInfo.count`). */
    count: number | null;
    /** Sessions this client still has to upload, null until the SDK reports. */
    sessionsRemaining: number | null;
    /** The active/known backup version, if any. */
    version: string | null;
}

const EMPTY_BACKUP_STATUS: BackupStatus = {
    read: "unavailable",
    exists: false,
    active: false,
    trusted: false,
    matchesDecryptionKey: false,
    count: null,
    sessionsRemaining: null,
    version: null,
};

/**
 * Read the account's key-backup posture as a plain view-model. Re-read whenever
 * `securityState.securityTick` bumps (KeyBackup* CryptoEvents drive it). Never
 * throws: the outcome of the read is reported in `read` instead.
 *
 * Callers MUST branch on `read` before believing the rest: on `"error"` (and on
 * `"unavailable"`) `exists: false` means "we don't know", not "this account has
 * no backup" — rendering it as the latter is the CRYPTO-02 bug.
 */
export async function getBackupStatus(): Promise<BackupStatus> {
    const crypto = getClient()?.getCrypto();
    if (!crypto) return { ...EMPTY_BACKUP_STATUS };
    try {
        const [info, activeVersion] = await Promise.all([
            crypto.getKeyBackupInfo(),
            crypto.getActiveSessionBackupVersion(),
        ]);
        let trusted = false;
        let matchesDecryptionKey = false;
        if (info) {
            const trust = await crypto.isKeyBackupTrusted(info);
            trusted = trust.trusted;
            matchesDecryptionKey = trust.matchesDecryptionKey;
        }
        return {
            read: "ok",
            exists: info != null,
            active: activeVersion != null,
            trusted,
            matchesDecryptionKey,
            count: info?.count ?? null,
            sessionsRemaining: backupSessionsRemaining,
            version: info?.version ?? activeVersion ?? null,
        };
    } catch {
        // The read failed — say so. `exists: false` below means "unknown".
        return { ...EMPTY_BACKUP_STATUS, read: "error" };
    }
}

/**
 * Load the two raw signals that feed device-verification status:
 * - deviceTrust.isVerified (local verification OR cross-signing)
 * - setupState (whole-account encryption posture)
 *
 * Reconciled by `reconcileVerification` (utils/verificationStatus.ts) into
 * a unified view that resolves the "az contradiction" where a locally-verified
 * session could show a misleading "verified" badge despite incomplete setup.
 *
 * Never throws; returns sanitized fallbacks on crypto-unavailable or read errors.
 */
export async function getOwnVerificationStatusInputs(): Promise<{
    deviceTrust: { isVerified: boolean; signedByOwner: boolean } | null;
    setupState: SecuritySetupState;
}> {
    try {
        const client = getClient();
        const crypto = client?.getCrypto();
        if (!crypto || !client) {
            return { deviceTrust: null, setupState: "unavailable" };
        }

        const [sec, bak] = await Promise.all([
            getSecurityStatus(),
            getBackupStatus(),
        ]);

        const posture: SecurityPosture = {
            read: sec.read,
            backupRead: bak.read,
            secretStorageReady: sec.secretStorageReady ?? false,
            defaultKeyId: sec.defaultKeyId ?? null,
            thisDeviceVerified: sec.thisDeviceVerified ?? false,
            backupExists: bak.exists ?? false,
            backupActive: bak.active ?? false,
            hasLastGood: true,
        };
        const setupState = securitySetupState(posture);

        const userId = client.getUserId();
        const deviceId = client.getDeviceId();
        const trust =
            userId && deviceId ? await getDeviceTrust(userId, deviceId) : null;
        // rust-crypto marks our OWN device as locally trusted from the moment
        // it signs in, so `isVerified()` is always true here. For this session
        // only cross-signing means anything; without this a fresh, unverified
        // session reads "setup incomplete" and never offers verification.
        const deviceTrust = trust
            ? { ...trust, isVerified: sec.thisDeviceVerified ?? false }
            : null;

        return { deviceTrust, setupState };
    } catch {
        return { deviceTrust: null, setupState: "read-failed" };
    }
}

/** Result of a successful `unlockWithRecoveryKey` run. */
export interface UnlockResult {
    /**
     * A message-history backup exists and its full restore was started in
     * the background (progress in `keyRestoreState`). False when the account
     * has no backup.
     */
    restoring: boolean;
    /** True once this session published its cross-signature (became trusted). */
    sessionVerified: boolean;
}

/**
 * Shared tail of both unlock paths (recovery key and passphrase): cache the
 * validated 4S key, restore the message-history backup if one exists, then
 * publish this device's cross-signature. The two public entry points differ
 * only in how they obtain and validate `decoded`.
 */
async function completeUnlock(
    crypto: NonNullable<ReturnType<MatrixClient["getCrypto"]>>,
    keyId: string,
    decoded: Uint8Array<ArrayBuffer>,
): Promise<UnlockResult> {
    // Cache the validated key so the cryptoCallbacks resolve secret-storage
    // reads (backup key, cross-signing keys) without re-prompting.
    secretStorageKeys.set(keyId, decoded);
    notifySecretStorageReady();

    // Publish this device's cross-signature first so the session becomes
    // trusted even if the restore below fails or is abandoned part way: the
    // 4S key is already validated, and a large backup can take minutes. The
    // cross-signing private keys are now readable from 4S, so this doesn't
    // create new keys and never hits the UIA-guarded upload. Best-effort: a
    // failure here shouldn't stop history from restoring.
    const verifiedBefore = await isThisDeviceCrossSigned();
    let sessionVerified = false;
    try {
        await crypto.bootstrapCrossSigning({});
        sessionVerified = true;
    } catch (e) {
        console.warn(
            "[matrix] cross-signing this session after unlock failed",
            e,
        );
    }
    bumpSecurityTick();

    // Needs cross-signing in place, hence after the bootstrap. A session the
    // recovery key just verified is a fresh login: rehydrate first.
    const unlockedClient = getClient();
    if (sessionVerified && unlockedClient) {
        runDehydration(
            unlockedClient,
            verifiedBefore ? "unlock" : "unlock-new-session",
        );
    }

    // Restore message-history keys, but only if the server actually holds a
    // backup — an account may have cross-signing/4S without a message backup.
    let restoring = false;
    const backupInfo = await crypto.getKeyBackupInfo();
    if (backupInfo) {
        try {
            // Reads the backup key from 4S, validates it against the server
            // backup, and caches it (throws DecryptionKeyDoesNotMatchError on
            // mismatch — the 4S key is right but points at a different backup).
            await crypto.loadSessionBackupPrivateKeyFromSecretStorage();
        } catch (e) {
            if (e instanceof DecryptionKeyDoesNotMatchError) {
                throw new Error(t("crypto.thatKeyDoesnTMatchThis"));
            }
            throw e;
        }
        // The key is cached now, which is all decryption needs: the SDK
        // fetches a missing room key from the backup the moment a message
        // needs it. The FULL restore (every key, for search and history not
        // yet opened) is thousands of keys on a long-lived account and took
        // minutes behind this dialog, so it runs on in the background.
        restoring = true;
        restoreBackupInBackground(crypto);
    }

    bumpSecurityTick();
    return { restoring, sessionVerified };
}

/**
 * Run `restoreKeyBackup` without blocking the caller, reporting through
 * `keyRestoreState`. One run at a time; a run whose client is replaced
 * (logout, account switch) stops reporting. Ends with a toast either way.
 */
function restoreBackupInBackground(
    crypto: NonNullable<ReturnType<MatrixClient["getCrypto"]>>,
): void {
    if (keyRestoreState.running) return;
    const client = getClient();
    const stillOurs = () => getClient() === client;
    beginKeyRestore();
    void crypto
        .restoreKeyBackup({
            progressCallback: (p) => {
                if (stillOurs()) setKeyRestoreProgress(toRestoreProgress(p));
            },
        })
        .then(
            (result) => {
                if (!stillOurs()) return endKeyRestore(null);
                endKeyRestore({
                    total: result.total,
                    imported: result.imported,
                });
                bumpSecurityTick();
                if (result.total > 0) {
                    showToast(restoreResultLabel(result));
                }
            },
            (e) => {
                console.warn(
                    "[matrix] background key backup restore failed",
                    e,
                );
                endKeyRestore(null);
                if (stillOurs()) {
                    showErrorToast(t("keyBackup.restoreFailed"));
                }
            },
        );
}

/**
 * Unlock secret storage with a pasted recovery key, then verify this session and
 * restore encrypted-message history from the server backup — all in one action.
 *
 * Flow: decode the key (malformed → clean retryable error) → validate it against
 * the account's default 4S key info via `secretStorage.checkKey` (wrong key →
 * clean retryable error) → cache it so the SDK's secret-storage reads resolve
 * without prompting → `bootstrapCrossSigning({})` to publish this device's
 * cross-signature (keys already exist in 4S from L2, so no UIA upload) → load
 * the backup decryption key from 4S → start the full backup restore in the
 * background (`keyRestoreState`); the call returns without waiting for it.
 *
 * Never persists or logs the key. Wrong keys are surfaced as retryable errors,
 * never a crash, and never lock the user out.
 */
export async function unlockWithRecoveryKey(
    recoveryKey: string,
): Promise<UnlockResult> {
    const client = getClient();
    const crypto = client?.getCrypto();
    if (!client || !crypto) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }

    // 1. Decode. The SDK checks the prefix + parity byte and throws on a
    //    malformed key; surface that as an actionable, retryable message.
    let decoded: Uint8Array<ArrayBuffer>;
    try {
        decoded = decodeRecoveryKey(normalizeRecoveryKey(recoveryKey));
    } catch {
        throw new Error(t("crypto.thatDoesnTLookLikeA"));
    }

    // 2. Validate against the account's default secret-storage key info. This is
    //    the authoritative "is this the right key" check (MAC over the key info).
    const secretStorage = client.secretStorage;
    const keyTuple = await secretStorage.getKey();
    if (!keyTuple) {
        throw new Error(t("crypto.thisAccountHasNoRecoverySet"));
    }
    const [keyId, keyInfo] = keyTuple;
    const matches = await secretStorage.checkKey(decoded, keyInfo);
    if (!matches) {
        throw new Error(t("crypto.thatRecoveryKeyDoesnTMatch"));
    }

    // 3-5. Cache, restore history, cross-sign this session.
    return completeUnlock(crypto, keyId, decoded);
}

/**
 * Unlock secret storage with the user's recovery PASSPHRASE instead of the
 * recovery key, then verify this session and restore history — same outcome as
 * {@link unlockWithRecoveryKey}.
 *
 * Only possible when the account's default 4S key was created with a
 * passphrase (`SecurityStatus.passphraseRecovery`): the PBKDF2 salt and
 * iteration count live in the key description in account_data. We derive the
 * key locally and then run the SAME authoritative `checkKey` validation, so a
 * wrong passphrase is a clean retryable error and never a lockout.
 *
 * Never persists or logs the passphrase or the derived key.
 */
export async function unlockWithPassphrase(
    passphrase: string,
): Promise<UnlockResult> {
    const client = getClient();
    const crypto = client?.getCrypto();
    if (!client || !crypto) {
        throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    }

    const secretStorage = client.secretStorage;
    const keyTuple = await secretStorage.getKey();
    if (!keyTuple) {
        throw new Error(t("crypto.thisAccountHasNoRecoverySet"));
    }
    const [keyId, keyInfo] = keyTuple;

    // The SDK's types say `passphrase` is always present; account_data says
    // otherwise for a randomly-generated key, hence the validated read.
    const params = passphraseParams(keyInfo);
    if (!params) {
        throw new Error(t("crypto.thisAccountSRecoveryWasnT"));
    }

    // Derivation is WebCrypto-backed, so it throws a raw platform message on an
    // insecure context (plain http) — nothing to do with the passphrase being
    // wrong, which `checkKey` below catches. Rewrite it as something the user
    // can act on rather than leaking "not available on this platform".
    let decoded: Uint8Array<ArrayBuffer>;
    try {
        decoded = await deriveRecoveryKeyFromPassphrase(
            passphrase,
            params.salt,
            params.iterations,
            params.bits,
        );
    } catch {
        throw new Error(t("crypto.couldnTUseYourPassphraseOn"));
    }

    const matches = await secretStorage.checkKey(decoded, keyInfo);
    if (!matches) {
        throw new Error(t("crypto.thatPassphraseDoesnTMatchThis"));
    }

    return completeUnlock(crypto, keyId, decoded);
}

/**
 * Export every room key this device holds as a passphrase-encrypted key export
 * file (utils/keyExportFile), the format Element and other clients import.
 * Returns the file's text and how many keys it holds.
 */
export async function exportRoomKeysToFile(
    passphrase: string,
): Promise<{ file: string; count: number }> {
    const crypto = getClient()?.getCrypto();
    if (!crypto) throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    const json = await crypto.exportRoomKeysAsJson();
    const count = (JSON.parse(json) as unknown[]).length;
    return { file: await encryptKeyExportFile(json, passphrase), count };
}

/**
 * Import a key export file's room keys. Throws KeyExportFileError for a bad
 * file or wrong passphrase, before anything is imported.
 */
export async function importRoomKeysFromFile(
    text: string,
    passphrase: string,
    onProgress?: (progress: RestoreProgress) => void,
): Promise<void> {
    const crypto = getClient()?.getCrypto();
    if (!crypto) throw new Error(t("crypto.encryptionIsNotReadyOnThis"));
    const json = await decryptKeyExportFile(text, passphrase);
    await crypto.importRoomKeysAsJson(
        json,
        onProgress
            ? { progressCallback: (p) => onProgress(toRestoreProgress(p)) }
            : undefined,
    );
}

/** Map the SDK's room-key import progress onto the SDK-free `RestoreProgress`. */
function toRestoreProgress(p: ImportRoomKeyProgressData): RestoreProgress {
    if (p.stage === ImportRoomKeyStage.Fetch) return { stage: "fetch" };
    return {
        stage: "load_keys",
        successes: p.successes,
        failures: p.failures,
        total: p.total,
    };
}
