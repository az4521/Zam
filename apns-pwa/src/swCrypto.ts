import {
    DecryptionSettings,
    DeviceId,
    DeviceLists,
    OlmMachine,
    RequestType,
    RoomId,
    StoreHandle,
    TrustRequirement,
    UserId,
    initAsync,
    type KeysUploadRequest,
} from "@matrix-org/matrix-sdk-crypto-wasm";
import {
    getPwaCryptoStoreName,
    pwaCryptoStoreExists,
    withExclusiveCryptoLock,
} from "./cryptoStore";

export interface SwDecryptParams {
    homeserverUrl: string;
    accessToken: string;
    userId: string;
    deviceId: string;
    roomId: string;
    event: Record<string, unknown>;
    wasmUrl: string;
}

export interface SwDecryptResult {
    type: string;
    content: Record<string, unknown>;
}

const TO_DEVICE_MSC4186_TIMEOUT_MS = 4000;
const TO_DEVICE_CLASSIC_TIMEOUT_MS = 5000;
const TO_DEVICE_RETRY_DELAY_MS = 1200;
const BACKUP_KEY_FETCH_TIMEOUT_MS = 2500;
const LOCK_TIMEOUT_MS = 2500;

const TO_DEVICE_ONLY_FILTER = JSON.stringify({
    room: { rooms: [] },
    presence: { types: [] },
    account_data: { types: [] },
});

function withTimeout(ms: number): AbortSignal | undefined {
    if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
        return AbortSignal.timeout(ms);
    }
    if (typeof AbortController !== "undefined") {
        const c = new AbortController();
        setTimeout(() => c.abort(), ms);
        return c.signal;
    }
    return undefined;
}

export async function decryptPushEvent(
    params: SwDecryptParams,
): Promise<SwDecryptResult | null> {
    try {
        if (!params.userId || !params.deviceId || !params.roomId) return null;
        const storeName = getPwaCryptoStoreName(params.userId, params.deviceId);
        if (!(await pwaCryptoStoreExists(storeName))) {
            return null;
        }
        await initAsync(params.wasmUrl);
        return await withExclusiveCryptoLock(
            params.userId,
            params.deviceId,
            LOCK_TIMEOUT_MS,
            async () => {
                const store = await StoreHandle.open(storeName, undefined);
                let machine: OlmMachine | null = null;
                try {
                    machine = await OlmMachine.initFromStore(
                        new UserId(params.userId),
                        new DeviceId(params.deviceId),
                        store,
                    );
                    return await decryptWithMachine(machine, params);
                } finally {
                    try {
                        machine?.close();
                    } catch {
                        // already closed
                    }
                    try {
                        store.free();
                    } catch {
                        // already freed
                    }
                }
            },
        );
    } catch {
        return null;
    }
}

async function decryptWithMachine(
    machine: OlmMachine,
    params: SwDecryptParams,
): Promise<SwDecryptResult | null> {
    const first = await tryDecrypt(machine, params);
    if (first) return first;

    await receivePendingToDevice(machine, params);
    const second = await tryDecrypt(machine, params);
    if (second) return second;

    await new Promise((resolve) =>
        setTimeout(resolve, TO_DEVICE_RETRY_DELAY_MS),
    );
    await receivePendingToDevice(machine, params);
    const third = await tryDecrypt(machine, params);
    if (third) return third;

    if (await tryImportFromBackup(machine, params)) {
        const fourth = await tryDecrypt(machine, params);
        if (fourth) return fourth;
    }
    return null;
}

async function tryDecrypt(
    machine: OlmMachine,
    params: SwDecryptParams,
): Promise<SwDecryptResult | null> {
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
        ) {
            return null;
        }
        return {
            type: clear.type,
            content: clear.content as Record<string, unknown>,
        };
    } catch {
        return null;
    }
}

async function uploadReplenishedKeys(
    machine: OlmMachine,
    params: SwDecryptParams,
): Promise<void> {
    try {
        const base = params.homeserverUrl.replace(/\/+$/, "");
        const reqs = await machine.outgoingRequests();
        for (const req of reqs) {
            if (req.type !== RequestType.KeysUpload) continue;
            const r = req as KeysUploadRequest;
            const res = await fetch(`${base}/_matrix/client/v3/keys/upload`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${params.accessToken}`,
                    "Content-Type": "application/json",
                },
                body: r.body,
                signal: withTimeout(3000),
            });
            if (res.ok) {
                const text = await res.text();
                await machine.markRequestAsSent(
                    r.id,
                    RequestType.KeysUpload,
                    text || "{}",
                );
            }
        }
    } catch {
        // best-effort OTK replenishment
    }
}

async function receivePendingToDevice(
    machine: OlmMachine,
    params: SwDecryptParams,
): Promise<boolean> {
    const base = params.homeserverUrl.replace(/\/+$/, "");
    let events: unknown[] | null = null;
    let otkCounts = new Map<string, number>();

    try {
        const mscRes = await fetch(
            `${base}/_matrix/client/unstable/org.matrix.simplified_msc3575/sync?timeout=0`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${params.accessToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    conn_id: "zam-apns-todevice",
                    extensions: { to_device: { enabled: true } },
                }),
                signal: withTimeout(TO_DEVICE_MSC4186_TIMEOUT_MS),
            },
        );
        if (mscRes.ok) {
            const sync = (await mscRes.json()) as {
                extensions?: { to_device?: { events?: unknown[] } };
            };
            events = sync.extensions?.to_device?.events ?? [];
        }
    } catch {
        // fall back to classic sync
    }

    if (events === null) {
        try {
            const url =
                `${base}/_matrix/client/v3/sync?timeout=0&set_presence=offline` +
                `&filter=${encodeURIComponent(TO_DEVICE_ONLY_FILTER)}`;
            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${params.accessToken}` },
                signal: withTimeout(TO_DEVICE_CLASSIC_TIMEOUT_MS),
            });
            if (!res.ok) return false;
            const sync = (await res.json()) as {
                to_device?: { events?: unknown[] };
                device_one_time_keys_count?: Record<string, number>;
            };
            events = sync.to_device?.events ?? [];
            if (sync.device_one_time_keys_count) {
                otkCounts = new Map(
                    Object.entries(sync.device_one_time_keys_count),
                );
            }
        } catch {
            return false;
        }
    }

    if (!events.length) return false;
    await machine.receiveSyncChangesMsc4186(
        JSON.stringify(events),
        new DeviceLists(),
        otkCounts,
        undefined,
    );
    await uploadReplenishedKeys(machine, params);
    return true;
}

async function tryImportFromBackup(
    machine: OlmMachine,
    params: SwDecryptParams,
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
        const res = await fetch(url, {
            headers: { Authorization: `Bearer ${params.accessToken}` },
            signal: withTimeout(BACKUP_KEY_FETCH_TIMEOUT_MS),
        });
        if (!res.ok) return false;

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
        return true;
    } catch {
        return false;
    }
}
