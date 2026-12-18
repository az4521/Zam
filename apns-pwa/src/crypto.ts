import {
    BackupDecryptionKey,
    DeviceId,
    DeviceLists,
    OlmMachine,
    RequestType,
    Sas,
    UserId,
    VerificationMethod,
    VerificationRequestPhase,
    initAsync,
    type KeysBackupRequest,
    type KeysClaimRequest,
    type KeysQueryRequest,
    type KeysUploadRequest,
    type OutgoingVerificationRequest,
    type RoomMessageRequest,
    type SignatureUploadRequest,
    type ToDeviceRequest,
} from "@matrix-org/matrix-sdk-crypto-wasm";
import { getPwaCryptoStoreName, withExclusiveCryptoLock } from "./cryptoStore";
import { unlockSecretStorage } from "./ssss";
import type {
    CryptoStatusResult,
    MxFetchFn,
    PwaAccountRecord,
    SasVerificationCallbacks,
    SasVerificationController,
} from "./types";

const WASM_URL = "./matrix_sdk_crypto_wasm_bg.wasm";
const LOCK_TIMEOUT_MS = 25000;

const TO_DEVICE_SYNC_FILTER = JSON.stringify({
    room: { rooms: [] },
    presence: { types: [] },
    account_data: { types: [] },
});

let wasmInitPromise: Promise<void> | null = null;

export async function ensureWasmLoaded(wasmUrl = WASM_URL): Promise<void> {
    if (!wasmInitPromise) {
        wasmInitPromise = initAsync(wasmUrl).catch((err) => {
            wasmInitPromise = null;
            throw err;
        });
    }
    await wasmInitPromise;
}

function stripBase64Padding(value: string | null | undefined): string | null {
    if (!value) return null;
    const trimmed = value.trim().replace(/=+$/, "");
    return trimmed || null;
}

async function mxJson(
    mxFetch: MxFetchFn,
    path: string,
    method: "GET" | "POST" | "PUT",
    body?: string,
): Promise<string> {
    const res = await mxFetch(path, {
        method,
        headers:
            body !== undefined
                ? { "Content-Type": "application/json" }
                : undefined,
        body,
    });
    const text = await res.text();
    if (!res.ok) {
        throw new Error(
            `Matrix ${method} ${path} failed (${res.status}): ${text.slice(0, 200)}`,
        );
    }
    return text || "{}";
}

type AnyOutgoingRequest =
    | KeysUploadRequest
    | KeysQueryRequest
    | KeysClaimRequest
    | ToDeviceRequest
    | SignatureUploadRequest
    | RoomMessageRequest
    | KeysBackupRequest;

export async function sendOutgoingRequest(
    mxFetch: MxFetchFn,
    machine: OlmMachine,
    req: AnyOutgoingRequest | OutgoingVerificationRequest,
): Promise<void> {
    const reqType = req.type;
    if (reqType === RequestType.KeysUpload) {
        const r = req as KeysUploadRequest;
        const respText = await mxJson(
            mxFetch,
            "/_matrix/client/v3/keys/upload",
            "POST",
            r.body,
        );
        await machine.markRequestAsSent(r.id, RequestType.KeysUpload, respText);
        return;
    }
    if (reqType === RequestType.KeysQuery) {
        const r = req as KeysQueryRequest;
        const respText = await mxJson(
            mxFetch,
            "/_matrix/client/v3/keys/query",
            "POST",
            r.body,
        );
        await machine.markRequestAsSent(r.id, RequestType.KeysQuery, respText);
        return;
    }
    if (reqType === RequestType.KeysClaim) {
        const r = req as KeysClaimRequest;
        const respText = await mxJson(
            mxFetch,
            "/_matrix/client/v3/keys/claim",
            "POST",
            r.body,
        );
        await machine.markRequestAsSent(r.id, RequestType.KeysClaim, respText);
        return;
    }
    if (reqType === RequestType.ToDevice) {
        const r = req as ToDeviceRequest;
        const path = `/_matrix/client/v3/sendToDevice/${encodeURIComponent(r.event_type)}/${encodeURIComponent(r.txn_id)}`;
        const respText = await mxJson(mxFetch, path, "PUT", r.body);
        await machine.markRequestAsSent(r.id, RequestType.ToDevice, respText);
        return;
    }
    if (reqType === RequestType.SignatureUpload) {
        const r = req as SignatureUploadRequest;
        const respText = await mxJson(
            mxFetch,
            "/_matrix/client/v3/keys/signatures/upload",
            "POST",
            r.body,
        );
        if (r.id) {
            await machine.markRequestAsSent(
                r.id,
                RequestType.SignatureUpload,
                respText,
            );
        }
        return;
    }
    if (reqType === RequestType.RoomMessage) {
        const r = req as RoomMessageRequest;
        const path = `/_matrix/client/v3/rooms/${encodeURIComponent(r.room_id)}/send/${encodeURIComponent(r.event_type)}/${encodeURIComponent(r.txn_id)}`;
        const respText = await mxJson(mxFetch, path, "PUT", r.body);
        await machine.markRequestAsSent(
            r.id,
            RequestType.RoomMessage,
            respText,
        );
        return;
    }
    // KeysBackup is not needed for a push companion device.
}

export async function drainOutgoingRequests(
    mxFetch: MxFetchFn,
    machine: OlmMachine,
    maxRounds = 6,
): Promise<void> {
    for (let round = 0; round < maxRounds; round++) {
        const requests = await machine.outgoingRequests();
        if (!requests.length) break;
        for (const req of requests) {
            await sendOutgoingRequest(mxFetch, machine, req);
        }
    }
}

async function queryOwnKeys(
    mxFetch: MxFetchFn,
    machine: OlmMachine,
    userId: string,
): Promise<void> {
    const req = machine.queryKeysForUsers([new UserId(userId)]);
    await sendOutgoingRequest(mxFetch, machine, req);
}

export async function trySaveBackupKey(
    mxFetch: MxFetchFn,
    machine: OlmMachine,
    backupSecretB64: string,
): Promise<{ saved: boolean; version: string | null }> {
    const trimmed = backupSecretB64.trim();
    if (!trimmed) return { saved: false, version: null };

    const res = await mxFetch("/_matrix/client/v3/room_keys/version");
    if (!res.ok) {
        return { saved: false, version: null };
    }
    const versionInfo = (await res.json()) as {
        version?: string;
        algorithm?: string;
        auth_data?: { public_key?: string };
    };
    const version = versionInfo?.version;
    const pubKey = versionInfo?.auth_data?.public_key;
    if (!version || typeof pubKey !== "string" || !pubKey) {
        return { saved: false, version: null };
    }

    const decKey = BackupDecryptionKey.fromBase64(trimmed);
    const derivedPub = decKey.megolmV1PublicKey.publicKeyBase64;
    if (stripBase64Padding(derivedPub) !== stripBase64Padding(pubKey)) {
        throw new Error("Backup decryption key does not match server backup.");
    }

    await machine.saveBackupDecryptionKey(decKey, version);
    await machine.enableBackupV1(pubKey, version);
    return { saved: true, version };
}

async function readMachineStatus(
    machine: OlmMachine,
    userId: string,
): Promise<CryptoStatusResult> {
    const identity = await machine.getIdentity(new UserId(userId));
    const verified = identity ? await identity.trustsOurOwnDevice() : false;
    const bk = await machine.getBackupKeys();
    const hasBackupKey = Boolean(bk.backupVersion && bk.decryptionKey);
    return {
        initialized: true,
        verified,
        hasBackupKey,
        backupVersion: bk.backupVersion ?? null,
    };
}

export async function initAccountCrypto(
    account: PwaAccountRecord,
    mxFetch: MxFetchFn,
): Promise<CryptoStatusResult> {
    await ensureWasmLoaded();
    const storeName = getPwaCryptoStoreName(account.userId, account.deviceId);
    const result = await withExclusiveCryptoLock(
        account.userId,
        account.deviceId,
        LOCK_TIMEOUT_MS,
        async () => {
            const machine = await OlmMachine.initialize(
                new UserId(account.userId),
                new DeviceId(account.deviceId),
                storeName,
            );
            try {
                await drainOutgoingRequests(mxFetch, machine);
                await queryOwnKeys(mxFetch, machine, account.userId);
                await drainOutgoingRequests(mxFetch, machine);
                return await readMachineStatus(machine, account.userId);
            } finally {
                try {
                    machine.close();
                } catch {
                    // already closed
                }
            }
        },
    );
    if (!result) {
        throw new Error("Crypto store is busy. Please try again.");
    }
    return result;
}

export async function verifyWithRecovery(
    account: PwaAccountRecord,
    mxFetch: MxFetchFn,
    input: { recoveryKey?: string; passphrase?: string },
): Promise<CryptoStatusResult> {
    await ensureWasmLoaded();
    const secrets = await unlockSecretStorage(mxFetch, account.userId, input);
    if (
        !secrets.masterKey &&
        !secrets.selfSigningKey &&
        !secrets.userSigningKey &&
        !secrets.backupKey
    ) {
        throw new Error(
            "No cross-signing or backup secrets were found in secret storage.",
        );
    }

    const storeName = getPwaCryptoStoreName(account.userId, account.deviceId);
    const result = await withExclusiveCryptoLock(
        account.userId,
        account.deviceId,
        LOCK_TIMEOUT_MS,
        async () => {
            const machine = await OlmMachine.initialize(
                new UserId(account.userId),
                new DeviceId(account.deviceId),
                storeName,
            );
            try {
                await drainOutgoingRequests(mxFetch, machine);
                await queryOwnKeys(mxFetch, machine, account.userId);

                if (
                    secrets.masterKey ||
                    secrets.selfSigningKey ||
                    secrets.userSigningKey
                ) {
                    await machine.importCrossSigningKeys(
                        stripBase64Padding(secrets.masterKey),
                        stripBase64Padding(secrets.selfSigningKey),
                        stripBase64Padding(secrets.userSigningKey),
                    );
                }

                await queryOwnKeys(mxFetch, machine, account.userId);

                const ownIdentity = await machine.getIdentity(
                    new UserId(account.userId),
                );
                if (ownIdentity) {
                    try {
                        const idSig = await ownIdentity.verify();
                        await sendOutgoingRequest(mxFetch, machine, idSig);
                    } catch {
                        // Own identity may already be verified or missing master key
                    }
                }

                const ownDevice = await machine.getDevice(
                    new UserId(account.userId),
                    new DeviceId(account.deviceId),
                );
                if (ownDevice) {
                    const devSig = await ownDevice.verify();
                    await sendOutgoingRequest(mxFetch, machine, devSig);
                }

                await drainOutgoingRequests(mxFetch, machine);

                if (secrets.backupKey) {
                    await trySaveBackupKey(mxFetch, machine, secrets.backupKey);
                }

                await queryOwnKeys(mxFetch, machine, account.userId);
                return await readMachineStatus(machine, account.userId);
            } finally {
                try {
                    machine.close();
                } catch {
                    // already closed
                }
            }
        },
    );
    if (!result) {
        throw new Error("Crypto store is busy. Please try again.");
    }
    return result;
}

async function syncToDeviceOnce(
    mxFetch: MxFetchFn,
    machine: OlmMachine,
    since: string | null,
    timeoutMs: number,
    signal: AbortSignal,
): Promise<string | null> {
    const params = new URLSearchParams({
        timeout: String(timeoutMs),
        set_presence: "offline",
        filter: TO_DEVICE_SYNC_FILTER,
    });
    if (since) {
        params.set("since", since);
    }
    const res = await mxFetch(`/_matrix/client/v3/sync?${params.toString()}`, {
        signal,
    });
    if (!res.ok) {
        throw new Error(`Sync failed (${res.status})`);
    }
    const syncJson = (await res.json()) as {
        next_batch?: string;
        to_device?: { events?: unknown[] };
        device_lists?: { changed?: string[]; left?: string[] };
        device_one_time_keys_count?: Record<string, number>;
        device_unused_fallback_key_types?: string[];
    };

    const changed = (syncJson.device_lists?.changed ?? []).map(
        (u) => new UserId(u),
    );
    const left = (syncJson.device_lists?.left ?? []).map((u) => new UserId(u));
    const deviceLists = new DeviceLists(changed, left);
    const otkCounts = new Map<string, number>(
        Object.entries(syncJson.device_one_time_keys_count ?? {}),
    );
    const fallbackTypes = syncJson.device_unused_fallback_key_types
        ? new Set(syncJson.device_unused_fallback_key_types)
        : undefined;

    await machine.receiveSyncChanges(
        JSON.stringify(syncJson.to_device?.events ?? []),
        deviceLists,
        otkCounts,
        fallbackTypes,
    );

    return typeof syncJson.next_batch === "string"
        ? syncJson.next_batch
        : since;
}

export async function startSasVerification(
    account: PwaAccountRecord,
    mxFetch: MxFetchFn,
    callbacks: SasVerificationCallbacks,
): Promise<SasVerificationController> {
    await ensureWasmLoaded();
    const storeName = getPwaCryptoStoreName(account.userId, account.deviceId);
    const abortController = new AbortController();

    let activeMachine: OlmMachine | null = null;
    let activeSas: Sas | null = null;
    let activeRequest: ReturnType<OlmMachine["getVerificationRequest"]> | null =
        null;
    let cancelledByUser = false;

    const confirm = async () => {
        if (!activeMachine || !activeSas) {
            throw new Error("Verification emojis are not ready yet.");
        }
        callbacks.onStage("Confirming match and receiving encryption keys...");
        const reqs = await activeSas.confirm();
        for (const r of reqs) {
            await sendOutgoingRequest(mxFetch, activeMachine, r);
        }
        await drainOutgoingRequests(mxFetch, activeMachine);
    };

    const cancel = async () => {
        cancelledByUser = true;
        abortController.abort();
        if (activeMachine) {
            try {
                const req =
                    activeSas?.cancel() ?? activeRequest?.cancel() ?? null;
                if (req) {
                    await sendOutgoingRequest(mxFetch, activeMachine, req);
                }
            } catch {
                // best effort
            }
        }
    };

    void withExclusiveCryptoLock(
        account.userId,
        account.deviceId,
        180000,
        async () => {
            const machine = await OlmMachine.initialize(
                new UserId(account.userId),
                new DeviceId(account.deviceId),
                storeName,
            );
            activeMachine = machine;

            let receivedBackupSecret: string | null = null;
            machine.registerReceiveSecretCallback(async (name, value) => {
                if (name === "m.megolm_backup.v1" && value) {
                    receivedBackupSecret = value;
                }
            });

            try {
                callbacks.onStage("Preparing encryption keys...");
                await drainOutgoingRequests(mxFetch, machine);
                await queryOwnKeys(mxFetch, machine, account.userId);

                let since = await syncToDeviceOnce(
                    mxFetch,
                    machine,
                    null,
                    0,
                    abortController.signal,
                );
                await drainOutgoingRequests(mxFetch, machine);
                await queryOwnKeys(mxFetch, machine, account.userId);

                const ownIdentity = await machine.getIdentity(
                    new UserId(account.userId),
                );
                if (!ownIdentity) {
                    throw new Error(
                        "Cross-signing is not initialized on this account. Set up encryption in Zam first, or use a Recovery Key.",
                    );
                }

                callbacks.onStage(
                    "Sending verification request to your other Zam devices...",
                );
                const [verReq, outReq] = await ownIdentity.requestVerification([
                    VerificationMethod.SasV1,
                ]);
                activeRequest = verReq;
                await sendOutgoingRequest(mxFetch, machine, outReq);
                await drainOutgoingRequests(mxFetch, machine);
                callbacks.onStage(
                    "Verification request sent! Open Zam on another device and accept the verification prompt.",
                );

                let sasStarted = false;
                let emojisPresented = false;
                let doneAt: number | null = null;
                let secretsRequested = false;

                while (!abortController.signal.aborted) {
                    const phase = verReq.phase();
                    if (
                        verReq.isCancelled() ||
                        phase === VerificationRequestPhase.Cancelled
                    ) {
                        const info = verReq.cancelInfo();
                        throw new Error(
                            info?.reason
                                ? `Verification cancelled: ${info.reason}`
                                : "Verification was cancelled on the other device.",
                        );
                    }

                    if (
                        phase === VerificationRequestPhase.Ready &&
                        !sasStarted
                    ) {
                        sasStarted = true;
                        callbacks.onStage("Starting emoji comparison...");
                        const started = await verReq.startSas();
                        if (started) {
                            const [sasObj, sasOut] = started;
                            activeSas = sasObj;
                            await sendOutgoingRequest(mxFetch, machine, sasOut);
                            await drainOutgoingRequests(mxFetch, machine);
                        }
                    }

                    if (phase === VerificationRequestPhase.Transitioned) {
                        const ver = verReq.getVerification();
                        if (ver instanceof Sas) {
                            activeSas = ver;
                            if (ver.isCancelled()) {
                                const info = ver.cancelInfo();
                                throw new Error(
                                    info?.reason
                                        ? `Verification cancelled: ${info.reason}`
                                        : "Emoji verification was cancelled.",
                                );
                            }
                            if (!ver.hasBeenAccepted() && !ver.weStarted()) {
                                const acceptReq = ver.accept();
                                if (acceptReq) {
                                    await sendOutgoingRequest(
                                        mxFetch,
                                        machine,
                                        acceptReq,
                                    );
                                }
                            }
                            if (ver.canBePresented() && !emojisPresented) {
                                const emojis = ver.emoji();
                                if (emojis && emojis.length > 0) {
                                    emojisPresented = true;
                                    callbacks.onStage(
                                        "Confirm these emojis match your other device.",
                                    );
                                    callbacks.onEmojis(
                                        emojis.map((e) => ({
                                            symbol: e.symbol,
                                            description: e.description,
                                        })),
                                    );
                                }
                            }
                        }
                    }

                    const finished =
                        phase === VerificationRequestPhase.Done ||
                        Boolean(activeSas?.isDone());

                    if (finished) {
                        if (doneAt === null) {
                            doneAt = Date.now();
                            callbacks.onStage(
                                "Verified! Syncing backup keys...",
                            );
                        }
                        await drainOutgoingRequests(mxFetch, machine);
                        if (!secretsRequested) {
                            secretsRequested = true;
                            await machine.requestMissingSecretsIfNeeded();
                            await drainOutgoingRequests(mxFetch, machine);
                        }

                        // Check inbox / callback for backup key
                        if (!receivedBackupSecret) {
                            const inbox =
                                await machine.getSecretsFromInbox(
                                    "m.megolm_backup.v1",
                                );
                            for (const val of inbox) {
                                if (val) {
                                    receivedBackupSecret = val;
                                    break;
                                }
                            }
                        }

                        if (receivedBackupSecret) {
                            await trySaveBackupKey(
                                mxFetch,
                                machine,
                                receivedBackupSecret,
                            ).catch(() => {});
                            await machine
                                .deleteSecretsFromInbox("m.megolm_backup.v1")
                                .catch(() => {});
                        }

                        await queryOwnKeys(mxFetch, machine, account.userId);
                        const status = await readMachineStatus(
                            machine,
                            account.userId,
                        );
                        if (
                            (status.verified && status.hasBackupKey) ||
                            Date.now() - doneAt > 10000
                        ) {
                            callbacks.onDone(status);
                            return;
                        }
                    }

                    since = await syncToDeviceOnce(
                        mxFetch,
                        machine,
                        since,
                        finished ? 2500 : 10000,
                        abortController.signal,
                    );
                    await drainOutgoingRequests(mxFetch, machine);
                }
            } catch (err) {
                if (!cancelledByUser) {
                    const msg =
                        err instanceof Error ? err.message : String(err);
                    callbacks.onError(msg);
                }
            } finally {
                activeSas = null;
                activeRequest = null;
                activeMachine = null;
                try {
                    machine.close();
                } catch {
                    // already closed
                }
            }
        },
    ).catch((err) => {
        if (!cancelledByUser) {
            const msg = err instanceof Error ? err.message : String(err);
            callbacks.onError(msg);
        }
    });

    return { confirm, cancel };
}
