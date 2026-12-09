// Filling the local message index from this account's other sessions.
//
// A phone that was off for days has holes in its index, and walking the
// server's history to fill them is the expensive way. Another session of the
// same account usually has those messages already, so:
//   - after connecting, a session works out which time ranges of its encrypted
//     rooms it has not indexed (eventIndex.getMissingRanges) and asks the
//     account's other verified sessions for them, over Olm to-device messages;
//   - each of those answers with the entries it holds for the ranges it has
//     fully indexed, in chunks small enough for a to-device message;
//   - the asker merges them, and only then counts the range as covered;
//   - the crawler is held back meanwhile (eventIndex.holdBackfill), and fetches
//     from the server only what no session supplied.
//
// Only sessions of our own account are ever asked or answered, and only
// verified ones that pass the "who gets keys" settings, because what travels
// is decrypted message text.

import { ClientEvent } from "matrix-js-sdk";
import type { MatrixClient } from "matrix-js-sdk";
import type { CryptoApi } from "matrix-js-sdk/lib/crypto-api";
import {
    DAY_MS,
    INDEX_SYNC_BLOCK,
    INDEX_SYNC_DONE,
    INDEX_SYNC_FORMAT,
    INDEX_SYNC_FORMATS,
    INDEX_SYNC_INFO,
    INDEX_SYNC_PROBE,
    INDEX_SYNC_REDACTIONS,
    INDEX_SYNC_REQUEST,
    capAudit,
    dayCounts,
    daysTheyLack,
    entriesInRange,
    intersectRanges,
    packEntries,
    packRedactions,
    parseSyncBlock,
    parseSyncDone,
    parseSyncInfo,
    parseSyncProbe,
    parseSyncRedactions,
    parseSyncRequest,
    rangesCover,
    redactionDigest,
    peerRefusal,
    selectSyncPeers,
    shouldYieldSimultaneous,
    unpackBlockDetailed,
    type UnpackedEntry,
    windowRanges,
    type IndexSyncBlock,
    type PeerCandidate,
    type Range,
    type RedactionDigest,
} from "$lib/utils/eventIndexSync";
import { shouldPauseForMetered } from "$lib/utils/networkMetered";
import { settingsState } from "$lib/stores/settings.svelte";
import type { CompactEntry } from "$lib/utils/indexBlock";
import {
    deviceAllowed,
    createRateLimit,
    type ReceivedToDevice,
} from "./keyBackfill";
import { isRoomEncrypted } from "./crypto";
import { isSyncStale } from "./client";
import {
    getCoverage,
    getIndexSummary,
    getMissingRanges,
    getRedactedTombstones,
    holdBackfill,
    importPeerEntries,
    importPeerRedactions,
    indexedRoomIds,
    isEventIndexActive,
    recordPendingOrigins,
    resolveOriginTimes,
    readEntriesInRanges,
} from "./eventIndex";

/** First ask this long after start, and again if the connection wasn't up. */
const FIRST_ASK_DELAY_MS = 8_000;
/** How long we wait for peers to answer an election probe before picking one. */
const PROBE_WINDOW_MS = 4_000;
/** Retry delay when all replying peers are busy serving another device. */
const BUSY_RETRY_MS = 30_000;
/** Server crawling waits this long for peers to answer. */
const HOLD_MS = 2 * 60_000;
/** Fallback ceiling when an older peer does not send INDEX_SYNC_DONE. */
const FOLLOW_UP_MS = 90_000;
/** Move on quickly if a probed peer sends no chunks or DONE at all. */
const NO_ANSWER_TIMEOUT_MS = 15_000;
/** Fallback idle window after the last chunk from a pre-DONE peer. */
const IDLE_AFTER_CHUNK_MS = 5_000;
/** Brief pause before asking for the next batch or next online peer after DONE. */
const NEXT_BATCH_DELAY_MS = 500;
/** How long an unanswered request is remembered. */
const REQUEST_TTL_MS = 30 * 60_000;
/** Coming back to the page asks again when the last ask is this old. */
const REASK_ON_VISIBLE_MS = 30 * 60_000;
/** Chunks one answer may carry, so a huge index can't flood the homeserver. */
const MAX_CHUNKS_PER_ANSWER = 400;
const CHUNK_PAUSE_MS = 120;
/** Entries per answered window; a window is all-or-nothing for coverage. */
const WINDOW_ENTRIES = 1_000;
const MAX_ASSEMBLIES = 64;
const MAX_ENTRIES_PER_WINDOW = 5_000;

/** What the debug panel shows: counters since the sync attached, plus the
 *  last few log lines. Plain data, read by polling. */
export interface IndexSyncStatus {
    attached: boolean;
    /** Our other sessions, those verified, those we'd also trade with. */
    otherSessions: number;
    verifiedSessions: number;
    eligibleSessions: number;
    asks: number;
    lastAskAt: number | null;
    /** Rooms with holes at the last ask. */
    roomsMissing: number;
    requestsReceived: number;
    chunksSent: number;
    chunksReceived: number;
    entriesMerged: number;
    redactionsImported: number;
    lastPeer: string | null;
    lastMergeAt: number | null;
    log: string[];
}

const LOG_LINES = 40;

function freshStatus(): IndexSyncStatus {
    return {
        attached: false,
        otherSessions: 0,
        verifiedSessions: 0,
        eligibleSessions: 0,
        asks: 0,
        lastAskAt: null,
        roomsMissing: 0,
        requestsReceived: 0,
        chunksSent: 0,
        chunksReceived: 0,
        entriesMerged: 0,
        redactionsImported: 0,
        lastPeer: null,
        lastMergeAt: null,
        log: [],
    };
}

let status = freshStatus();
let askNow: (() => Promise<void>) | null = null;

export function getIndexSyncStatus(): IndexSyncStatus {
    return { ...status, log: [...status.log] };
}

/** Ask the other sessions again right now. False when the sync isn't running. */
export function requestIndexSyncNow(): boolean {
    if (!askNow) return false;
    void askNow().catch((e) => log(`ask failed: ${e}`));
    return true;
}

function log(message: string): void {
    console.info(`[index-sync] ${message}`);
    status.log.push(`${new Date().toISOString().slice(11, 19)} ${message}`);
    if (status.log.length > LOG_LINES) status.log.shift();
}

interface Assembly {
    roomId: string;
    range: Range;
    total: number;
    parts: Map<number, IndexSyncBlock>;
}

/** Start syncing the index with the account's other sessions. Returns the
 *  teardown. Call once the index is running. */
export function attachIndexSync(client: MatrixClient): () => void {
    const ownUserId = client.getUserId();
    const ownDeviceId = client.getDeviceId();
    if (!client.getCrypto() || !ownUserId || !ownDeviceId) return () => {};
    // Looked up on every use, never kept: the Android background release
    // stops this engine and restartCrypto puts a new one on the same client,
    // and calls into the old one throw ClientStoppedError.
    const engine = (): CryptoApi => {
        const crypto = client.getCrypto();
        if (!crypto) throw new Error("crypto is not running");
        return crypto;
    };

    const requests = new Map<
        string,
        {
            missing: Map<string, Range[]>;
            /** Rooms whose day counts went out: any covered stretch up to
             *  `at` may come back for them. */
            audited: Set<string>;
            at: number;
        }
    >();
    const probes = new Map<
        string,
        {
            expected: Set<string>;
            replies: Map<string, PeerCandidate>;
            resolve: () => void;
        }
    >();
    const assemblies = new Map<string, Assembly>();
    const canAnswer = createRateLimit(10);
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let stopped = false;
    let loggedOldPeer = false;
    let answering = false;
    let activeProbeCancel: ((yielded?: boolean) => void) | null = null;

    interface ActiveAsk {
        id: string;
        manual: boolean;
        chosenTargets: { userId: string; deviceId: string }[];
        followUpPeers: { userId: string; deviceId: string }[];
        imported: boolean;
        receivedAny: boolean;
        inFlightMerges: number;
        doneSignal: { more: boolean } | null;
        idleTimer: ReturnType<typeof setTimeout> | null;
        maxTimer: ReturnType<typeof setTimeout> | null;
        settled: boolean;
    }
    let activeAsk: ActiveAsk | null = null;

    function clearActiveAsk(): void {
        if (!activeAsk) return;
        if (activeAsk.idleTimer) {
            clearTimeout(activeAsk.idleTimer);
            timers.delete(activeAsk.idleTimer);
            activeAsk.idleTimer = null;
        }
        if (activeAsk.maxTimer) {
            clearTimeout(activeAsk.maxTimer);
            timers.delete(activeAsk.maxTimer);
            activeAsk.maxTimer = null;
        }
        activeAsk = null;
    }

    function scheduleAskIdleTimer(askState: ActiveAsk, ms: number): void {
        if (askState.settled || stopped || activeAsk !== askState) return;
        if (askState.idleTimer) {
            clearTimeout(askState.idleTimer);
            timers.delete(askState.idleTimer);
        }
        const timer = setTimeout(() => {
            timers.delete(timer);
            askState.idleTimer = null;
            if (askState.inFlightMerges > 0 && !askState.settled && !stopped) {
                scheduleAskIdleTimer(askState, NEXT_BATCH_DELAY_MS);
                return;
            }
            advanceActiveAsk(askState, "idle");
        }, ms);
        askState.idleTimer = timer;
        timers.add(timer);
    }

    function advanceActiveAsk(
        askState: ActiveAsk,
        reason: "done-more" | "done-complete" | "idle" | "busy",
    ): void {
        if (askState.settled || stopped || activeAsk !== askState) return;
        askState.settled = true;
        clearActiveAsk();
        if (reason === "done-more") {
            later(
                () =>
                    void ask(askState.manual, [
                        ...askState.chosenTargets,
                        ...askState.followUpPeers,
                    ]).catch(warn),
                NEXT_BATCH_DELAY_MS,
            );
            return;
        }
        if (reason === "done-complete") {
            if (askState.followUpPeers.length > 0) {
                later(
                    () =>
                        void ask(askState.manual, askState.followUpPeers).catch(
                            warn,
                        ),
                    NEXT_BATCH_DELAY_MS,
                );
            } else {
                holdBackfill(0);
            }
            return;
        }
        if (reason === "busy") {
            if (askState.followUpPeers.length > 0) {
                later(
                    () =>
                        void ask(askState.manual, askState.followUpPeers).catch(
                            warn,
                        ),
                    NEXT_BATCH_DELAY_MS,
                );
            } else {
                later(
                    () => void ask(askState.manual).catch(warn),
                    BUSY_RETRY_MS,
                );
            }
            return;
        }
        if (askState.imported) {
            void ask(askState.manual, [
                ...askState.chosenTargets,
                ...askState.followUpPeers,
            ]).catch(warn);
        } else if (askState.followUpPeers.length > 0) {
            void ask(askState.manual, askState.followUpPeers).catch(warn);
        } else {
            holdBackfill(0);
        }
    }

    async function check(
        payload: ReceivedToDevice,
    ): Promise<{ deviceId: string } | null> {
        const info = payload.encryptionInfo;
        const crypto = engine();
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
            ownUserId: ownUserId!,
            fromDevice: info?.senderDevice,
            ownDeviceId: ownDeviceId!,
            verified: !!status?.isVerified(),
            allowed: deviceAllowed(crypto, ownUserId!, status),
        });
        if (refusal) {
            log(`ignoring ${payload.message.type}: ${refusal}`);
            return null;
        }
        return { deviceId: info!.senderDevice! };
    }

    async function send(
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

    /** Other sessions of ours that we'd trade index entries with. */
    async function peers(): Promise<{ userId: string; deviceId: string }[]> {
        const crypto = engine();
        const known = (await crypto.getUserDeviceInfo([ownUserId!])).get(
            ownUserId!,
        );
        const out: { userId: string; deviceId: string }[] = [];
        let others = 0;
        let verified = 0;
        for (const id of known?.keys() ?? []) {
            if (id === ownDeviceId) continue;
            others++;
            const trust = await crypto.getDeviceVerificationStatus(
                ownUserId!,
                id,
            );
            if (trust?.isVerified()) verified++;
            if (trust?.isVerified() && deviceAllowed(crypto, ownUserId!, trust))
                out.push({ userId: ownUserId!, deviceId: id });
        }
        status.otherSessions = others;
        status.verifiedSessions = verified;
        status.eligibleSessions = out.length;
        return out;
    }

    function later(fn: () => void, ms: number): void {
        const timer = setTimeout(() => {
            timers.delete(timer);
            if (!stopped) fn();
        }, ms);
        timers.add(timer);
    }

    async function ask(
        manual = false,
        preferredPeers?: { userId: string; deviceId: string }[],
    ): Promise<void> {
        if (isSyncStale()) {
            return later(() => void ask(manual).catch(warn), 30_000);
        }
        if (
            !manual &&
            shouldPauseForMetered(settingsState.pauseIndexOnMetered)
        ) {
            log("skipping automatic sync: metered connection");
            return;
        }
        const targets = await peers();
        status.lastAskAt = Date.now();
        if (targets.length === 0) {
            holdBackfill(0);
            log(
                `not asking: ${status.otherSessions} other sessions, ${status.verifiedSessions} verified, none eligible`,
            );
            return;
        }
        const all = await getMissingRanges();
        status.roomsMissing = all.length;
        const missing = all.slice(0, 200).map((m) => ({
            roomId: m.roomId,
            missing: m.missing.slice(0, 50),
        }));
        // Coverage can claim what this device doesn't hold, so the holes
        // above aren't the whole story: say what we hold per day, and a
        // session holding more for a day sends it.
        const now = Date.now();
        const roomIds = indexedRoomIds().slice(0, 200);
        const audit = capAudit(
            await Promise.all(
                roomIds.map(async (roomId) => ({
                    roomId,
                    days: dayCounts(
                        await readEntriesInRanges(roomId, [[0, now]]),
                    ),
                })),
            ),
        );
        const redactedDigests: RedactionDigest[] = await Promise.all(
            roomIds.map(async (roomId) => {
                const items = await getRedactedTombstones(roomId);
                return { roomId, ...redactionDigest(items) };
            }),
        );
        if (
            missing.length === 0 &&
            audit.length === 0 &&
            redactedDigests.length === 0
        ) {
            log("not asking: no encrypted rooms indexed");
            return;
        }

        // Elect the best online peer (always probe first so offline/non-Zam
        // sessions are never queried or walked one by one).
        let chosenTargets: { userId: string; deviceId: string }[] = [];
        let followUpPeers: { userId: string; deviceId: string }[] = [];
        if (preferredPeers && preferredPeers.length > 0) {
            const eligible = new Set(targets.map((t) => t.deviceId));
            const next = preferredPeers.find((p) => eligible.has(p.deviceId));
            if (!next) {
                holdBackfill(0);
                return;
            }
            chosenTargets = [next];
            followUpPeers = preferredPeers.filter(
                (p) => p.deviceId !== next.deviceId,
            );
        } else {
            const probeId = `${now.toString(36)}p${Math.random().toString(36).slice(2)}`;
            let probeTimer: ReturnType<typeof setTimeout> | null = null;
            let probeDone = false;
            let probeYielded = false;
            const probePromise = new Promise<void>((resolve) => {
                const finish = (yielded = false) => {
                    if (probeDone) return;
                    probeDone = true;
                    probeYielded = yielded;
                    if (probeTimer) {
                        clearTimeout(probeTimer);
                        timers.delete(probeTimer);
                    }
                    activeProbeCancel = null;
                    resolve();
                };
                probes.set(probeId, {
                    expected: new Set(targets.map((t) => t.deviceId)),
                    replies: new Map(),
                    resolve: () => finish(false),
                });
                activeProbeCancel = finish;
                probeTimer = setTimeout(() => finish(false), PROBE_WINDOW_MS);
                timers.add(probeTimer);
            });
            await send(INDEX_SYNC_PROBE, targets, {
                id: probeId,
                fmt: [...INDEX_SYNC_FORMATS],
            });
            await probePromise;
            const state = probes.get(probeId);
            probes.delete(probeId);
            if (stopped) return;
            if (probeYielded) {
                log("yielding probe to peer");
                return;
            }

            const replies = [...(state?.replies.values() ?? [])];
            const selection = selectSyncPeers(
                targets.map((t) => t.deviceId),
                replies,
            );
            if (selection.primary.length === 0) {
                if (selection.retryBusy) {
                    log("all replying peers are busy; retrying later");
                    later(() => void ask(manual).catch(warn), BUSY_RETRY_MS);
                } else {
                    holdBackfill(0);
                    log("no online Zam peer holds index entries");
                }
                return;
            }
            chosenTargets = selection.primary.map((deviceId) => ({
                userId: ownUserId!,
                deviceId,
            }));
            followUpPeers = selection.followUp.map((deviceId) => ({
                userId: ownUserId!,
                deviceId,
            }));
        }

        status.asks++;
        status.lastPeer =
            chosenTargets.length === 1 ? chosenTargets[0].deviceId : null;
        const id = `${now.toString(36)}${Math.random().toString(36).slice(2)}`;
        for (const [k, v] of requests)
            if (now - v.at > REQUEST_TTL_MS) requests.delete(k);
        requests.set(id, {
            missing: new Map(missing.map((m) => [m.roomId, m.missing])),
            audited: new Set(audit.map((a) => a.roomId)),
            at: now,
        });
        // The server crawl is the costly way: give the answers time to land.
        holdBackfill(now + HOLD_MS);
        clearActiveAsk();
        const askState: ActiveAsk = {
            id,
            manual,
            chosenTargets,
            followUpPeers,
            imported: false,
            receivedAny: false,
            inFlightMerges: 0,
            doneSignal: null,
            idleTimer: null,
            maxTimer: null,
            settled: false,
        };
        activeAsk = askState;
        const maxTimer = setTimeout(() => {
            timers.delete(maxTimer);
            askState.maxTimer = null;
            advanceActiveAsk(askState, "idle");
        }, FOLLOW_UP_MS);
        askState.maxTimer = maxTimer;
        timers.add(maxTimer);
        scheduleAskIdleTimer(askState, NO_ANSWER_TIMEOUT_MS);

        const days = audit.reduce((n, a) => n + a.days.length, 0);
        log(
            `asking ${chosenTargets.length === 1 ? chosenTargets[0].deviceId : `${chosenTargets.length} sessions`}: holes in ${missing.length} rooms, day counts for ${audit.length} rooms (${days} days)`,
        );
        await send(INDEX_SYNC_REQUEST, chosenTargets, {
            id,
            rooms: missing,
            audit,
            fmt: [...INDEX_SYNC_FORMATS],
            redacted: redactedDigests,
        });
    }

    function warn(err: unknown): void {
        console.warn("[index-sync] failed", err);
    }

    async function handleProbe(payload: ReceivedToDevice): Promise<void> {
        const peer = await check(payload);
        if (!peer) return;
        const probe = parseSyncProbe(payload.message.content);
        if (!probe) return;
        if (
            activeProbeCancel &&
            shouldYieldSimultaneous(ownDeviceId!, peer.deviceId)
        ) {
            activeProbeCancel(true);
        }
        const summary = await getIndexSummary();
        await send(
            INDEX_SYNC_INFO,
            [{ userId: ownUserId!, deviceId: peer.deviceId }],
            {
                id: probe.id,
                entries: summary.entries,
                rooms: summary.rooms,
                coveredMs: summary.coveredMs,
                busy: answering,
                fmt: [...INDEX_SYNC_FORMATS],
            },
        );
    }

    function handleInfo(payload: ReceivedToDevice): void {
        const info = parseSyncInfo(payload.message.content);
        if (!info) return;
        const active = probes.get(info.id);
        if (!active) {
            if (info.busy && activeAsk?.id === info.id) {
                const askId = info.id;
                void check(payload).then((peer) => {
                    if (!peer || !activeAsk || activeAsk.id !== askId) return;
                    if (
                        !activeAsk.chosenTargets.some(
                            (t) => t.deviceId === peer.deviceId,
                        )
                    ) {
                        return;
                    }
                    log(`${peer.deviceId} is busy; advancing`);
                    advanceActiveAsk(activeAsk, "busy");
                });
            }
            return;
        }
        void check(payload).then((peer) => {
            if (!peer) return;
            const current = probes.get(info.id);
            if (!current) return;
            current.replies.set(peer.deviceId, {
                deviceId: peer.deviceId,
                entries: info.entries,
                rooms: info.rooms,
                coveredMs: info.coveredMs,
                busy: info.busy,
                fmt: info.fmt,
            });
            if (current.replies.size >= current.expected.size) {
                current.resolve();
            }
        });
    }

    async function handleDone(payload: ReceivedToDevice): Promise<void> {
        const doneMsg = parseSyncDone(payload.message.content);
        if (!doneMsg) return;
        if (activeAsk?.id !== doneMsg.id) return;
        const peer = await check(payload);
        if (!peer) return;
        const askState = activeAsk;
        if (!askState || askState.id !== doneMsg.id || askState.settled) return;
        if (!askState.chosenTargets.some((t) => t.deviceId === peer.deviceId)) {
            return;
        }
        askState.doneSignal = { more: doneMsg.more };
        if (askState.inFlightMerges === 0) {
            advanceActiveAsk(
                askState,
                doneMsg.more ? "done-more" : "done-complete",
            );
        }
    }

    async function answer(payload: ReceivedToDevice): Promise<void> {
        const peer = await check(payload);
        if (!peer) return;
        const request = parseSyncRequest(payload.message.content);
        if (!request) return log(`bad request from ${peer.deviceId}`);
        const supportsV3 = request.fmt?.includes(3) ?? false;
        const supportsV2 = request.fmt?.includes(INDEX_SYNC_FORMAT) ?? false;
        // Hashed entries can't be read by a device that lists neither v2 nor v3.
        if (!supportsV2 && !supportsV3) {
            if (!loggedOldPeer) {
                loggedOldPeer = true;
                log(
                    `${peer.deviceId} reads only the legacy format: not answering`,
                );
            }
            return;
        }
        const wireFmt: 2 | 3 = supportsV3 ? 3 : 2;
        if (answering) {
            log(`busy serving another peer; refusing ${peer.deviceId}`);
            await send(
                INDEX_SYNC_INFO,
                [{ userId: ownUserId!, deviceId: peer.deviceId }],
                {
                    id: request.id,
                    entries: 0,
                    rooms: 0,
                    coveredMs: 0,
                    busy: true,
                    fmt: [...INDEX_SYNC_FORMATS],
                },
            );
            return;
        }
        if (
            activeProbeCancel &&
            shouldYieldSimultaneous(ownDeviceId!, peer.deviceId)
        ) {
            activeProbeCancel(true);
        }
        status.requestsReceived++;
        if (!canAnswer()) return log(`rate limited ${peer.deviceId}`);
        answering = true;
        try {
            log(`${peer.deviceId} asks about ${request.rooms.length} rooms`);
            const target = [{ userId: ownUserId!, deviceId: peer.deviceId }];
            let chunks = 0;
            let hitCap = false;
            /** Send what we hold in `give` (covered by us), newest window
             *  first. False once the answer is full. */
            const sendRanges = async (
                roomId: string,
                give: Range[],
                entries: CompactEntry[],
            ): Promise<boolean> => {
                // A window at a time: each is all or nothing.
                const windows = give
                    .flatMap((r) =>
                        windowRanges(
                            entriesInRange(entries, [r]),
                            r,
                            WINDOW_ENTRIES,
                        ),
                    )
                    .sort((a, b) => b[1] - a[1]);
                for (const range of windows) {
                    if (stopped) return false;
                    const blocks = packEntries(
                        roomId,
                        request.id,
                        range,
                        entriesInRange(entries, [range]),
                        40_000,
                        wireFmt,
                    );
                    if (chunks + blocks.length > MAX_CHUNKS_PER_ANSWER) {
                        hitCap = true;
                        return false;
                    }
                    for (const block of blocks) {
                        await send(INDEX_SYNC_BLOCK, target, { ...block });
                        chunks++;
                        status.chunksSent++;
                        await new Promise((r) => setTimeout(r, CHUNK_PAUSE_MS));
                    }
                }
                return true;
            };
            const encrypted = (roomId: string): boolean => {
                const room = client.getRoom(roomId);
                return !!room && isRoomEncrypted(room);
            };
            let auditDays = 0;
            let redactionChunks = 0;
            const done = async (): Promise<void> => {
                for (const theirs of request.redacted ?? []) {
                    if (!encrypted(theirs.roomId)) continue;
                    const items = await getRedactedTombstones(theirs.roomId);
                    if (items.length === 0) continue;
                    const mine = redactionDigest(items);
                    if (
                        mine.count === theirs.count &&
                        mine.hash === theirs.hash
                    ) {
                        continue;
                    }
                    const packets = packRedactions(
                        theirs.roomId,
                        request.id,
                        items,
                    );
                    if (chunks + packets.length > MAX_CHUNKS_PER_ANSWER) {
                        hitCap = true;
                        return;
                    }
                    for (const pkt of packets) {
                        if (stopped) return;
                        await send(INDEX_SYNC_REDACTIONS, target, { ...pkt });
                        chunks++;
                        redactionChunks++;
                        status.chunksSent++;
                        await new Promise((r) => setTimeout(r, CHUNK_PAUSE_MS));
                    }
                }
                for (const { roomId, missing } of request.rooms) {
                    if (!encrypted(roomId)) continue;
                    const give = intersectRanges(
                        await getCoverage(roomId),
                        missing,
                    );
                    if (give.length === 0) continue;
                    const entries = await readEntriesInRanges(roomId, give);
                    if (!(await sendRanges(roomId, give, entries))) return;
                }
                for (const { roomId, days } of request.audit ?? []) {
                    if (!encrypted(roomId)) continue;
                    const coverage = await getCoverage(roomId);
                    if (coverage.length === 0) continue;
                    const entries = await readEntriesInRanges(roomId, coverage);
                    const lacking = daysTheyLack(dayCounts(entries), days);
                    if (lacking.length === 0) continue;
                    auditDays += lacking.length;
                    // Only the parts of each day we have covered ourselves.
                    const give = intersectRanges(
                        coverage,
                        lacking.map((d): Range => [
                            d * DAY_MS,
                            (d + 1) * DAY_MS - 1,
                        ]),
                    );
                    if (!(await sendRanges(roomId, give, entries))) return;
                }
            };
            await done();
            if (!stopped) {
                await send(INDEX_SYNC_DONE, target, {
                    id: request.id,
                    more: hitCap,
                });
            }
            log(
                `answered ${peer.deviceId} with ${chunks} chunks (${auditDays} audit days, ${redactionChunks} redaction chunks)`,
            );
        } finally {
            answering = false;
        }
    }

    async function receiveRedactions(payload: ReceivedToDevice): Promise<void> {
        const msg = parseSyncRedactions(payload.message.content);
        if (!msg) return;
        if (!requests.has(msg.id)) {
            return log(`dropped redactions nobody asked for (${msg.roomId})`);
        }
        if (!(await check(payload))) return;
        const trackedAsk =
            activeAsk && activeAsk.id === msg.id ? activeAsk : null;
        if (trackedAsk) {
            trackedAsk.receivedAny = true;
            trackedAsk.inFlightMerges++;
            holdBackfill(Date.now() + HOLD_MS);
            scheduleAskIdleTimer(trackedAsk, IDLE_AFTER_CHUNK_MS);
        }
        try {
            status.chunksReceived++;
            const applied = await importPeerRedactions(msg.roomId, msg.items);
            if (applied > 0) {
                if (trackedAsk) trackedAsk.imported = true;
                status.redactionsImported += applied;
                log(`applied ${applied} peer redactions for ${msg.roomId}`);
            }
        } finally {
            if (trackedAsk) {
                trackedAsk.inFlightMerges--;
                if (
                    trackedAsk.doneSignal !== null &&
                    trackedAsk.inFlightMerges === 0
                ) {
                    advanceActiveAsk(
                        trackedAsk,
                        trackedAsk.doneSignal.more
                            ? "done-more"
                            : "done-complete",
                    );
                }
            }
        }
    }

    async function receive(payload: ReceivedToDevice): Promise<void> {
        const block = parseSyncBlock(payload.message.content);
        if (!block) return;
        const asked = requests.get(block.id);
        const wanted = asked?.missing.get(block.roomId);
        // Only answers to a request we made: a range we asked about, or any
        // stretch before the ask of a room whose day counts we sent.
        const ok =
            !!asked &&
            ((!!wanted && rangesCover(wanted, block.range)) ||
                (asked.audited.has(block.roomId) &&
                    block.range[1] <= asked.at));
        if (!ok)
            return log(`dropped a chunk nobody asked for (${block.roomId})`);
        if (!(await check(payload))) return;
        if (activeAsk && activeAsk.id === block.id) {
            activeAsk.receivedAny = true;
            holdBackfill(Date.now() + HOLD_MS);
            scheduleAskIdleTimer(activeAsk, IDLE_AFTER_CHUNK_MS);
        }
        const key = `${block.id}|${block.roomId}|${block.range[0]}-${block.range[1]}`;
        let asm = assemblies.get(key);
        if (!asm) {
            if (assemblies.size >= MAX_ASSEMBLIES)
                assemblies.delete(assemblies.keys().next().value as string);
            asm = {
                roomId: block.roomId,
                range: block.range,
                total: block.total,
                parts: new Map(),
            };
            assemblies.set(key, asm);
        }
        if (block.total !== asm.total) return;
        asm.parts.set(block.seq, block);
        status.chunksReceived++;
        if (asm.parts.size < asm.total) return;
        assemblies.delete(key);

        const trackedAsk =
            activeAsk && activeAsk.id === block.id ? activeAsk : null;
        if (trackedAsk) trackedAsk.inFlightMerges++;
        try {
            const unpacked: UnpackedEntry[] = [];
            try {
                for (const part of asm.parts.values())
                    unpacked.push(...(await unpackBlockDetailed(part)));
            } catch (e) {
                return log(
                    `dropped an undecodable answer for ${asm.roomId}: ${e}`,
                );
            }
            // A legacy edit names its original by full id only: its time is looked
            // up here. A format 2 edit already carries it.
            const failedOrigins = await resolveOriginTimes(
                asm.roomId,
                unpacked.flatMap((u) =>
                    u.original === undefined
                        ? []
                        : [{ entry: u.entry, original: u.original }],
                ),
                () => isEventIndexActive(),
            );
            const entries = unpacked.map((u) => u.entry);
            const inRange = entriesInRange(entries, [asm.range]).slice(
                0,
                MAX_ENTRIES_PER_WINDOW,
            );
            const added = await importPeerEntries(
                asm.roomId,
                asm.range,
                inRange,
            );
            // Edits whose original's time failed now: kept for a retry.
            await recordPendingOrigins(asm.roomId, failedOrigins);
            // Only new entries make another ask worth it; empty windows would
            // otherwise keep the asking going.
            if (added > 0 && trackedAsk) trackedAsk.imported = true;
            status.entriesMerged += added;
            status.lastMergeAt = Date.now();
            log(`merged ${added} new entries for ${asm.roomId}`);
        } finally {
            if (trackedAsk) {
                trackedAsk.inFlightMerges--;
                if (
                    trackedAsk.doneSignal !== null &&
                    trackedAsk.inFlightMerges === 0
                ) {
                    advanceActiveAsk(
                        trackedAsk,
                        trackedAsk.doneSignal.more
                            ? "done-more"
                            : "done-complete",
                    );
                }
            }
        }
    }

    const onToDevice = (payload: ReceivedToDevice): void => {
        const type = payload.message.type;
        if (type === INDEX_SYNC_INFO) {
            handleInfo(payload);
            return;
        }
        const run =
            type === INDEX_SYNC_PROBE
                ? handleProbe
                : type === INDEX_SYNC_REQUEST
                  ? answer
                  : type === INDEX_SYNC_BLOCK
                    ? receive
                    : type === INDEX_SYNC_REDACTIONS
                      ? receiveRedactions
                      : type === INDEX_SYNC_DONE
                        ? handleDone
                        : null;
        run?.(payload).catch(warn);
    };

    // A phone app is resumed far more often than started: ask again when the
    // page comes back, if the last ask is old.
    const onVisible = (): void => {
        if (document.hidden) return;
        const last = status.lastAskAt ?? 0;
        if (Date.now() - last < REASK_ON_VISIBLE_MS) return;
        later(() => void ask(false).catch(warn), FIRST_ASK_DELAY_MS);
    };
    document.addEventListener("visibilitychange", onVisible);

    client.on(
        ClientEvent.ReceivedToDeviceMessage as never,
        onToDevice as never,
    );
    status = { ...freshStatus(), attached: true };
    askNow = () => ask(true);
    // The crawler starts at once; let the first question go out before it
    // spends a server request on something a peer may hold.
    holdBackfill(Date.now() + FIRST_ASK_DELAY_MS + 5_000);
    later(() => void ask(false).catch(warn), FIRST_ASK_DELAY_MS);
    return () => {
        stopped = true;
        askNow = null;
        clearActiveAsk();
        activeProbeCancel?.();
        probes.clear();
        document.removeEventListener("visibilitychange", onVisible);
        status.attached = false;
        client.off(
            ClientEvent.ReceivedToDeviceMessage as never,
            onToDevice as never,
        );
        for (const timer of timers) clearTimeout(timer);
        timers.clear();
        requests.clear();
        assemblies.clear();
    };
}
