/**
 * Encrypted remote search over Olm-encrypted to-device messages.
 *
 * A device without a local search index (or with an incomplete local index)
 * queries online, verified sessions of the same account. A peer with an active
 * local index runs the query in its local scanner and replies with clipped,
 * newest-first hits whose placeholder IDs resolve against the homeserver.
 */
import {
    ClientEvent,
    type MatrixClient,
    type MatrixEvent,
} from "matrix-js-sdk";
import type { CryptoApi } from "matrix-js-sdk/lib/crypto-api";
import { matrixClient } from "./runtime";
import { isRoomEncrypted } from "./crypto";
import {
    createRateLimit,
    deviceAllowed,
    type ReceivedToDevice,
} from "./keyBackfill";
import {
    indexEntryToEvent,
    isEventIndexActive,
    searchLocalIndexRaw,
} from "./eventIndex";
import { peerRefusal } from "$lib/utils/eventIndexSync";
import {
    isQueryEmpty,
    parseSearchQuery,
    searchHighlightTerms,
} from "$lib/utils/messageSearch";
import {
    MAX_PEER_SEARCH_HITS,
    MAX_PEER_SEARCH_QUERY_LEN,
    MAX_PEER_SEARCH_ROOMS,
    PEER_SEARCH_ACK,
    PEER_SEARCH_QUERY,
    PEER_SEARCH_RESULT,
    hitToCompactEntry,
    mergePeerSearchHits,
    packPeerSearchResults,
    parsePeerSearchAck,
    parsePeerSearchQuery,
    parsePeerSearchResult,
    toPeerSearchHit,
    type PeerSearchHit,
} from "$lib/utils/peerSearch";

// The query and its answer each take a send and a sync response, on both
// devices. Over Tor that is many seconds, and a late answer is lost, so these
// are long: the search panel does not wait for them to show what it has.
const FIRST_RESPONSE_TIMEOUT_MS = 15_000;
const SCAN_TIMEOUT_MS = 60_000;
/** After an answer from an incomplete index: for the others to report. */
const SETTLE_AFTER_INCOMPLETE_MS = 10_000;
const CHUNK_PAUSE_MS = 40;
const MAX_CONCURRENT_SCANS = 2;
const QUERIES_PER_MINUTE = 20;

export interface PeerSearchOptions {
    signal?: AbortSignal;
    onAck?: () => void;
    onPartial?: (events: MatrixEvent[]) => void;
    firstResponseTimeoutMs?: number;
    scanTimeoutMs?: number;
}

export interface PeerSearchOutcome {
    events: MatrixEvent[];
    complete: boolean;
    responded: boolean;
    peersQueried: number;
}

interface PendingAssembly {
    total: number;
    complete: boolean;
    parts: Map<number, PeerSearchHit[]>;
}

interface PendingOutbound {
    targetIds: Set<string>;
    ackedIds: Set<string>;
    doneIds: Set<string>;
    assemblies: Map<string, PendingAssembly>;
    onAck: () => void;
    onResult: (
        deviceId: string,
        hits: PeerSearchHit[],
        complete: boolean,
    ) => void;
    finish: () => void;
}

let attachedClient: MatrixClient | null = null;
let detachListener: (() => void) | null = null;
const responderAborts = new Map<string, AbortController>();
const pendingRequests = new Map<string, PendingOutbound>();

function emptyOutcome(peersQueried = 0): PeerSearchOutcome {
    return {
        events: [],
        complete: false,
        responded: false,
        peersQueried,
    };
}

/** Look up CryptoApi fresh every time: background release restarts it. */
function getCrypto(client: MatrixClient): CryptoApi | null {
    return client.getCrypto() ?? null;
}

async function checkPeer(
    client: MatrixClient,
    ownUserId: string,
    ownDeviceId: string,
    payload: ReceivedToDevice,
): Promise<{ deviceId: string } | null> {
    const crypto = getCrypto(client);
    if (!crypto) return null;
    const info = payload.encryptionInfo;
    const status =
        info?.senderDevice && info.sender === ownUserId
            ? await crypto.getDeviceVerificationStatus(
                  info.sender,
                  info.senderDevice,
              )
            : null;
    const refusal = peerRefusal({
        encrypted: !!info,
        fromUser: info?.sender,
        ownUserId,
        fromDevice: info?.senderDevice,
        ownDeviceId,
        verified: !!status?.isVerified(),
        allowed: deviceAllowed(crypto, ownUserId, status),
    });
    if (refusal) return null;
    return { deviceId: info!.senderDevice! };
}

async function sendToDevice(
    client: MatrixClient,
    type: string,
    devices: { userId: string; deviceId: string }[],
    content: Record<string, unknown>,
): Promise<void> {
    const crypto = getCrypto(client);
    if (!crypto || devices.length === 0) return;
    const batch = await crypto.encryptToDeviceMessages(type, devices, content);
    if (batch.batch.length > 0) await client.queueToDevice(batch);
}

async function eligiblePeers(
    client: MatrixClient,
    ownUserId: string,
    ownDeviceId: string,
): Promise<{ userId: string; deviceId: string }[]> {
    const crypto = getCrypto(client);
    if (!crypto) return [];
    const known = (await crypto.getUserDeviceInfo([ownUserId])).get(ownUserId);
    const out: { userId: string; deviceId: string }[] = [];
    for (const id of known?.keys() ?? []) {
        if (id === ownDeviceId) continue;
        const trust = await crypto.getDeviceVerificationStatus(ownUserId, id);
        if (trust?.isVerified() && deviceAllowed(crypto, ownUserId, trust)) {
            out.push({ userId: ownUserId, deviceId: id });
        }
    }
    return out;
}

function hitsToEvents(hits: readonly PeerSearchHit[]): MatrixEvent[] {
    return hits.map((hit) => indexEntryToEvent(hit.r, hitToCompactEntry(hit)));
}

/**
 * Listen for encrypted peer-search queries (and replies) on the active
 * Matrix client. Safe to call when local indexing is disabled: a device with
 * no local index still needs this attached to send queries and read answers.
 */
export function startPeerSearch(): () => void {
    stopPeerSearch();
    const client = matrixClient;
    const ownUserId = client?.getUserId();
    const ownDeviceId = client?.getDeviceId();
    if (!client || !getCrypto(client) || !ownUserId || !ownDeviceId) {
        return () => {};
    }

    const canAnswer = createRateLimit(QUERIES_PER_MINUTE);

    async function handleQuery(payload: ReceivedToDevice): Promise<void> {
        if (!isEventIndexActive()) return;
        const peer = await checkPeer(
            client!,
            ownUserId!,
            ownDeviceId!,
            payload,
        );
        if (!peer) return;
        const msg = parsePeerSearchQuery(payload.message.content);
        if (!msg) return;
        const parsed = parseSearchQuery(msg.query);
        if (isQueryEmpty(parsed)) return;
        if (!canAnswer()) return;

        const validRooms = msg.rooms.filter((id) => {
            const room = client!.getRoom(id);
            return !!room && isRoomEncrypted(room);
        });
        if (validRooms.length === 0) return;
        const allRoomsKnown = validRooms.length === msg.rooms.length;

        // Replace any in-flight search from this device, and bound concurrency.
        const prior = responderAborts.get(peer.deviceId);
        if (prior) {
            prior.abort();
            responderAborts.delete(peer.deviceId);
        }
        while (responderAborts.size >= MAX_CONCURRENT_SCANS) {
            const oldest = responderAborts.keys().next().value;
            if (!oldest) break;
            responderAborts.get(oldest)?.abort();
            responderAborts.delete(oldest);
        }
        const ac = new AbortController();
        responderAborts.set(peer.deviceId, ac);
        const target = [{ userId: ownUserId!, deviceId: peer.deviceId }];

        try {
            await sendToDevice(client!, PEER_SEARCH_ACK, target, {
                id: msg.id,
            });
            if (ac.signal.aborted || attachedClient !== client) return;

            const res = await searchLocalIndexRaw(
                validRooms,
                parsed,
                ac.signal,
            );
            if (ac.signal.aborted || attachedClient !== client) return;

            const limit = msg.limit ?? MAX_PEER_SEARCH_HITS;
            const highlights = searchHighlightTerms(parsed);
            const hits = res.hits
                .slice(0, limit)
                .map((item) =>
                    toPeerSearchHit(item.roomId, item.entry, highlights),
                );
            const chunks = packPeerSearchResults(
                msg.id,
                hits,
                res.complete && allRoomsKnown,
            );

            for (let i = 0; i < chunks.length; i++) {
                if (ac.signal.aborted || attachedClient !== client) return;
                await sendToDevice(client!, PEER_SEARCH_RESULT, target, {
                    ...chunks[i],
                });
                if (i + 1 < chunks.length) {
                    await new Promise((r) => setTimeout(r, CHUNK_PAUSE_MS));
                }
            }
        } finally {
            if (responderAborts.get(peer.deviceId) === ac) {
                responderAborts.delete(peer.deviceId);
            }
        }
    }

    async function handleAck(payload: ReceivedToDevice): Promise<void> {
        const ack = parsePeerSearchAck(payload.message.content);
        if (!ack) return;
        const req = pendingRequests.get(ack.id);
        if (!req) return;
        const peer = await checkPeer(
            client!,
            ownUserId!,
            ownDeviceId!,
            payload,
        );
        if (!peer || !req.targetIds.has(peer.deviceId)) return;
        if (pendingRequests.get(ack.id) !== req) return;
        req.ackedIds.add(peer.deviceId);
        req.onAck();
    }

    async function handleResult(payload: ReceivedToDevice): Promise<void> {
        const chunk = parsePeerSearchResult(payload.message.content);
        if (!chunk) return;
        const req = pendingRequests.get(chunk.id);
        if (!req) return;
        const peer = await checkPeer(
            client!,
            ownUserId!,
            ownDeviceId!,
            payload,
        );
        if (!peer || !req.targetIds.has(peer.deviceId)) return;
        if (pendingRequests.get(chunk.id) !== req) return;
        if (req.doneIds.has(peer.deviceId)) return;

        // Treat any incoming result chunk as implicit ack if the ack raced/dropped.
        if (!req.ackedIds.has(peer.deviceId)) {
            req.ackedIds.add(peer.deviceId);
            req.onAck();
        }

        let asm = req.assemblies.get(peer.deviceId);
        if (!asm) {
            asm = {
                total: chunk.total,
                complete: chunk.complete,
                parts: new Map(),
            };
            req.assemblies.set(peer.deviceId, asm);
        }
        if (chunk.total !== asm.total) return;
        asm.parts.set(chunk.seq, chunk.hits);
        if (asm.parts.size < asm.total) return;

        req.assemblies.delete(peer.deviceId);
        req.doneIds.add(peer.deviceId);
        const ordered: PeerSearchHit[] = [];
        for (let i = 0; i < asm.total; i++) {
            ordered.push(...(asm.parts.get(i) ?? []));
        }
        req.onResult(peer.deviceId, ordered, asm.complete);
    }

    const onToDevice = (payload: ReceivedToDevice): void => {
        const type = payload.message.type;
        if (type === PEER_SEARCH_QUERY) {
            void handleQuery(payload).catch((e) =>
                console.warn("[peer-search] responder failed", e),
            );
        } else if (type === PEER_SEARCH_ACK) {
            void handleAck(payload).catch((e) =>
                console.warn("[peer-search] ack handling failed", e),
            );
        } else if (type === PEER_SEARCH_RESULT) {
            void handleResult(payload).catch((e) =>
                console.warn("[peer-search] result handling failed", e),
            );
        }
    };

    client.on(
        ClientEvent.ReceivedToDeviceMessage as never,
        onToDevice as never,
    );
    attachedClient = client;
    detachListener = () => {
        client.off(
            ClientEvent.ReceivedToDeviceMessage as never,
            onToDevice as never,
        );
    };
    return stopPeerSearch;
}

export function stopPeerSearch(): void {
    detachListener?.();
    detachListener = null;
    attachedClient = null;
    for (const ac of responderAborts.values()) ac.abort();
    responderAborts.clear();
    for (const req of [...pendingRequests.values()]) req.finish();
    pendingRequests.clear();
}

/**
 * Ask all online, verified sessions of this account to search `roomIds` for
 * `rawQuery` and merge their results. Never throws.
 */
export async function searchPeerIndex(
    roomIds: readonly string[],
    rawQuery: string,
    opts?: PeerSearchOptions,
): Promise<PeerSearchOutcome> {
    const client = attachedClient;
    const ownUserId = client?.getUserId();
    const ownDeviceId = client?.getDeviceId();
    if (!client || !ownUserId || !ownDeviceId) return emptyOutcome(0);
    if (opts?.signal?.aborted) return emptyOutcome(0);

    const uniqueRooms = [...new Set(roomIds)]
        .filter((id) => id.length > 0)
        .slice(0, MAX_PEER_SEARCH_ROOMS);
    const trimmed = rawQuery.trim();
    if (
        uniqueRooms.length === 0 ||
        trimmed.length === 0 ||
        trimmed.length > MAX_PEER_SEARCH_QUERY_LEN
    ) {
        return emptyOutcome(0);
    }
    const parsed = parseSearchQuery(trimmed);
    if (isQueryEmpty(parsed)) return emptyOutcome(0);

    const targets = await eligiblePeers(client, ownUserId, ownDeviceId);
    if (
        targets.length === 0 ||
        opts?.signal?.aborted ||
        attachedClient !== client
    ) {
        return emptyOutcome(0);
    }

    const firstTimeoutMs =
        opts?.firstResponseTimeoutMs ?? FIRST_RESPONSE_TIMEOUT_MS;
    const scanTimeoutMs = opts?.scanTimeoutMs ?? SCAN_TIMEOUT_MS;
    const id = `${Date.now().toString(36)}s${Math.random().toString(36).slice(2)}`;

    return new Promise<PeerSearchOutcome>((resolve) => {
        let settled = false;
        let responded = false;
        let anyComplete = false;
        let mergedHits: PeerSearchHit[] = [];
        let initialTimer: ReturnType<typeof setTimeout> | null = null;
        let scanTimer: ReturnType<typeof setTimeout> | null = null;
        let settleTimer: ReturnType<typeof setTimeout> | null = null;
        let ackedNotified = false;

        const cleanup = () => {
            if (initialTimer) clearTimeout(initialTimer);
            if (scanTimer) clearTimeout(scanTimer);
            if (settleTimer) clearTimeout(settleTimer);
            initialTimer = null;
            scanTimer = null;
            settleTimer = null;
            opts?.signal?.removeEventListener("abort", onAbort);
            pendingRequests.delete(id);
        };

        const finish = () => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve({
                events: opts?.signal?.aborted ? [] : hitsToEvents(mergedHits),
                complete: anyComplete,
                responded,
                peersQueried: targets.length,
            });
        };

        const onAbort = () => {
            finish();
        };

        const req: PendingOutbound = {
            targetIds: new Set(targets.map((t) => t.deviceId)),
            ackedIds: new Set(),
            doneIds: new Set(),
            assemblies: new Map(),
            onAck: () => {
                if (settled) return;
                if (initialTimer) {
                    clearTimeout(initialTimer);
                    initialTimer = null;
                }
                // Another device is searching after all.
                if (settleTimer) {
                    clearTimeout(settleTimer);
                    settleTimer = null;
                }
                if (!scanTimer) {
                    scanTimer = setTimeout(finish, scanTimeoutMs);
                }
                if (!ackedNotified) {
                    ackedNotified = true;
                    opts?.onAck?.();
                }
            },
            onResult: (_deviceId, hits, complete) => {
                if (settled) return;
                responded = true;
                if (complete) anyComplete = true;
                mergedHits = mergePeerSearchHits(mergedHits, hits);
                if (!opts?.signal?.aborted) {
                    opts?.onPartial?.(hitsToEvents(mergedHits));
                }
                const allTargetsDone = req.doneIds.size >= req.targetIds.size;
                const anyAckedPending = [...req.ackedIds].some(
                    (peerId) => !req.doneIds.has(peerId),
                );
                if (anyComplete || allTargetsDone) finish();
                // One that is still searching has until scanTimer.
                else if (!anyAckedPending && !settleTimer)
                    settleTimer = setTimeout(
                        finish,
                        SETTLE_AFTER_INCOMPLETE_MS,
                    );
            },
            finish,
        };

        pendingRequests.set(id, req);
        opts?.signal?.addEventListener("abort", onAbort, { once: true });
        initialTimer = setTimeout(finish, firstTimeoutMs);

        void sendToDevice(client, PEER_SEARCH_QUERY, targets, {
            id,
            rooms: uniqueRooms,
            query: trimmed,
            limit: MAX_PEER_SEARCH_HITS,
        }).catch((e) => {
            console.warn("[peer-search] failed to send query", e);
            finish();
        });
    });
}
