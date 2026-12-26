// Getting back a room key that never arrived, from the session that made it.
//
// A sender shares each room key (megolm session) with every recipient session
// once, when it creates it, and then keeps using it for up to a week or 100
// messages. If that one share is lost (the recipient's encryption wasn't
// running when it arrived, say), the recipient can't read anything that
// sender session sends until the key rotates. The SDK's own key requests
// can't help: matrix-js-sdk turns them off, they only ever go to the
// requester's own sessions, and rust-crypto only accepts forwarded keys from
// the user's own verified sessions.
//
// So Zam sessions ask each other directly, over Olm-encrypted to-device
// messages:
//   - a session that can't find the key for a message waits a moment (the
//     key often lands just after the message), then asks the sender's
//     sessions for that session id;
//   - the sender session that created that key re-sends it, if it shared the
//     key with that user when it made it (utils/roomKeyRecipients) and the
//     requester is still in the room (see answerRefusal);
//   - the requester imports it, but only if it asked for that session and the
//     key came from the very device that created it (see responseRefusal),
//     which is what an original m.room_key share proves too.
//
// A session that is still being verified is where this matters most: senders
// that only share with verified sessions withhold the key, and the SDK's
// one-shot backup lookup runs before our other sessions have backed the key
// up. So once this session turns verified, or gets the backup key, failed
// messages are retried and each missing session is asked about once more.
// requestRoomKeys is the manual version, for a "request keys" button.

import { ClientEvent, MatrixEventEvent } from "matrix-js-sdk";
import type { MatrixClient, MatrixEvent, Room } from "matrix-js-sdk";
import { CryptoEvent } from "matrix-js-sdk/lib/crypto-api";
import type {
    CryptoApi,
    DeviceVerificationStatus,
} from "matrix-js-sdk/lib/crypto-api";
import { isUserBlocked } from "$lib/stores/ignoredUsers.svelte";
import { readScoped } from "$lib/utils/scopedStorage";
import {
    loadRoomKeyRecipients,
    megolmMessageIndex,
    saveRoomKeyRecipients,
    type RoomKeyRecipients,
} from "$lib/utils/roomKeyRecipients";

export const KEY_REQUEST_TYPE = "moe.crafty.room_key_request";
export const KEY_RESPONSE_TYPE = "moe.crafty.room_key";

/** A room key as exported by the crypto store. */
type ExportedRoomKey = Parameters<CryptoApi["importRoomKeys"]>[0][number];

/** What ClientEvent.ReceivedToDeviceMessage hands us. */
export interface ReceivedToDevice {
    message: {
        type: string;
        content: Record<string, unknown>;
    };
    encryptionInfo: {
        sender: string;
        senderDevice?: string;
        senderCurve25519KeyBase64: string;
    } | null;
}

/** How long a missing key gets to arrive on its own before we ask. */
export const REQUEST_DELAY_MS = 10_000;
/** How long before the same session is asked about again. */
export const REQUEST_RETRY_MS = 60 * 60_000;
/** Requests (or answers) per minute, so a long scroll can't flood anyone. */
export const PER_MINUTE_LIMIT = 20;

/**
 * When failed messages are retried after this session turns verified or gets
 * the backup key: soon, and again once our other sessions have had time to
 * back up keys they only just received.
 */
export const RETRY_AFTER_TRUST_MS = [5_000, 2 * 60_000];

// Failures a re-share (or a backup download) can fix. A key withheld for an
// unverified device is one: the sender may share it once we are verified. A
// plain withhold (we're blocked) or a sender-trust refusal is not.
const MISSING_KEY_CODES = new Set([
    "MEGOLM_UNKNOWN_INBOUND_SESSION_ID",
    "OLM_UNKNOWN_MESSAGE_INDEX",
    "MEGOLM_KEY_WITHHELD_FOR_UNVERIFIED_DEVICE",
]);
// Also worth a manual try: messages from before this session existed, which
// only the backup or the sender can supply.
const MANUAL_CODES = new Set([
    ...MISSING_KEY_CODES,
    "HISTORICAL_MESSAGE_NO_KEY_BACKUP",
    "HISTORICAL_MESSAGE_BACKUP_UNCONFIGURED",
    "HISTORICAL_MESSAGE_WORKING_BACKUP",
]);

/** Whether our encryption settings allow sending secrets to this device. */
export function deviceAllowed(
    crypto: CryptoApi,
    ownUserId: string,
    status: DeviceVerificationStatus | null,
): boolean {
    if (!status) return false;
    if (crypto.globalBlacklistUnverifiedDevices && !status.isVerified())
        return false;
    const excludeInsecure =
        readScoped("settings:excludeInsecureDevices", ownUserId) === "true";
    return !excludeInsecure || status.signedByOwner;
}

/** Whether a decryption failure is one a re-share can fix. */
export function isMissingRoomKey(event: MatrixEvent): boolean {
    return (
        event.isDecryptionFailure() &&
        MISSING_KEY_CODES.has(event.decryptionFailureReason ?? "")
    );
}

/** Whether to offer a manual "request keys" for a failed message. */
export function canRequestRoomKeys(reason: string | null | undefined): boolean {
    return MANUAL_CODES.has(reason ?? "");
}

let manualRequest: ((event: MatrixEvent) => Promise<void>) | null = null;

/**
 * Try a failed message again now: retry decryption (which re-checks the key
 * backup) and, if the key is still missing, ask the sender's sessions for it
 * even if we asked recently. Resolves once the request is sent; the message
 * unlocks on its own if an answer comes.
 */
export function requestRoomKeys(event: MatrixEvent): Promise<void> {
    return manualRequest?.(event) ?? Promise.resolve();
}

/** The user ids a message sent to `room` now is for. Null when unknown. */
export async function keyRecipients(room: Room): Promise<string[] | null> {
    try {
        const members = await room.getEncryptionTargetMembers();
        return members.map((m) => m.userId);
    } catch (err) {
        console.warn("[key-backfill] couldn't read a room's recipients", err);
        return null;
    }
}

/**
 * Remember who a new key of ours goes to. Called after `event` was encrypted,
 * with the keyRecipients read before that; only the first message of a key
 * counts, since the room can have gained members by the later ones. Never
 * throws.
 */
export async function recordKeyRecipients(
    ownUserId: string,
    event: MatrixEvent,
    roomId: string,
    recipients: Promise<string[] | null>,
): Promise<void> {
    try {
        const { session_id, ciphertext } = event.getWireContent();
        if (typeof session_id !== "string") return;
        if (megolmMessageIndex(ciphertext) !== 0) return;
        const at = Date.now();
        const users = await recipients;
        if (!users) return;
        await saveRoomKeyRecipients(ownUserId, session_id, {
            roomId,
            at,
            users,
        });
    } catch (err) {
        console.warn("[key-backfill] couldn't record a key's recipients", err);
    }
}

/**
 * Whether the device asking was meant to have the key from its first message.
 * Our own verified sessions always are. Anyone else had to be a recipient when
 * the key was made, on a device we knew then or one its owner has signed since.
 */
export function keyWasForDevice(input: {
    ownVerifiedDevice: boolean;
    roomId: string;
    requester: string;
    record: RoomKeyRecipients | null;
    /** When this session first saw the device (ms), if it knows it. */
    deviceFirstSeen: number | null;
    /** Signed by its owner, whose identity has not changed unnoticed. */
    signedByOwner: boolean;
}): boolean {
    if (input.ownVerifiedDevice) return true;
    const { record, deviceFirstSeen } = input;
    if (!record || record.roomId !== input.roomId) return false;
    if (!record.users.includes(input.requester)) return false;
    return (
        input.signedByOwner ||
        (deviceFirstSeen !== null && deviceFirstSeen <= record.at)
    );
}

/**
 * Why we won't re-send one of our room keys to the device asking, or null to
 * send it. The export starts at the key's first message, so the key must have
 * been for that device from the start (keyWasForDevice).
 */
export function answerRefusal(input: {
    /** The request arrived Olm-encrypted from a device we know. */
    fromKnownDevice: boolean;
    requesterBlocked: boolean;
    requesterJoined: boolean;
    historyVisibility: string | null;
    /** We created this key ourselves (it isn't one we received). */
    ownKey: boolean;
    /** The key was meant for that device when it was made. */
    wasRecipient: boolean;
    /** The requesting device passes our "who gets keys" settings. */
    deviceAllowed: boolean;
}): string | null {
    if (!input.fromKnownDevice) return "not from a known device";
    if (input.requesterBlocked) return "requester is blocked";
    if (!input.requesterJoined) return "requester is not in the room";
    if (
        input.historyVisibility !== "shared" &&
        input.historyVisibility !== "world_readable"
    )
        return `history visibility is ${input.historyVisibility}`;
    if (!input.ownKey) return "not a key this session created";
    if (!input.wasRecipient) return "the key was not shared with it";
    if (!input.deviceAllowed) return "device excluded by our settings";
    return null;
}

/**
 * Why we won't import a re-sent key, or null to import it. The key must be
 * one we asked for, from the user we asked, and created by the device that
 * sent it: its sender_key is the Olm identity the message came from.
 */
export function responseRefusal(input: {
    asked: { roomId: string; sender: string } | undefined;
    roomId: unknown;
    fromUser: string;
    fromDevice: string | undefined;
    fromCurve25519: string;
    key: Partial<ExportedRoomKey> | undefined;
    sessionId: unknown;
}): string | null {
    const { asked, key } = input;
    if (!asked) return "not a key we asked for";
    if (!input.fromDevice) return "not from a known device";
    if (input.fromUser !== asked.sender) return "not from the sender we asked";
    if (!key || typeof key !== "object") return "no key";
    if (key.session_id !== input.sessionId) return "session id mismatch";
    if (key.room_id !== asked.roomId || input.roomId !== asked.roomId)
        return "room mismatch";
    if (key.sender_key !== input.fromCurve25519)
        return "key was not created by the device that sent it";
    return null;
}

/** A sliding one-minute budget. */
export function createRateLimit(perMinute: number, now = () => Date.now()) {
    const stamps: number[] = [];
    return (): boolean => {
        const t = now();
        while (stamps.length && t - stamps[0] >= 60_000) stamps.shift();
        if (stamps.length >= perMinute) return false;
        stamps.push(t);
        return true;
    };
}

/** RustCrypto internals: exporting just the keys we need. */
interface ExportHooks {
    olmMachine?: {
        exportRoomKeys(
            predicate: (session: {
                sessionId: string;
                roomId: { toString(): string };
                senderKey: { toBase64(): string };
                hasBeenImported(): boolean;
            }) => boolean,
        ): Promise<string>;
        getDevice(
            userId: unknown,
            deviceId: unknown,
            timeoutSecs?: number,
        ): Promise<{ firstTimeSeen(): bigint } | undefined>;
    };
}

function log(message: string): void {
    console.info(`[key-backfill] ${message}`);
}

/**
 * Start answering and making key requests for `client`. Returns the
 * teardown. Call once crypto is running.
 */
export function attachKeyBackfill(client: MatrixClient): () => void {
    if (!client.getCrypto()) return () => {};
    // Looked up on every use, never kept: the Android background release
    // stops this engine and restartCrypto puts a new one on the same client,
    // and calls into the old one throw ClientStoppedError.
    const engine = (): CryptoApi => {
        const crypto = client.getCrypto();
        if (!crypto) throw new Error("crypto is not running");
        return crypto;
    };
    const ownUserId = client.getUserId();
    const ownDeviceId = client.getDeviceId();
    if (!ownUserId || !ownDeviceId) return () => {};

    // Session id -> what we asked, and the events waiting on it.
    const asked = new Map<
        string,
        { roomId: string; sender: string; at: number; events: MatrixEvent[] }
    >();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const canRequest = createRateLimit(PER_MINUTE_LIMIT);
    const canAnswer = createRateLimit(PER_MINUTE_LIMIT);
    // When this session last turned verified. A request made before then may
    // have been refused for it, so it doesn't hold back a new one.
    let verifiedAt = 0;
    let ownVerified: boolean | null = null;

    async function sendEncrypted(
        type: string,
        devices: { userId: string; deviceId: string }[],
        content: Record<string, unknown>,
    ): Promise<void> {
        if (devices.length === 0) return;
        const batch = await engine().encryptToDeviceMessages(
            type,
            devices,
            content,
        );
        if (batch.batch.length > 0) await client.queueToDevice(batch);
    }

    async function request(event: MatrixEvent, force = false): Promise<void> {
        const content = event.getWireContent();
        const sessionId = content.session_id;
        const roomId = event.getRoomId();
        const sender = event.getSender();
        if (typeof sessionId !== "string" || !roomId || !sender) return;
        const previous = asked.get(sessionId);
        if (
            !force &&
            previous &&
            previous.at > verifiedAt &&
            Date.now() - previous.at < REQUEST_RETRY_MS
        ) {
            if (!previous.events.includes(event)) previous.events.push(event);
            return;
        }
        if (!canRequest()) return;
        // Older senders name the device; otherwise ask all of theirs.
        const named =
            typeof content.device_id === "string" ? content.device_id : null;
        const known = (await engine().getUserDeviceInfo([sender])).get(sender);
        const deviceIds = named
            ? [named]
            : [...(known?.keys() ?? [])].filter(
                  (id) => !(sender === ownUserId && id === ownDeviceId),
              );
        const events = previous?.events ?? [];
        if (!events.includes(event)) events.push(event);
        asked.set(sessionId, { roomId, sender, at: Date.now(), events });
        log(`asking ${sender} (${deviceIds.length} sessions) for ${sessionId}`);
        await sendEncrypted(
            KEY_REQUEST_TYPE,
            deviceIds.map((deviceId) => ({ userId: sender, deviceId })),
            { room_id: roomId, session_id: sessionId },
        );
    }

    async function wasRecipient(
        roomId: string,
        sessionId: string,
        requester: string,
        deviceId: string,
        status: DeviceVerificationStatus | null,
    ): Promise<boolean> {
        const machine = (engine() as unknown as ExportHooks).olmMachine;
        if (!machine) return false;
        const { DeviceId, UserId } =
            await import("@matrix-org/matrix-sdk-crypto-wasm");
        const [record, device, owner] = await Promise.all([
            loadRoomKeyRecipients(ownUserId!, sessionId),
            machine.getDevice(new UserId(requester), new DeviceId(deviceId), 0),
            engine().getUserVerificationStatus(requester),
        ]);
        return keyWasForDevice({
            ownVerifiedDevice:
                requester === ownUserId && !!status?.isVerified(),
            roomId,
            requester,
            record,
            deviceFirstSeen: device ? Number(device.firstTimeSeen()) : null,
            signedByOwner: !!status?.signedByOwner && !owner.needsUserApproval,
        });
    }

    async function answer(payload: ReceivedToDevice): Promise<void> {
        const { message, encryptionInfo } = payload;
        const roomId = message.content.room_id;
        const sessionId = message.content.session_id;
        if (typeof roomId !== "string" || typeof sessionId !== "string") return;
        // Who Olm says sent it, not what the message claims.
        const requester = encryptionInfo!.sender;
        const deviceId = encryptionInfo!.senderDevice;
        const room = client.getRoom(roomId);
        const own = await engine().getOwnDeviceKeys();
        let keys: ExportedRoomKey[] = [];
        const machine = (engine() as unknown as ExportHooks).olmMachine;
        if (room && machine) {
            keys = JSON.parse(
                await machine.exportRoomKeys(
                    (s) =>
                        s.sessionId === sessionId &&
                        s.roomId.toString() === roomId &&
                        s.senderKey.toBase64() === own.curve25519 &&
                        !s.hasBeenImported(),
                ),
            ) as ExportedRoomKey[];
        }
        const status = deviceId
            ? await engine().getDeviceVerificationStatus(requester, deviceId)
            : null;
        const refusal = answerRefusal({
            fromKnownDevice: !!deviceId,
            requesterBlocked: isUserBlocked(requester),
            requesterJoined: room?.getMember(requester)?.membership === "join",
            historyVisibility: room?.getHistoryVisibility() ?? null,
            ownKey: keys.length === 1,
            wasRecipient:
                keys.length === 1 &&
                !!deviceId &&
                (await wasRecipient(
                    roomId,
                    sessionId,
                    requester,
                    deviceId,
                    status,
                )),
            deviceAllowed: deviceAllowed(engine(), ownUserId!, status),
        });
        if (refusal) {
            log(`not re-sending ${sessionId} to ${requester}: ${refusal}`);
            return;
        }
        if (!canAnswer()) return;
        log(`re-sending ${sessionId} to ${requester} ${deviceId}`);
        await sendEncrypted(
            KEY_RESPONSE_TYPE,
            [{ userId: requester, deviceId: deviceId! }],
            { room_id: roomId, session_id: sessionId, key: keys[0] },
        );
    }

    async function receive(payload: ReceivedToDevice): Promise<void> {
        const { message, encryptionInfo } = payload;
        const sessionId = message.content.session_id;
        if (typeof sessionId !== "string" || !encryptionInfo) return;
        const pending = asked.get(sessionId);
        const key = message.content.key as Partial<ExportedRoomKey> | undefined;
        const refusal = responseRefusal({
            asked: pending,
            roomId: message.content.room_id,
            fromUser: encryptionInfo.sender,
            fromDevice: encryptionInfo.senderDevice,
            fromCurve25519: encryptionInfo.senderCurve25519KeyBase64,
            key,
            sessionId,
        });
        if (refusal) {
            log(`ignoring a key for ${sessionId}: ${refusal}`);
            return;
        }
        await engine().importRoomKeys([key as ExportedRoomKey]);
        asked.delete(sessionId);
        log(`got ${sessionId} back from ${encryptionInfo.sender}`);
        for (const event of pending!.events) {
            if (!event.isDecryptionFailure()) continue;
            event
                .attemptDecryption(engine() as never, { isRetry: true })
                .catch(() => {});
        }
    }

    const onToDevice = (payload: ReceivedToDevice): void => {
        // Only Olm-encrypted messages: the plaintext ones carry no proof of
        // who sent them.
        if (!payload.encryptionInfo) return;
        const run =
            payload.message.type === KEY_REQUEST_TYPE
                ? answer
                : payload.message.type === KEY_RESPONSE_TYPE
                  ? receive
                  : null;
        run?.(payload).catch((err) =>
            console.warn(`[key-backfill] ${payload.message.type} failed`, err),
        );
    };

    function retryFailed(): void {
        for (const room of client.getRooms()) {
            const timelines = [
                room.getLiveTimeline(),
                ...room.getThreads().map((t) => t.liveTimeline),
            ];
            for (const timeline of timelines) {
                for (const event of timeline.getEvents()) {
                    if (!isMissingRoomKey(event)) continue;
                    // A failed retry fires Decrypted again, which asks.
                    event
                        .attemptDecryption(engine() as never, { isRetry: true })
                        .catch(() => {});
                }
            }
        }
    }

    function scheduleRetries(): void {
        for (const delay of RETRY_AFTER_TRUST_MS) {
            const timer = setTimeout(() => {
                timers.delete(timer);
                retryFailed();
            }, delay);
            timers.add(timer);
        }
    }

    async function checkOwnTrust(): Promise<void> {
        const status = await engine().getDeviceVerificationStatus(
            ownUserId!,
            ownDeviceId!,
        );
        const verified = !!status?.crossSigningVerified;
        const was = ownVerified;
        ownVerified = verified;
        // The first check only learns the starting state.
        if (was === false && verified) {
            log("this session is verified now, retrying missing keys");
            verifiedAt = Date.now();
            scheduleRetries();
        }
    }

    const onTrustChange = (): void => {
        checkOwnTrust().catch((err) =>
            console.warn("[key-backfill] trust check failed", err),
        );
    };

    const onDevicesUpdated = (users: string[]): void => {
        if (users.includes(ownUserId)) onTrustChange();
    };

    const onUserTrust = (userId: string): void => {
        if (userId === ownUserId) onTrustChange();
    };

    const onBackupKey = (): void => {
        log("got the backup key, retrying missing keys");
        scheduleRetries();
    };

    manualRequest = async (event) => {
        if (event.isDecryptionFailure())
            await event
                .attemptDecryption(engine() as never, { isRetry: true })
                .catch(() => {});
        if (!event.isDecryptionFailure()) return;
        await request(event, true);
    };

    const onDecrypted = (event: MatrixEvent): void => {
        if (!isMissingRoomKey(event)) return;
        const timer = setTimeout(() => {
            timers.delete(timer);
            if (!isMissingRoomKey(event)) return;
            request(event).catch((err) =>
                console.warn("[key-backfill] request failed", err),
            );
        }, REQUEST_DELAY_MS);
        timers.add(timer);
    };

    client.on(
        ClientEvent.ReceivedToDeviceMessage as never,
        onToDevice as never,
    );
    client.on(MatrixEventEvent.Decrypted as never, onDecrypted as never);
    client.on(CryptoEvent.DevicesUpdated as never, onDevicesUpdated as never);
    client.on(
        CryptoEvent.UserTrustStatusChanged as never,
        onUserTrust as never,
    );
    client.on(
        CryptoEvent.KeyBackupDecryptionKeyCached as never,
        onBackupKey as never,
    );
    onTrustChange();
    return () => {
        client.off(
            ClientEvent.ReceivedToDeviceMessage as never,
            onToDevice as never,
        );
        client.off(MatrixEventEvent.Decrypted as never, onDecrypted as never);
        client.off(
            CryptoEvent.DevicesUpdated as never,
            onDevicesUpdated as never,
        );
        client.off(
            CryptoEvent.UserTrustStatusChanged as never,
            onUserTrust as never,
        );
        client.off(
            CryptoEvent.KeyBackupDecryptionKeyCached as never,
            onBackupKey as never,
        );
        manualRequest = null;
        for (const timer of timers) clearTimeout(timer);
        timers.clear();
    };
}
