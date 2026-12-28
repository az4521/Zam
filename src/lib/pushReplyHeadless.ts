// Sending a reply typed into an Android message notification with NO app
// page running (the app was swiped away, or has let go of its crypto store in
// the background). MessageActionReceiver.java starts the hidden push page in
// "reply" mode; this does what the SDK's RoomEncryptor does for one message:
// share the room key with every member's devices, encrypt, send.
//
// Part of the push page bundle (scripts/build-push-decrypt.mjs), so no app
// imports beyond small pure helpers. Like decryption, it only touches the
// crypto store while holding its Web Lock exclusively.

import {
    CollectStrategy,
    EncryptionAlgorithm,
    EncryptionSettings,
    HistoryVisibility,
    OlmMachine,
    RequestType,
    RoomId,
    UserId,
    initAsync,
} from "@matrix-org/matrix-sdk-crypto-wasm";
import { withHeadlessMachine } from "./headlessMachine";
import { getCryptoLockName } from "./utils/cryptoStore";
import { acquireExclusiveLock } from "./utils/pushDecryptLock";
import { scopedKey } from "./utils/scopedStorage";
import {
    buildNotificationReplyContent,
    type NotificationReplyTarget,
} from "./utils/notificationReply";
import {
    encryptionTargets,
    type MemberEvent,
} from "./utils/headlessReplyTargets";
import "./polyfills";

export interface HeadlessReplyParams {
    homeserverUrl: string;
    accessToken: string;
    userId: string;
    deviceId: string;
    roomId: string;
    /** The notified message, replied to; absent → a plain message. */
    eventId?: string;
    text: string;
    /** Transaction id: the same reply retried is the same event. */
    txnId: string;
    /** Where the crypto WASM is served from. */
    wasmUrl: string;
    /** Makes the homeserver requests (hostFetch.ts); plain fetch if absent. */
    fetchFn?: typeof fetch;
}

export interface HeadlessReplyResult {
    /** The sent event's id. */
    eventId: string;
}

/** Bound on each homeserver request. */
const FETCH_TIMEOUT_MS = 8000;

function trace(stage: string, err?: unknown): void {
    const detail =
        err === undefined
            ? ""
            : `: ${(err as { name?: string })?.name ?? "Error"} ${(err as { message?: string })?.message ?? String(err)}`;
    console.info(`[push-decrypt] reply: ${stage}${detail}`);
}

class HttpError extends Error {
    constructor(
        readonly status: number,
        readonly errcode: string | undefined,
        what: string,
    ) {
        super(`${what}: HTTP ${status}${errcode ? ` ${errcode}` : ""}`);
        this.name = "HttpError";
    }
}

/**
 * Send a notification reply without a running client. Null when it was not
 * sent (store busy or missing, a request failed). Never throws.
 */
export async function replyHeadless(
    params: HeadlessReplyParams,
): Promise<HeadlessReplyResult | null> {
    try {
        const text = params.text.trim();
        if (!text) return null;
        const api = makeApi(params);
        const replyTo = params.eventId
            ? await replyTarget(api, params.roomId, params.eventId)
            : null;
        const content = buildNotificationReplyContent({
            text,
            replyTo,
            ownUserId: params.userId,
            ping: readBool("settings:replyPingDefault", null, true),
        });
        const encryption = await roomEncryption(api, params.roomId);
        if (encryption === null) {
            const eventId = await api.send(
                params.roomId,
                "m.room.message",
                params.txnId,
                content,
            );
            trace("sent (room not encrypted)");
            return { eventId };
        }
        if (encryption.algorithm !== "m.megolm.v1.aes-sha2") {
            trace(`unsupported algorithm ${String(encryption.algorithm)}`);
            return null;
        }

        const locks = (globalThis.navigator as Navigator | undefined)?.locks;
        if (!locks) {
            trace("no Web Locks, giving up");
            return null;
        }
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
            () =>
                withHeadlessMachine(
                    params.userId,
                    params.deviceId,
                    trace,
                    (machine) =>
                        encryptAndSend(
                            machine,
                            api,
                            params,
                            encryption,
                            content,
                        ),
                ),
        );
    } catch (e) {
        trace("failed", e);
        return null;
    }
}

interface Api {
    get(path: string): Promise<unknown>;
    post(path: string, body: unknown): Promise<unknown>;
    put(path: string, body: unknown): Promise<unknown>;
    send(
        roomId: string,
        type: string,
        txnId: string,
        content: unknown,
    ): Promise<string>;
}

function makeApi(params: HeadlessReplyParams): Api {
    const base = params.homeserverUrl.replace(/\/+$/, "");
    const call = async (method: string, path: string, body?: unknown) => {
        const res = await (params.fetchFn ?? fetch)(
            `${base}/_matrix/client/v3${path}`,
            {
                method,
                headers: {
                    Authorization: `Bearer ${params.accessToken}`,
                    ...(body !== undefined
                        ? { "Content-Type": "application/json" }
                        : {}),
                },
                body: body !== undefined ? JSON.stringify(body) : undefined,
                signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
            },
        );
        const json = (await res.json().catch(() => ({}))) as Record<
            string,
            unknown
        >;
        if (!res.ok) {
            const errcode =
                typeof json.errcode === "string" ? json.errcode : undefined;
            // The path only: never ids or tokens in the log.
            throw new HttpError(res.status, errcode, path.split("/")[1] ?? "");
        }
        return json;
    };
    const api: Api = {
        get: (path) => call("GET", path),
        post: (path, body) => call("POST", path, body),
        put: (path, body) => call("PUT", path, body),
        send: async (roomId, type, txnId, content) => {
            const res = (await api.put(
                `/rooms/${enc(roomId)}/send/${enc(type)}/${enc(txnId)}`,
                content,
            )) as { event_id?: unknown };
            if (typeof res.event_id !== "string")
                throw new Error("send: no event_id");
            return res.event_id;
        },
    };
    return api;
}

const enc = encodeURIComponent;

/** The notified message's author and relation (both readable unencrypted). */
async function replyTarget(
    api: Api,
    roomId: string,
    eventId: string,
): Promise<NotificationReplyTarget> {
    try {
        const ev = (await api.get(
            `/rooms/${enc(roomId)}/event/${enc(eventId)}`,
        )) as { sender?: unknown; content?: Record<string, unknown> };
        return {
            eventId,
            senderId: typeof ev.sender === "string" ? ev.sender : null,
            relatesTo: ev.content?.["m.relates_to"],
        };
    } catch (e) {
        // Still a reply, just without the ping or the thread.
        trace("event fetch", e);
        return { eventId };
    }
}

/**
 * The room's m.room.encryption content, or null when the room is not
 * encrypted. Throws on anything but a clear "no such state": a reply must
 * never go out unencrypted because a request failed.
 */
async function roomEncryption(
    api: Api,
    roomId: string,
): Promise<Record<string, unknown> | null> {
    try {
        return (await api.get(
            `/rooms/${enc(roomId)}/state/m.room.encryption/`,
        )) as Record<string, unknown>;
    } catch (e) {
        if (
            e instanceof HttpError &&
            e.status === 404 &&
            e.errcode === "M_NOT_FOUND"
        )
            return null;
        throw e;
    }
}

async function encryptAndSend(
    machine: OlmMachine,
    api: Api,
    params: HeadlessReplyParams,
    encryption: Record<string, unknown>,
    content: Record<string, unknown>,
): Promise<HeadlessReplyResult> {
    const roomId = params.roomId;
    const [membersRes, visibility] = await Promise.all([
        api.get(
            `/rooms/${enc(roomId)}/members?not_membership=leave`,
        ) as Promise<{
            chunk?: MemberEvent[];
        }>,
        api
            .get(`/rooms/${enc(roomId)}/state/m.room.history_visibility/`)
            .then(
                (c) =>
                    (c as { history_visibility?: unknown }).history_visibility,
            )
            .catch(() => undefined),
    ]);
    const targets = encryptionTargets(membersRes.chunk ?? [], visibility);
    if (!targets.includes(params.userId)) targets.push(params.userId);
    // Each call takes ownership of the UserIds it is given.
    const users = () => targets.map((u) => new UserId(u));

    // Device lists: nobody synced them while the app was closed, so a member's
    // new device would be missed. Re-query everyone tracked (one request).
    await machine.updateTrackedUsers(users());
    await machine.markAllTrackedUsersAsDirty();
    await sendOutgoingRequests(machine, api);
    trace("devices queried");

    const claim = await machine.getMissingSessions(users());
    if (claim) {
        const res = await api.post("/keys/claim", JSON.parse(claim.body));
        await machine.markRequestAsSent(
            claim.id,
            claim.type,
            JSON.stringify(res),
        );
        trace("sessions claimed");
    }

    const settings = new EncryptionSettings();
    settings.algorithm = EncryptionAlgorithm.MegolmV1AesSha2;
    settings.historyVisibility = toRustVisibility(visibility);
    if (typeof encryption.rotation_period_ms === "number")
        settings.rotationPeriod = BigInt(
            Math.round(encryption.rotation_period_ms * 1000),
        );
    if (typeof encryption.rotation_period_msgs === "number")
        settings.rotationPeriodMessages = BigInt(
            Math.round(encryption.rotation_period_msgs),
        );
    // The account's settings, as the app applies them (crypto.ts):
    // excludeInsecureDevices → identity-based sharing; sendToVerifiedOnly →
    // only trusted devices.
    settings.sharingStrategy = readBool(
        "settings:excludeInsecureDevices",
        params.userId,
        false,
    )
        ? CollectStrategy.identityBasedStrategy()
        : CollectStrategy.deviceBasedStrategy(
              readBool("settings:sendToVerifiedOnly", params.userId, false),
              false,
          );

    const shares = await machine.shareRoomKey(
        new RoomId(roomId),
        users(),
        settings,
    );
    for (const req of shares) {
        const res = await api.put(
            `/sendToDevice/${enc(req.event_type)}/${enc(req.txn_id)}`,
            JSON.parse(req.body),
        );
        await machine.markRequestAsSent(req.id, req.type, JSON.stringify(res));
    }
    trace(`room key shared (${shares.length})`);

    const encrypted = JSON.parse(
        await machine.encryptRoomEvent(
            new RoomId(roomId),
            "m.room.message",
            JSON.stringify(content),
        ),
    ) as Record<string, unknown>;
    // A relation stays in the clear, so servers can aggregate threads.
    if (content["m.relates_to"] && !encrypted["m.relates_to"])
        encrypted["m.relates_to"] = content["m.relates_to"];
    const eventId = await api.send(
        roomId,
        "m.room.encrypted",
        params.txnId,
        encrypted,
    );
    trace("sent");
    return { eventId };
}

/**
 * Send what the machine queued that this send depends on: device-list
 * queries, key claims, to-device messages. Uploads and backups are left for
 * the app's next start.
 */
async function sendOutgoingRequests(
    machine: OlmMachine,
    api: Api,
): Promise<void> {
    const reqs = await machine.outgoingRequests();
    for (const req of reqs) {
        if (!req.id) continue;
        let res: unknown;
        if (req.type === RequestType.KeysQuery) {
            res = await api.post("/keys/query", JSON.parse(req.body));
        } else if (req.type === RequestType.KeysClaim) {
            res = await api.post("/keys/claim", JSON.parse(req.body));
        } else if (req.type === RequestType.ToDevice) {
            const td = req as { event_type: string; txn_id: string };
            res = await api.put(
                `/sendToDevice/${enc(td.event_type)}/${enc(td.txn_id)}`,
                JSON.parse(req.body),
            );
        } else {
            continue;
        }
        await machine.markRequestAsSent(req.id, req.type, JSON.stringify(res));
    }
}

function toRustVisibility(v: unknown): HistoryVisibility {
    switch (v) {
        case "invited":
            return HistoryVisibility.Invited;
        case "joined":
            return HistoryVisibility.Joined;
        case "world_readable":
            return HistoryVisibility.WorldReadable;
        default:
            return HistoryVisibility.Shared;
    }
}

/** A boolean setting as settings.svelte.ts stores it (account-scoped when userId). */
function readBool(
    key: string,
    userId: string | null,
    fallback: boolean,
): boolean {
    try {
        const raw = localStorage.getItem(userId ? scopedKey(key, userId) : key);
        return raw === null ? fallback : raw === "true";
    } catch {
        return fallback;
    }
}
