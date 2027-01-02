/**
 * Matrix widget host: the sanctioned SDK boundary for room widgets (see
 * docs/architecture/widgets.md). It is the only place that runs a
 * matrix-widget-api `ClientWidgetApi`, feeds it room events, and reads or
 * writes the `im.vector.modular.widgets` / `m.widget` room state. Everything
 * the widget may do is gated by the capabilities the user approved. The
 * driver below defaults to the room the widget was mounted in, and reaches
 * other rooms only when a timeline capability (MSC2762) covers them.
 */
import {
    ClientEvent,
    ClientPrefix,
    Direction,
    Filter,
    MatrixError,
    MatrixEvent,
    MatrixEventEvent,
    Method,
    RoomEvent,
    RoomStateEvent,
    type MatrixClient,
    type Room,
    UnsupportedStickyEventsEndpointError,
} from "matrix-js-sdk";
import {
    ClientWidgetApi,
    OpenIDRequestState,
    type SimpleObservable,
    Symbols,
    WidgetApiFromWidgetAction,
    Widget,
    WidgetDriver,
    type Capability,
    type IGetMediaConfigResult,
    type IModalWidgetOpenRequestData,
    type IModalWidgetReturnData,
    type IOpenIDUpdate,
    type IReadEventRelationsResult,
    type IRoomAccountData,
    type IRoomEvent,
    type ISearchUserDirectoryResult,
    type IRtcLivekitDelegateDelayedLeaveFromWidgetRequestData,
    type IRtcLivekitDelegateDelayedLeaveFromWidgetResponseData,
    type IRtcLivekitGetTokenFromWidgetRequestData,
    type IRtcLivekitGetTokenFromWidgetResponseData,
    type IRtcTransport,
    type IRtcTransportsResult,
    type ISendDelayedEventDetails,
    type ISendEventDetails,
    type IStickerActionRequestData,
    type IStickyActionResponseData,
    type ITurnServer,
    type IWidgetApiErrorResponseDataDetails,
    type IWidgetApiRequest,
} from "matrix-widget-api";
import { parseMatrixLink } from "$lib/utils/matrixLinks";
import {
    getRoomDisplayName,
    holdSlidingSyncRoom,
    sendDelayedRoomEvent,
    updateDelayedEvent,
} from "$lib/matrix/client";
import {
    captureClient,
    getClient,
    ownedClient,
    ownedClientOrThrow,
} from "$lib/matrix/runtime";
import type { ClientOwnership } from "$lib/utils/clientGeneration";
import { bypassProxyFor, configuredRtcFoci } from "$lib/matrix/livekitCall";
import { readStateOnce } from "$lib/matrix/slidingSync";
import { isSlidingSyncUnsupportedError } from "$lib/utils/slidingSyncHelpers";
import { raceWithTimeout } from "$lib/utils/fullIndexProgress";
import { mxcToHttp, fetchMediaBytes, uploadContent } from "$lib/matrix/media";
import { widgetUploadBodyToFile } from "$lib/utils/widgetUpload";
import {
    relationsLimit,
    relationsServerType,
} from "$lib/utils/widgetRelations";
import {
    buildStateQuery,
    createStateReader,
    type ServerStateEvent,
    type StateReader,
} from "$lib/utils/widgetStateQuery";
import {
    WIDGET_STATE_TYPES,
    type RoomWidget,
} from "$lib/utils/widgetStateParse";
import {
    APP_CLIENT_ID,
    WIDGET_STATE_TYPE,
    addBundleWidget,
    addBundleWidgetFromFileContent,
    addRoomWidget,
    canManageWidgets,
    isWidgetStateType,
    listRoomWidgets,
    listWidgetTargetRooms,
    loadWidgetBundleHtml,
    onRoomWidgetsChange,
    prepareBundleFromBytes,
    removeRoomWidget,
    roomLabelFor,
    updateBundleWidget,
    uploadWidgetIcon,
    widgetUrlContext,
} from "$lib/matrix/widgetState";

export {
    addBundleWidget,
    addBundleWidgetFromFileContent,
    addRoomWidget,
    canManageWidgets,
    listRoomWidgets,
    listWidgetTargetRooms,
    loadWidgetBundleHtml,
    onRoomWidgetsChange,
    prepareBundleFromBytes,
    removeRoomWidget,
    roomLabelFor,
    updateBundleWidget,
    uploadWidgetIcon,
    widgetUrlContext,
};
import { widgetClosed, widgetOpened } from "$lib/stores/richPresence.svelte";
import { WIDGET_LAUNCH_ACTION } from "$lib/utils/widgetLaunch";
import { framePoster, type FramePost } from "$lib/utils/widgetFrameRelay";
import {
    STICKY_MAX_DURATION_MS,
    activeStickyEvents,
    emulateStickyMarker,
} from "$lib/utils/stickyEmulation";
import {
    ENCRYPTED_BUCKET,
    MESSAGE_BUCKET_PREFIX,
    UNREADABLE_BUCKET,
    WidgetHistoryCache,
    historyCacheKey,
    type HistoryEntry,
    type HistoryFloor,
    type HistoryItem,
} from "$lib/utils/widgetHistoryCache";
import { historyPageSize } from "$lib/utils/widgetHistoryPage";
import { createSerialQueue, type SerialQueue } from "$lib/utils/serialQueue";

export type {
    IModalWidgetOpenRequestData,
    IModalWidgetOpenRequestDataButton,
    IModalWidgetReturnData,
    ModalButtonID,
} from "matrix-widget-api";

/** Upper bound for a widget-initiated media download. */
const MAX_WIDGET_DOWNLOAD_BYTES = 100 * 1024 * 1024;

/** Bounded memory for the event ids a live feed has already delivered. */
const FED_ID_LIMIT = 500;
/** History pages read to rebuild sticky state on a server without MSC4354. */
const STICKY_HISTORY_PAGES = 10;
const STICKY_HISTORY_PAGE_SIZE = 100;

/**
 * MSC4195 (LiveKit RTC) unstable prefix used by the MSC4533 widget actions as
 * a fallback when the homeserver does not advertise `org.matrix.msc4195.stable`.
 */
const MSC4195_UNSTABLE_PREFIX = `${ClientPrefix.Unstable}/io.element.msc4195`;

/**
 * Capabilities Zam does not implement are dropped before the user is asked,
 * so a prompt never offers something the driver would then reject. Every
 * MSC4533 capability is implemented, so this list is empty. Room account data
 * is supported for the widget's own room only.
 */
const UNSUPPORTED_CAPABILITY_PREFIXES: readonly string[] = [];

export function isSupportedCapability(cap: string): boolean {
    return !UNSUPPORTED_CAPABILITY_PREFIXES.some((p) => cap.startsWith(p));
}

function rememberId(set: Set<string>, id: string): void {
    set.add(id);
    if (set.size > FED_ID_LIMIT) {
        const oldest = set.values().next().value;
        if (oldest !== undefined) set.delete(oldest);
    }
}

/**
 * The event as a widget sees it. getEffectiveEvent returns a fresh object, so
 * the emulated sticky marker never touches the SDK's own event.
 */
function toRaw(event: MatrixEvent): IRoomEvent {
    return emulateStickyMarker(
        event.getEffectiveEvent() as unknown as IRoomEvent,
    );
}

export type { ServerStateEvent };

/**
 * The state events of one type (and, when given, one state key), shaped as
 * widget-API room events for `roomId`. Pure, so the widget read path is testable.
 */
export function filterStateEvents(
    events: readonly ServerStateEvent[],
    roomId: string,
    eventType: string,
    stateKey: string | undefined,
): IRoomEvent[] {
    return events
        .filter(
            (e) =>
                e.type === eventType &&
                (stateKey === undefined || e.state_key === stateKey),
        )
        .map((e) => ({
            type: e.type,
            state_key: e.state_key,
            event_id: e.event_id ?? "",
            sender: e.sender ?? "",
            origin_server_ts: e.origin_server_ts ?? 0,
            content: e.content,
            unsigned: e.unsigned ?? {},
            room_id: roomId,
        }));
}

/** How long one server state read is shared by the reads around it. */
const STATE_FETCH_TTL_MS = 2000;
/** Full room states downloaded at once, when the server gives no filtered one. */
const MAX_STATE_READS = 4;
/**
 * The SDK sets no limit for a full state download. One that hangs would hold
 * its slot and every later read of its room, for all widgets. Long enough for
 * a big room on a slow connection.
 */
const FULL_STATE_TIMEOUT_MS = 180_000;

/**
 * Runs tasks with at most `max` in flight; the rest wait in order. Pure, so
 * the limit is testable on its own.
 */
export function concurrencyLimit(
    max: number,
): <T>(task: () => Promise<T>) => Promise<T> {
    let active = 0;
    const queue: Array<() => void> = [];
    const next = () => {
        if (active < max) queue.shift()?.();
    };
    return <T>(task: () => Promise<T>) =>
        new Promise<T>((resolve, reject) => {
            const run = () => {
                active++;
                Promise.resolve()
                    .then(task)
                    .then(resolve, reject)
                    .finally(() => {
                        active--;
                        next();
                    });
            };
            if (active < max) run();
            else queue.push(run);
        });
}

// ---------------------------------------------------------------------------
// Timeline and state reads.
// ---------------------------------------------------------------------------

/** One per client, for all its widgets: they share the request's conn_id. */
let stateReaders = new WeakMap<MatrixClient, StateReader>();

/** Forgets every shared state read (tests). */
export function clearWidgetStateReads(): void {
    stateReaders = new WeakMap();
}

function stateReader(client: MatrixClient): StateReader {
    let reader = stateReaders.get(client);
    if (!reader) {
        const limit = concurrencyLimit(MAX_STATE_READS);
        // A request can wait its turn past a sign-out or account switch.
        const assertInUse = () => {
            if (getClient() !== client)
                throw new Error("the client is no longer in use");
        };
        reader = createStateReader({
            fetchFiltered: async (wants) => {
                assertInUse();
                return readStateOnce(client, buildStateQuery(wants));
            },
            fetchFull: (roomId) =>
                limit(async () => {
                    assertInUse();
                    return raceWithTimeout(
                        client.roomState(roomId),
                        FULL_STATE_TIMEOUT_MS,
                    );
                }),
            isUnsupported: isSlidingSyncUnsupportedError,
            ttlMs: STATE_FETCH_TTL_MS,
        });
        stateReaders.set(client, reader);
    }
    return reader;
}

/** What a widget asks for in one timeline read of one room. */
interface TimelineQuery {
    eventType: string;
    msgtype?: string;
    stateKey?: string;
    /** 0 means no limit. */
    limit: number;
    since?: string;
}

/**
 * Events one timeline read of one room may receive from the server, so a widget
 * cannot make the client scan forever. The next read goes on where this one
 * stopped. Counted in events, because servers cap their pages differently.
 */
const BACKFILL_MAX_EVENTS = 12_500;
/** The same limit for a server that sends nearly empty pages. */
const BACKFILL_MAX_PAGES = 130;
/** Cached events decrypted together, when an earlier read had no time for it. */
const CACHED_DECRYPT_BATCH = 500;
/**
 * How long a read of one history keeps the next one waiting. Longer than the
 * read's own budget, so only a request that hangs gets this far.
 */
const HISTORY_TURN_TIMEOUT_MS = 10_000;
/**
 * What an encrypted room's shared history leaves out: frequent types that are
 * never encrypted. A read of one of them has a history of its own.
 */
const SHARED_HISTORY_SKIPS: readonly string[] = [
    "m.room.member",
    "m.reaction",
    "m.room.redaction",
    "m.call.member",
    "org.matrix.msc3401.call.member",
    "m.room.server_acl",
];
/**
 * Wall-clock budget for the backfill of one widget read call, shared by every
 * room it covers. Widgets give up after 15 s, so the read returns what it has
 * found once this much time has passed.
 */
const BACKFILL_BUDGET_MS = 6000;

/** Whether `e` is an event the query asks for. Only decrypted events match. */
function matchesTimelineQuery(e: MatrixEvent, q: TimelineQuery): boolean {
    if (e.getType() !== q.eventType) return false;
    // The SDK turns an event it cannot decrypt into an m.room.message with an
    // error text, which a widget would take for a real message.
    if (e.isDecryptionFailure()) return false;
    if (q.msgtype !== undefined && e.getContent().msgtype !== q.msgtype)
        return false;
    if (q.stateKey !== undefined && e.getStateKey() !== q.stateKey)
        return false;
    return true;
}

/**
 * The matches in the loaded live timeline of a room. `matched` is oldest
 * first and holds every match after `since` (or all of them when `since` is
 * not loaded).
 */
interface LocalTimelineRead {
    matched: MatrixEvent[];
    sinceLoaded: boolean;
}

/**
 * Combines the loaded timeline with extra live events the SDK left out of it
 * (redactions whose target is no longer loaded), oldest first and by id.
 */
function mergeTimelineEvents(
    timeline: readonly MatrixEvent[],
    extra: readonly MatrixEvent[],
): MatrixEvent[] {
    if (extra.length === 0) return timeline as MatrixEvent[];
    const seen = new Set<string>();
    const out: Array<{ event: MatrixEvent; order: number }> = [];
    let order = 0;
    for (const event of [...timeline, ...extra]) {
        const id = event.getId();
        if (id) {
            if (seen.has(id)) continue;
            seen.add(id);
        }
        out.push({ event, order: order++ });
    }
    return out
        .sort((a, b) => a.event.getTs() - b.event.getTs() || a.order - b.order)
        .map((it) => it.event);
}

function readLocalTimeline(
    room: Room,
    q: TimelineQuery,
    extraEvents: readonly MatrixEvent[] = [],
): LocalTimelineRead {
    const timeline = room.getLiveTimeline().getEvents();
    const all =
        extraEvents.length > 0
            ? mergeTimelineEvents(timeline, extraEvents)
            : timeline;
    const idx = q.since ? all.findIndex((e) => e.getId() === q.since) : -1;
    const candidates = idx >= 0 ? all.slice(idx + 1) : all;
    return {
        matched: candidates.filter((e) => matchesTimelineQuery(e, q)),
        sinceLoaded: idx >= 0,
    };
}

/**
 * Keeps the events a read asks for from an oldest-first list. Without `since`
 * these are the newest `limit`; with it, the oldest `limit` after `since`.
 */
function capTimeline(events: MatrixEvent[], q: TimelineQuery): MatrixEvent[] {
    const cap = q.limit > 0 ? q.limit : Number.POSITIVE_INFINITY;
    return q.since
        ? events.slice(0, cap)
        : events.slice(Math.max(0, events.length - cap));
}

/**
 * One event the backfill holds: its id, and the mapped event (decryption
 * attempted). The history cache stores these.
 */
interface CachedTimelineEvent extends HistoryItem {
    event: MatrixEvent;
}

/** Whether decryption of `e` is still to come, so its real type is unknown. */
function awaitsDecryption(e: MatrixEvent): boolean {
    return e.getType() === "m.room.encrypted" && !e.isRedacted();
}

/** What a cached event counts as when the cache has to make room. */
function historyBucket({ event }: CachedTimelineEvent): string {
    if (awaitsDecryption(event)) return ENCRYPTED_BUCKET;
    const type = event.getType();
    if (event.isDecryptionFailure() || type === "m.room.encrypted")
        return UNREADABLE_BUCKET;
    return type === "m.room.message"
        ? `${MESSAGE_BUCKET_PREFIX}${event.getContent().msgtype}`
        : type;
}

/**
 * Server history that backfill reads have fetched, per room, user and server
 * filter. A repeated read fetches only what is newer than the cached history
 * and then continues older from where the cached scan stopped. Entries belong
 * to the client that fetched them (the cache drops any other client's).
 */
const widgetHistory = new WidgetHistoryCache<CachedTimelineEvent, MatrixClient>(
    historyBucket,
);
/**
 * One read at a time per history: two at once would fetch the same pages, and
 * the last to finish would throw away what the other found.
 */
let historyQueues = new WeakMap<MatrixClient, Map<string, SerialQueue>>();
/** Reads under way: a live redaction has to reach what they have fetched. */
const openReads = new Set<BackfillCtx>();

/** Cap per room on live redactions remembered outside the loaded timeline. */
const DROPPED_REDACTION_LIMIT = 400;
/**
 * Live redactions the SDK left out of a room's loaded timeline: a redaction
 * whose target is not in the room is dropped by `eventShouldLiveIn` when
 * threads are enabled. Widget reads still need them, since backfill only
 * walks history older than the loaded timeline.
 */
let droppedRedactions = new WeakMap<MatrixClient, Map<string, MatrixEvent[]>>();
const observedRedactionListeners = new WeakMap<
    MatrixClient,
    (event: MatrixEvent) => void
>();
let observedClient: MatrixClient | null = null;

/** Drops every cached history (tests, and when the client changes). */
export function clearWidgetHistoryCache(): void {
    detachHistoryObserver();
    widgetHistory.clear();
    historyQueues = new WeakMap();
    droppedRedactions = new WeakMap();
}

function roomHistoryPrefix(client: MatrixClient, roomId: string): string {
    return `${client.getUserId() ?? ""}|${roomId}|`;
}

/** The event a redaction targets, from top-level or content (room v11). */
function redactionTargetId(event: MatrixEvent): string | undefined {
    const raw = event.event as { redacts?: unknown } | undefined;
    if (typeof raw?.redacts === "string" && raw.redacts) return raw.redacts;
    const content = event.getContent() as { redacts?: unknown };
    return typeof content.redacts === "string" && content.redacts
        ? content.redacts
        : undefined;
}

/** Applies a redaction to every cached or just fetched event it targets in `roomId`. */
function applyRedactionToHistory(
    client: MatrixClient,
    roomId: string,
    room: Room,
    redaction: MatrixEvent,
): void {
    const targetId = redactionTargetId(redaction);
    if (!targetId) return;
    const apply = (item: CachedTimelineEvent) => {
        if (item.id !== targetId || item.event.isRedacted()) return;
        item.event.makeRedacted(redaction, room);
    };
    widgetHistory.forEachItem(roomHistoryPrefix(client, roomId), client, apply);
    for (const read of openReads)
        if (
            read.client === client &&
            read.room.roomId === roomId &&
            // Holds nothing but redactions, and would call this for each.
            read.q.eventType !== "m.room.redaction"
        )
            read.fetched.forEach(apply);
}

/**
 * A fresh server copy of an event the cache holds is redacted. Replace the
 * cached event, since the server content is authoritative.
 */
function refreshCachedRedactedOverlap(
    client: MatrixClient,
    room: Room,
    eventId: string,
    raw: unknown,
): void {
    const unsigned = (raw as { unsigned?: { redacted_because?: unknown } })
        ?.unsigned;
    if (!unsigned?.redacted_because) return;
    const replacement = new MatrixEvent({
        ...(raw as Record<string, unknown>),
        room_id: room.roomId,
    } as never);
    const prefix = roomHistoryPrefix(client, room.roomId);
    widgetHistory.forEachItem(prefix, client, (item) => {
        if (item.id === eventId) item.event = replacement;
    });
}

function rememberDroppedRedaction(
    client: MatrixClient,
    roomId: string,
    event: MatrixEvent,
): void {
    let byRoom = droppedRedactions.get(client);
    if (!byRoom) {
        byRoom = new Map();
        droppedRedactions.set(client, byRoom);
    }
    let list = byRoom.get(roomId);
    if (!list) {
        list = [];
        byRoom.set(roomId, list);
    }
    const id = event.getId();
    if (id && list.some((e) => e.getId() === id)) return;
    list.push(event);
    if (list.length > DROPPED_REDACTION_LIMIT) list.shift();
}

function droppedRedactionsFor(
    client: MatrixClient,
    roomId: string,
): readonly MatrixEvent[] {
    return droppedRedactions.get(client)?.get(roomId) ?? [];
}

/** Keeps cached history and dropped-redaction reads in step with live events. */
function handleLiveClientEvent(client: MatrixClient, event: MatrixEvent): void {
    if (event.getType() !== "m.room.redaction") return;
    const roomId = event.getRoomId();
    if (!roomId) return;
    const getRoom = (client as { getRoom?: MatrixClient["getRoom"] }).getRoom;
    const room = typeof getRoom === "function" ? client.getRoom(roomId) : null;
    if (room) applyRedactionToHistory(client, roomId, room, event);
    const id = event.getId();
    if (!id) return;
    const timeline =
        room &&
        typeof (room as { getLiveTimeline?: unknown }).getLiveTimeline ===
            "function"
            ? room.getLiveTimeline().getEvents()
            : [];
    if (!timeline.some((e) => e.getId() === id))
        rememberDroppedRedaction(client, roomId, event);
}

function detachHistoryObserver(): void {
    if (!observedClient) return;
    const listener = observedRedactionListeners.get(observedClient);
    if (listener) {
        try {
            observedClient.off(ClientEvent.Event as never, listener as never);
        } catch {
            /* the client is already torn down */
        }
    }
    observedClient = null;
}

function ensureHistoryObserver(client: MatrixClient): void {
    const emitter = client as unknown as {
        on?: (ev: string, fn: (event: MatrixEvent) => void) => void;
        off?: (ev: string, fn: (event: MatrixEvent) => void) => void;
        listeners?: (ev: string) => unknown[];
    };
    if (typeof emitter.on !== "function" || typeof emitter.off !== "function")
        return;
    let listener = observedRedactionListeners.get(client);
    if (!listener) {
        listener = (event) => handleLiveClientEvent(client, event);
        observedRedactionListeners.set(client, listener);
    }
    const eventName = ClientEvent.Event as string;
    const alreadyAttached =
        typeof emitter.listeners === "function"
            ? emitter.listeners(eventName).includes(listener)
            : observedClient === client;
    if (alreadyAttached) {
        observedClient = client;
        return;
    }
    if (observedClient && observedClient !== client) detachHistoryObserver();
    emitter.on(eventName, listener);
    observedClient = client;
}

/** One backfill read of one room: what it wants, has found and has spent. */
interface BackfillCtx {
    client: MatrixClient;
    room: Room;
    q: TimelineQuery;
    /** Matches wanted (Infinity with `since`). */
    need: number;
    deadline: number;
    mapper: ReturnType<MatrixClient["getEventMapper"]>;
    /** Every event received by this read. The cache gets them at its end. */
    fetched: CachedTimelineEvent[];
    /** Matches found so far, newest first. */
    matches: MatrixEvent[];
    /** Match ids taken, loaded events included, so none is taken twice. */
    seen: Set<string>;
    /** Server pages and events received, over every phase. */
    pages: number;
    received: number;
    /**
     * Nothing older may be added: `since` was reached, a request failed, or an
     * event was left undecrypted, so the matches below it would hide a gap.
     */
    closed: boolean;
}

/** One server filter over one room's history, from `start` back. */
interface HistoryRange {
    key: string;
    filter: Filter;
    /** Holds every type an encrypted room's reads ask for. */
    shared: boolean;
    /** Every event the server sends is a match. */
    exact: boolean;
    start: string;
}

function historyRange(
    ctx: BackfillCtx,
    start: string,
    shared: boolean,
    types: string[],
): HistoryRange {
    const userId = ctx.client.getUserId();
    const filter = new Filter(userId);
    filter.setDefinition({
        room: {
            timeline: shared
                ? { not_types: [...SHARED_HISTORY_SKIPS] }
                : { types },
        },
    });
    return {
        key: historyCacheKey(
            userId ?? "",
            ctx.room.roomId,
            shared ? ["*encrypted"] : types,
        ),
        filter,
        shared,
        exact: !shared && types.length === 1 && ctx.q.msgtype === undefined,
        start,
    };
}

/** Whether the read still looks for older events. */
function wantsOlder(ctx: BackfillCtx): boolean {
    return !ctx.closed && ctx.matches.length < ctx.need;
}

/**
 * Takes the matches among `items` (newest first), decrypting them first. Once
 * the deadline has passed no more decryption starts, and the scan ends at the
 * first event whose type is therefore unknown.
 */
async function takeMatches(
    ctx: BackfillCtx,
    items: readonly CachedTimelineEvent[],
): Promise<void> {
    const inTime = Date.now() < ctx.deadline;
    if (inTime) {
        const pending: MatrixEvent[] = [];
        for (const { event } of items)
            // The server sends the last edit along, encrypted as well.
            for (const e of [event, event.replacingEvent()])
                if (e && (awaitsDecryption(e) || e.isBeingDecrypted()))
                    pending.push(e);
        // Together, not one by one.
        await Promise.all(
            pending.map((e) => ctx.client.decryptEventIfNeeded(e)),
        );
    }
    for (const { id, event } of items) {
        if (
            (ctx.q.since && id === ctx.q.since) ||
            (!inTime &&
                [event, event.replacingEvent()].some(
                    (e) => e && awaitsDecryption(e),
                ))
        ) {
            ctx.closed = true;
            return;
        }
        if (ctx.seen.has(id) || !matchesTimelineQuery(event, ctx.q)) continue;
        ctx.seen.add(id);
        ctx.matches.push(event);
    }
}

interface HistoryWalk {
    /** Every event fetched, newest first, down to the overlap when there is one. */
    fetched: CachedTimelineEvent[];
    /** Where older history continues; null when nothing older follows. */
    next: string | null;
    /** Set when the walk ended where the room was encrypted: see readHistorySegment. */
    boundary: string | null;
    /** The cached event the walk met, as the server sends it now. */
    overlap?: { id: string; raw: unknown; page: string };
}

/**
 * Pages the server from `from` until the read has its matches, its budget is
 * spent, `since` or the start of the room is reached, or (with `cachedIds`) a
 * cached event turns up. A failed request ends the walk; what came before it
 * counts.
 */
async function walkServer(
    ctx: BackfillCtx,
    range: HistoryRange,
    from: string,
    cachedIds?: ReadonlySet<string>,
): Promise<HistoryWalk> {
    const walk: HistoryWalk = { fetched: [], next: from, boundary: null };
    let pages = 0;
    while (
        walk.next !== null &&
        wantsOlder(ctx) &&
        ctx.pages < BACKFILL_MAX_PAGES &&
        ctx.received < BACKFILL_MAX_EVENTS &&
        Date.now() < ctx.deadline
    ) {
        const page = walk.next;
        let res: Awaited<ReturnType<MatrixClient["createMessagesRequest"]>>;
        try {
            res = await ctx.client.createMessagesRequest(
                ctx.room.roomId,
                page,
                historyPageSize({
                    cached: cachedIds !== undefined,
                    exact: range.exact,
                    wanted: ctx.need - ctx.matches.length,
                    pages: cachedIds ? pages : ctx.pages,
                }),
                Direction.Backward,
                range.filter,
            );
        } catch (e) {
            console.warn(
                "[zam] a widget's history request failed; using the events read so far",
                e,
            );
            ctx.closed = true;
            break;
        }
        pages++;
        ctx.pages++;
        ctx.received += res.chunk.length;
        const batch: CachedTimelineEvent[] = [];
        let encryptedHere = false;
        let sinceHere = false;
        for (const raw of res.chunk) {
            if (cachedIds?.has(raw.event_id)) {
                walk.overlap = { id: raw.event_id, raw, page };
                break;
            }
            if (ctx.q.since && raw.event_id === ctx.q.since) {
                sinceHere = true;
                break;
            }
            if (raw.type === "m.room.encryption" && "state_key" in raw)
                encryptedHere = true;
            const item: CachedTimelineEvent = {
                id: raw.event_id,
                event: ctx.mapper({ ...raw, room_id: ctx.room.roomId }),
                page,
            };
            batch.push(item);
            ctx.fetched.push(item);
        }
        await takeMatches(ctx, batch);
        for (const item of batch) {
            walk.fetched.push(item);
            // A redaction read also repairs any cached events it covers.
            if (item.event.getType() === "m.room.redaction")
                applyRedactionToHistory(
                    ctx.client,
                    ctx.room.roomId,
                    ctx.room,
                    item.event,
                );
        }
        if (walk.overlap) break;
        if (sinceHere) {
            // The page holding `since` is the next one a later read starts from,
            // so its older half is read again then (duplicates drop out).
            ctx.closed = true;
            break;
        }
        // A page with no events, or with no end token, is the start of the room.
        walk.next = res.chunk.length === 0 ? null : (res.end ?? null);
        if (range.shared && encryptedHere && !cachedIds) {
            walk.boundary = walk.next;
            walk.next = null;
        }
    }
    return walk;
}

/**
 * The floor that the cached part of this read ends at. Events that were never
 * decrypted can have any type, so they count for every read. A `since` the
 * entry does not hold may have been dropped from any bucket.
 */
function floorFor(
    entry: HistoryEntry<CachedTimelineEvent>,
    q: TimelineQuery,
): HistoryFloor | undefined {
    const anyBucket = q.since !== undefined && !entry.idSet.has(q.since);
    const isMessage = q.eventType === "m.room.message";
    const exactBucket = !isMessage
        ? q.eventType
        : q.msgtype !== undefined
          ? MESSAGE_BUCKET_PREFIX + q.msgtype
          : null;
    let highest: HistoryFloor | undefined;
    for (const [bucket, floor] of entry.floors) {
        const asked =
            anyBucket ||
            bucket === ENCRYPTED_BUCKET ||
            (exactBucket === null
                ? bucket.startsWith(MESSAGE_BUCKET_PREFIX)
                : bucket === exactBucket);
        if (asked && (!highest || floor.depth < highest.depth)) highest = floor;
    }
    return highest;
}

/**
 * Reads one range: the events newer than the cached ones, then the cached
 * ones, then older ones from where the cache ends. What is new is stored.
 *
 * Returns the token where the range ends although the read wants more, else
 * null. That is where the room was encrypted: below it the shared filter would
 * download every plain message, so the caller goes on with a narrow filter.
 */
async function readHistorySegment(
    ctx: BackfillCtx,
    range: HistoryRange,
    queuedSeq: number,
): Promise<string | null> {
    const { client, q } = ctx;
    const entry = widgetHistory.get(range.key, client);
    let newer: CachedTimelineEvent[] = [];
    let at = 0;
    let overlapPage = range.start;
    // Another read may have made this check while this one waited its turn.
    if (
        !entry ||
        entry.headToken !== range.start ||
        entry.checkedSeq < queuedSeq
    ) {
        const top = await walkServer(ctx, range, range.start, entry?.idSet);
        if (!entry || !top.overlap) {
            // Not connected to the cached events, so it can only replace them.
            // When the budget did not reach them, no later read will: the
            // distance only grows.
            const outOfReach = top.next !== null && wantsOlder(ctx);
            widgetHistory.putIfLarger(
                range.key,
                client,
                {
                    events: top.fetched,
                    olderToken: top.next,
                    boundary: top.boundary,
                    headToken: range.start,
                },
                outOfReach,
            );
            return wantsOlder(ctx) ? top.boundary : null;
        }
        const { id, raw, page } = top.overlap;
        refreshCachedRedactedOverlap(client, ctx.room, id, raw);
        newer = top.fetched;
        at = entry.events.findIndex((it) => it.id === id);
        overlapPage = page;
    }

    const floor = floorFor(entry, q);
    const end = floor ? floor.depth : entry.events.length;
    for (let i = at; i < end && wantsOlder(ctx); i += CACHED_DECRYPT_BATCH)
        await takeMatches(
            ctx,
            entry.events.slice(i, Math.min(i + CACHED_DECRYPT_BATCH, end)),
        );

    let older: CachedTimelineEvent[] = [];
    let { olderToken, boundary } = entry;
    let below = boundary;
    if (wantsOlder(ctx)) {
        if (floor) {
            // Dropped for lack of room, so there is none to store them now.
            below = (
                await walkServer(
                    ctx,
                    range,
                    floor.depth <= at ? overlapPage : floor.token,
                )
            ).boundary;
        } else if (olderToken !== null) {
            const walk = await walkServer(ctx, range, olderToken);
            older = walk.fetched;
            olderToken = walk.next;
            below = boundary = walk.boundary;
        }
    }
    widgetHistory.store(range.key, client, entry, {
        at,
        overlapPage,
        newer,
        older,
        olderToken,
        boundary,
        headToken: range.start,
    });
    return wantsOlder(ctx) ? below : null;
}

/** readHistorySegment, after the reads of the same history before it. */
function readInTurn(
    ctx: BackfillCtx,
    range: HistoryRange,
): Promise<string | null> {
    let queues = historyQueues.get(ctx.client);
    if (!queues) historyQueues.set(ctx.client, (queues = new Map()));
    let queue = queues.get(range.key);
    if (!queue) {
        queue = createSerialQueue({ timeoutMs: HISTORY_TURN_TIMEOUT_MS });
        queues.set(range.key, queue);
    }
    const queuedSeq = widgetHistory.mark();
    return queue.run(() => readHistorySegment(ctx, range, queuedSeq));
}

/**
 * The matching events older than the loaded timeline of `room`, oldest first,
 * read from the server with a type filter, and from the history cache where it
 * holds them. Read-only: nothing is added to the room's timeline. Empty when
 * the start of the room is loaded, when the loaded events already hold `limit`
 * matches (without `since`), or when `since` is loaded. No page starts after
 * `deadline` (a `Date.now()` value). The matches are the newest ones without a
 * gap, and fewer than asked for when the budget ran out or a request failed:
 * the next read goes on from there.
 *
 * In an encrypted room the server cannot filter by the real type, so all reads
 * share one history of everything that may matter to a widget.
 */
async function backfillTimeline(
    client: MatrixClient,
    room: Room,
    local: LocalTimelineRead,
    q: TimelineQuery,
    deadline: number,
): Promise<MatrixEvent[]> {
    // Within `since` everything after it is loaded, so nothing older is needed.
    if (q.since && local.sinceLoaded) return [];
    const cap = q.limit > 0 ? q.limit : Number.POSITIVE_INFINITY;
    if (!q.since && local.matched.length >= cap) return [];
    // A null token means the start of the room is already loaded.
    const start = room.getLiveTimeline().getPaginationToken(Direction.Backward);
    if (!start) return [];
    const ctx: BackfillCtx = {
        client,
        room,
        q,
        // With `since` every match back to it is wanted, so the scan runs to it.
        need: q.since ? Number.POSITIVE_INFINITY : cap - local.matched.length,
        deadline,
        // Not re-emitted: these old events must not reach the app's own
        // decryption listeners (unread counts and the like). Not decrypted
        // either: takeMatches does that while there is time.
        mapper: client.getEventMapper({ preventReEmit: true, decrypt: false }),
        fetched: [],
        matches: [],
        seen: new Set(local.matched.map((e) => e.getId() ?? "")),
        pages: 0,
        received: 0,
        closed: false,
    };
    const types = [q.eventType];
    // Encrypted events keep the type m.room.encrypted on the server, so they
    // are fetched too and matched after decryption. Redactions are never
    // encrypted, and decrypting a whole room's history to find the few
    // redactions in it was most of the cost of a redaction read.
    const encrypted = client.isRoomEncrypted(room.roomId);
    if (encrypted && q.eventType !== "m.room.redaction")
        types.push("m.room.encrypted");
    openReads.add(ctx);
    try {
        let from: string | null = start;
        if (encrypted && !SHARED_HISTORY_SKIPS.includes(q.eventType))
            from = await readInTurn(ctx, historyRange(ctx, from, true, types));
        if (from !== null)
            await readInTurn(ctx, historyRange(ctx, from, false, types));
    } catch (e) {
        console.warn(
            "[zam] widget timeline backfill failed; using the loaded timeline",
            e,
        );
        return [];
    } finally {
        openReads.delete(ctx);
    }
    // One that was redacted meanwhile may have lost its type.
    return ctx.matches
        .filter((e) => matchesTimelineQuery(e, q))
        .slice(0, ctx.need)
        .reverse();
}

// ---------------------------------------------------------------------------
// The driver.
// ---------------------------------------------------------------------------

interface DriverDeps {
    /** The room the widget is mounted in (the viewed room). */
    roomId: string;
    owner: ClientOwnership<MatrixClient>;
    /**
     * Whether a timeline capability (MSC2762) covers `roomId`, as the widget
     * API reports it. The viewed room is always allowed without it.
     */
    canUseRoom(roomId: string): boolean;
    /** Whether the widget holds a timeline capability naming `roomId` itself (not `*`). */
    hasExplicitTimeline(roomId: string): boolean;
    requestCapabilities(requested: Set<string>): Promise<Set<string>>;
    requestOpenId(): Promise<boolean>;
    onUnsupportedCapabilities?(caps: string[]): void;
    onNavigate?(uri: string): Promise<void>;
}

/**
 * Answers the widget API. The viewed room is the default for every call that
 * names no room. Any other room is reachable only when a timeline capability
 * covers it (the widget API checks this too; the driver checks again, since
 * explicit room lists reach it unchecked). Methods that touch the SDK go
 * through the captured owner, so a widget that outlives its account gets an
 * error instead of acting on the successor's client.
 */
/**
 * Resolves an encrypted sendToDevice content map into one (payload, targets)
 * group per distinct payload object. `*` expands to every known device of the
 * user that the map does not name explicitly; the sender's own device is left
 * out. Pure, so the expansion can be tested without a client.
 */
function planEncryptedToDevice(
    contentMap: { [userId: string]: { [deviceId: string]: object } },
    known: ReadonlyMap<string, ReadonlyMap<string, unknown>>,
    self: { userId: string | null; deviceId: string | null },
): { payload: object; targets: { userId: string; deviceId: string }[] }[] {
    const groups = new Map<object, { userId: string; deviceId: string }[]>();
    const add = (payload: object, userId: string, deviceId: string) => {
        if (userId === self.userId && deviceId === self.deviceId) return;
        let targets = groups.get(payload);
        if (!targets) {
            targets = [];
            groups.set(payload, targets);
        }
        targets.push({ userId, deviceId });
    };
    for (const [userId, devices] of Object.entries(contentMap)) {
        const wildcard = devices["*"];
        const explicit = Object.entries(devices).filter(([id]) => id !== "*");
        if (wildcard !== undefined) {
            const named = new Set(explicit.map(([id]) => id));
            for (const deviceId of known.get(userId)?.keys() ?? []) {
                if (!named.has(deviceId)) add(wildcard, userId, deviceId);
            }
        }
        for (const [deviceId, payload] of explicit) {
            add(payload, userId, deviceId);
        }
    }
    return [...groups].map(([payload, targets]) => ({ payload, targets }));
}

export class ZamWidgetDriver extends WidgetDriver {
    private readonly deps: DriverDeps;
    /** Rooms the widget named in a request. Only these are read from the server. */
    private readonly namedRooms = new Set<string>();

    constructor(deps: DriverDeps) {
        super();
        this.deps = deps;
        try {
            ensureHistoryObserver(this.client());
        } catch {
            // A read attaches the observer once a client is owned.
        }
    }

    private client(): MatrixClient {
        return ownedClientOrThrow(this.deps.owner);
    }

    /**
     * Records the rooms a request names explicitly (not through `*`). Called
     * for every incoming request before the widget API handles it.
     */
    noteNamedRooms(roomIds: readonly string[]): void {
        for (const id of roomIds) {
            if (id !== Symbols.AnyRoom) this.namedRooms.add(id);
        }
    }

    /**
     * Whether the state of `roomId` is read from the server. Only the viewed
     * room and rooms the widget named (or holds an explicit timeline
     * capability for) are. Rooms reached only through `*` answer from the
     * local room state, which costs no request. Sliding sync keeps widget
     * state types out of that local state, so such answers may be partial.
     */
    private readsStateFromServer(roomId: string): boolean {
        return (
            roomId === this.deps.roomId ||
            this.namedRooms.has(roomId) ||
            this.deps.hasExplicitTimeline(roomId)
        );
    }

    /** Whether the widget may read or act on `roomId`. */
    canAccessRoom(roomId: string): boolean {
        return roomId === this.deps.roomId || this.deps.canUseRoom(roomId);
    }

    /**
     * The room a call acts on: the viewed room when none is named, and a
     * named room only when it is accessible. Wildcards are not a room to act on.
     */
    private resolveRoom(requested: string | null | undefined): string {
        if (!requested) return this.deps.roomId;
        if (requested === Symbols.AnyRoom || !this.canAccessRoom(requested))
            throw new Error("widget may not act on this room");
        return requested;
    }

    /**
     * The rooms a read names. No list means the viewed room; `*` in the list
     * means every joined room. Rooms the widget cannot access are dropped.
     */
    private expandRoomIds(
        roomIds: readonly string[] | null | undefined,
    ): string[] {
        if (!roomIds) return [this.deps.roomId];
        const out = new Set<string>();
        for (const id of roomIds) {
            if (id === Symbols.AnyRoom) {
                for (const joined of this.getKnownRooms()) out.add(joined);
            } else {
                out.add(id);
            }
        }
        return [...out].filter((id) => this.canAccessRoom(id));
    }

    /** The viewed room plus the user's joined rooms, for wildcard reads. */
    override getKnownRooms(): string[] {
        const joined = ownedClient(this.deps.owner)
            ?.getRooms()
            .filter((r) => r.getMyMembership() === "join")
            .map((r) => r.roomId);
        return [...new Set([this.deps.roomId, ...(joined ?? [])])];
    }

    /**
     * A Matrix API error from the driver reaches the widget with its status and
     * errcode (rate limits are read this way), as Element passes them on.
     */
    override processError(
        error: unknown,
    ): IWidgetApiErrorResponseDataDetails | undefined {
        if (!(error instanceof MatrixError)) return undefined;
        return { matrix_api_error: error.asWidgetApiErrorData() };
    }

    override async validateCapabilities(
        requested: Set<Capability>,
    ): Promise<Set<Capability>> {
        const supported = new Set<string>();
        const unsupported: string[] = [];
        for (const cap of requested) {
            if (isSupportedCapability(cap)) supported.add(cap);
            else unsupported.push(cap);
        }
        // Said out loud: a widget that insists on one of these shows its own
        // "missing permissions" screen, and asking again can never fix that.
        if (unsupported.length > 0)
            this.deps.onUnsupportedCapabilities?.(unsupported);
        if (supported.size === 0) return new Set();
        try {
            const approved = await this.deps.requestCapabilities(
                new Set(supported),
            );
            if (!ownedClient(this.deps.owner)) return new Set();
            return new Set([...approved].filter((c) => supported.has(c)));
        } catch (e) {
            console.warn("[zam] widget capability request failed", e);
            return new Set();
        }
    }

    override async sendEvent(
        eventType: string,
        content: unknown,
        stateKey: string | null = null,
        roomId: string | null = null,
    ): Promise<ISendEventDetails> {
        const target = this.resolveRoom(roomId);
        const client = this.client();
        if (eventType === "m.room.redaction" && stateKey === null) {
            // Through the SDK's redaction call, as Element does, not as a raw event.
            const body = (content ?? {}) as {
                redacts?: unknown;
                reason?: unknown;
            };
            if (typeof body.redacts !== "string" || !body.redacts)
                throw new Error(
                    "a redaction needs the id of the event to redact",
                );
            const reason =
                typeof body.reason === "string" && body.reason
                    ? body.reason
                    : undefined;
            const redacted = await client.redactEvent(
                target,
                body.redacts,
                undefined,
                reason ? { reason } : undefined,
            );
            // The redacted event can be room state.
            stateReader(client).forget(target);
            return { roomId: target, eventId: redacted.event_id };
        }
        const res =
            stateKey === null
                ? await client.sendEvent(
                      target,
                      eventType as never,
                      content as never,
                  )
                : await client.sendStateEvent(
                      target,
                      eventType as never,
                      content as never,
                      stateKey,
                  );
        // So the widget reads back what it wrote.
        if (stateKey !== null) stateReader(client).forget(target);
        return { roomId: target, eventId: res.event_id };
    }

    /**
     * MSC4354 sticky event. A server without sticky events gets an ordinary
     * event instead, as the SDK does for its own call declines: peers on the
     * live timeline still see it, it is just not replayed to late joiners.
     */
    override async sendStickyEvent(
        stickyDurationMs: number,
        eventType: string,
        content: unknown,
        roomId: string | null = null,
    ): Promise<ISendEventDetails> {
        const target = this.resolveRoom(roomId);
        const client = this.client();
        try {
            const res = await client._unstable_sendStickyEvent(
                target,
                stickyDurationMs,
                null,
                eventType as never,
                content as never,
            );
            return { roomId: target, eventId: res.event_id };
        } catch (e) {
            if (!(e instanceof UnsupportedStickyEventsEndpointError)) throw e;
            return this.sendEvent(eventType, content, null, target);
        }
    }

    /** MSC4140 delayed event (timeline or state). */
    override async sendDelayedEvent(
        delay: number,
        eventType: string,
        content: unknown,
        stateKey: string | null = null,
        roomId: string | null = null,
    ): Promise<ISendDelayedEventDetails> {
        const target = this.resolveRoom(roomId);
        const delayId = await sendDelayedRoomEvent(
            target,
            delay,
            eventType,
            content as Record<string, unknown>,
            stateKey === null ? {} : { stateKey },
            this.deps.owner,
        );
        return { roomId: target, delayId };
    }

    /** Delayed and sticky; a plain delayed event without sticky support. */
    override async sendDelayedStickyEvent(
        delay: number,
        stickyDurationMs: number,
        eventType: string,
        content: unknown,
        roomId: string | null = null,
    ): Promise<ISendDelayedEventDetails> {
        const target = this.resolveRoom(roomId);
        try {
            const delayId = await sendDelayedRoomEvent(
                target,
                delay,
                eventType,
                content as Record<string, unknown>,
                { stickyDurationMs },
                this.deps.owner,
            );
            return { roomId: target, delayId };
        } catch (e) {
            if (!(e instanceof UnsupportedStickyEventsEndpointError)) throw e;
            return this.sendDelayedEvent(
                delay,
                eventType,
                content,
                null,
                target,
            );
        }
    }

    override async cancelScheduledDelayedEvent(delayId: string): Promise<void> {
        await updateDelayedEvent(delayId, "cancel", this.deps.owner);
    }

    override async restartScheduledDelayedEvent(
        delayId: string,
    ): Promise<void> {
        await updateDelayedEvent(delayId, "restart", this.deps.owner);
    }

    override async sendScheduledDelayedEvent(delayId: string): Promise<void> {
        await updateDelayedEvent(delayId, "send", this.deps.owner);
    }

    /**
     * The room's active sticky events. A server without MSC4354 keeps no
     * sticky state, so it is rebuilt from the last hour of room history (the
     * longest a sticky event lives): without it a widget opened late never
     * learns who is already there (NeoBoard ignores their live data).
     */
    override async readStickyEvents(roomId: string): Promise<IRoomEvent[]> {
        const target = this.resolveRoom(roomId);
        const client = this.client();
        const room = client.getRoom(target);
        if (!room) return [];
        if (await client.doesServerSupportUnstableFeature("org.matrix.msc4354"))
            return [...room._unstable_getStickyEvents()].map((e) =>
                toRaw(e as unknown as MatrixEvent),
            );
        return activeStickyEvents(
            await this.readRecentHistory(target, STICKY_MAX_DURATION_MS),
            Date.now(),
        );
    }

    /**
     * The room's events from the last `windowMs`, decrypted where possible,
     * read from the server so the room's own timeline is not paginated.
     * Bounded by STICKY_HISTORY_PAGES.
     */
    private async readRecentHistory(
        roomId: string,
        windowMs: number,
    ): Promise<IRoomEvent[]> {
        const since = Date.now() - windowMs;
        const out: IRoomEvent[] = [];
        let from: string | null = null;
        for (let page = 0; page < STICKY_HISTORY_PAGES; page++) {
            const res = await this.client().createMessagesRequest(
                roomId,
                from,
                STICKY_HISTORY_PAGE_SIZE,
                Direction.Backward,
            );
            const client = this.client();
            // Not re-emitted: these old events must not reach the app's own
            // decryption listeners (unread counts and the like).
            const mapper = client.getEventMapper({ preventReEmit: true });
            let reachedStart = false;
            for (const raw of res.chunk) {
                if ((raw.origin_server_ts ?? 0) < since) {
                    reachedStart = true;
                    break;
                }
                const event = mapper({ ...raw, room_id: roomId });
                if (event.isEncrypted()) {
                    await client.decryptEventIfNeeded(event);
                    this.client();
                    if (event.isDecryptionFailure()) continue;
                }
                out.push(toRaw(event));
            }
            if (reachedStart || !res.end || res.chunk.length === 0) break;
            from = res.end;
        }
        return out;
    }

    private async livekitEndpointPrefix(client: MatrixClient): Promise<string> {
        const stable =
            typeof client.doesServerSupportUnstableFeature === "function"
                ? await client
                      .doesServerSupportUnstableFeature(
                          "org.matrix.msc4195.stable",
                      )
                      .catch(() => false)
                : false;
        if (!ownedClient(this.deps.owner)) throw new Error("client changed");
        return stable ? ClientPrefix.V1 : MSC4195_UNSTABLE_PREFIX;
    }

    /**
     * MSC4533 get_token: the widget's data is relayed verbatim to the
     * homeserver's get_token endpoint, and the response body is returned
     * verbatim. Per MSC4533 the client does no checks of its own; the
     * homeserver authorises the request against the user's membership. A
     * failed call throws the SDK's MatrixError, which the widget API turns
     * into a matrix_api_error reply.
     */
    override async getRtcLivekitToken(
        data: IRtcLivekitGetTokenFromWidgetRequestData,
    ): Promise<IRtcLivekitGetTokenFromWidgetResponseData> {
        const client = this.client();
        const prefix = await this.livekitEndpointPrefix(client);
        const res =
            await client.http.authedRequest<IRtcLivekitGetTokenFromWidgetResponseData>(
                Method.Post,
                "/rtc/livekit/get_token",
                undefined,
                data as unknown as Record<string, unknown>,
                { prefix },
            );
        if (!ownedClient(this.deps.owner)) throw new Error("client changed");
        // Widget LiveKit connections get the same proxy exception as Zam's own
        // calls (see bypassProxyFor). Name the SFU before the widget connects.
        const sfu = res as unknown as Record<string, unknown>;
        await Promise.all(
            ["url", "livekit_url"]
                .map((k) => sfu[k])
                .filter((u): u is string => typeof u === "string")
                .map((u) => bypassProxyFor(u)),
        );
        return res;
    }

    /**
     * MSC4533 delegate_delayed_leave: the widget's data is relayed verbatim to
     * the homeserver's delegate_delayed_leave endpoint, and the response body
     * is returned verbatim. The homeserver authorises the request, as for
     * get_token above.
     */
    override async delegateRtcLivekitDelayedLeave(
        data: IRtcLivekitDelegateDelayedLeaveFromWidgetRequestData,
    ): Promise<IRtcLivekitDelegateDelayedLeaveFromWidgetResponseData> {
        const client = this.client();
        const prefix = await this.livekitEndpointPrefix(client);
        const res =
            await client.http.authedRequest<IRtcLivekitDelegateDelayedLeaveFromWidgetResponseData>(
                Method.Post,
                "/rtc/livekit/delegate_delayed_leave",
                undefined,
                data as unknown as Record<string, unknown>,
                { prefix },
            );
        if (!ownedClient(this.deps.owner)) throw new Error("client changed");
        return res;
    }

    /** MSC4143 call transports: the same discovery Zam's own calls use. */
    override async getRtcTransports(): Promise<IRtcTransportsResult> {
        this.client();
        const foci = await configuredRtcFoci();
        if (!ownedClient(this.deps.owner)) throw new Error("client changed");
        const transports = foci.filter(
            (f): f is IRtcTransport =>
                !!f &&
                typeof f === "object" &&
                typeof (f as { type?: unknown }).type === "string",
        );
        // Widget LiveKit connections get the same proxy exception as Zam's own
        // calls (see bypassProxyFor). A widget that fetches its own token from
        // the token service goes direct too, so name each one before returning.
        await Promise.all(
            transports.map((t) => {
                const u = (t as { livekit_service_url?: unknown })
                    .livekit_service_url;
                return typeof u === "string" ? bypassProxyFor(u) : undefined;
            }),
        );
        return { rtc_transports: transports };
    }

    override async sendToDevice(
        eventType: string,
        encrypted: boolean,
        contentMap: { [userId: string]: { [deviceId: string]: object } },
    ): Promise<void> {
        if (encrypted) {
            await this.sendEncryptedToDevice(eventType, contentMap);
            return;
        }
        const map = new Map<string, Map<string, Record<string, unknown>>>();
        for (const [userId, devices] of Object.entries(contentMap)) {
            const inner = new Map<string, Record<string, unknown>>();
            for (const [deviceId, payload] of Object.entries(devices)) {
                inner.set(deviceId, payload as Record<string, unknown>);
            }
            map.set(userId, inner);
        }
        await this.client().sendToDevice(eventType, map);
    }

    /**
     * Encrypted to-device sends. A device id of `*` means every device of that
     * user the SDK knows; an explicit device id overrides the wildcard for that
     * device. The current device is never a target, since it cannot encrypt to
     * itself. Each distinct payload goes out in one encryptAndSendToDevice call.
     */
    private async sendEncryptedToDevice(
        eventType: string,
        contentMap: { [userId: string]: { [deviceId: string]: object } },
    ): Promise<void> {
        const client = this.client();
        const crypto = client.getCrypto();
        if (!crypto) {
            throw new Error(
                "Cannot send an encrypted to-device message: crypto is not available",
            );
        }
        const wildcardUsers = Object.keys(contentMap).filter(
            (userId) => contentMap[userId]?.["*"] !== undefined,
        );
        const known =
            wildcardUsers.length > 0
                ? await crypto.getUserDeviceInfo(wildcardUsers, true)
                : new Map<string, Map<string, unknown>>();
        if (!ownedClient(this.deps.owner)) throw new Error("client changed");
        const plan = planEncryptedToDevice(contentMap, known, {
            userId: client.getUserId(),
            deviceId: client.getDeviceId(),
        });
        for (const { payload, targets } of plan) {
            await client.encryptAndSendToDevice(
                eventType,
                targets,
                payload as Record<string, unknown>,
            );
        }
    }

    /**
     * The timeline of `roomId`, or of every room a `*` or a list names. The
     * loaded timeline answers first; when it holds fewer matches than `limit`,
     * older events are read from the server (read-only, see backfillTimeline).
     * Rooms the widget cannot access give nothing. The limit applies per room,
     * as the widget API expects.
     */
    override async readRoomTimeline(
        roomId: string,
        eventType: string,
        msgtype: string | undefined,
        stateKey: string | undefined,
        limit: number,
        since: string | undefined,
    ): Promise<IRoomEvent[]> {
        return this.readTimelineBefore(
            roomId,
            eventType,
            msgtype,
            stateKey,
            limit,
            since,
            Date.now() + BACKFILL_BUDGET_MS,
        );
    }

    /**
     * readRoomTimeline with the backfill deadline given by the caller, so one
     * widget read over several rooms shares a single budget.
     */
    private async readTimelineBefore(
        roomId: string,
        eventType: string,
        msgtype: string | undefined,
        stateKey: string | undefined,
        limit: number,
        since: string | undefined,
        deadline: number,
    ): Promise<IRoomEvent[]> {
        const client = this.client();
        ensureHistoryObserver(client);
        const out: IRoomEvent[] = [];
        for (const id of this.expandRoomIds([roomId])) {
            const room = client.getRoom(id);
            if (!room) continue;
            const q: TimelineQuery = {
                eventType,
                msgtype,
                stateKey,
                limit,
                since,
            };
            const extraRedactions =
                eventType === "m.room.redaction"
                    ? droppedRedactionsFor(client, id)
                    : [];
            const local = readLocalTimeline(room, q, extraRedactions);
            if (eventType === "m.room.redaction" && local.matched.length > 0)
                for (const redaction of local.matched)
                    applyRedactionToHistory(client, id, room, redaction);
            // A read that names a state key is a state read: loaded events only.
            const older =
                stateKey === undefined
                    ? await backfillTimeline(client, room, local, q, deadline)
                    : [];
            out.push(
                ...capTimeline([...older, ...local.matched], q).map(toRaw),
            );
        }
        return out;
    }

    override async readRoomEvents(
        eventType: string,
        msgtype: string | undefined,
        limit: number,
        roomIds?: string[] | null,
        since?: string,
    ): Promise<IRoomEvent[]> {
        const out: IRoomEvent[] = [];
        // One budget for the whole call, however many rooms `*` covers.
        const deadline = Date.now() + BACKFILL_BUDGET_MS;
        for (const id of this.expandRoomIds(roomIds)) {
            out.push(
                ...(await this.readTimelineBefore(
                    id,
                    eventType,
                    msgtype,
                    undefined,
                    limit,
                    since,
                    deadline,
                )),
            );
        }
        return out;
    }

    /**
     * The event `eventId` of `roomId` when a backfill read already holds it
     * (decrypted now if needed), else undefined. Events still encrypted after
     * the try are not returned, so the caller asks the server for them.
     */
    async readCachedEvent(
        roomId: string,
        eventId: string,
    ): Promise<MatrixEvent | undefined> {
        const client = this.client();
        ensureHistoryObserver(client);
        const item = widgetHistory.find(
            `${client.getUserId() ?? ""}|${roomId}|`,
            eventId,
            client,
        );
        if (!item) return undefined;
        for (const e of [item.event, item.event.replacingEvent()])
            if (e?.isEncrypted()) await client.decryptEventIfNeeded(e);
        if (
            item.event.getType() === "m.room.encrypted" ||
            item.event.isDecryptionFailure()
        )
            return undefined;
        return item.event;
    }

    /**
     * Pages the server's relations of `eventId`. The library default answers
     * with an empty list, which widgets that keep their data as related events
     * (NeoBoard's snapshots and chunks) read as "nothing saved yet": NeoBoard
     * then started from a blank board and saved it over the real one.
     *
     * Not through the SDK's `relations()`: it waits for decryption only when an
     * event type is given, so a widget that gives none got events still typed
     * `m.room.encrypted`, which the widget API drops. It also fetches the parent
     * event each time.
     */
    override async readEventRelations(
        eventId: string,
        roomId?: string,
        relationType?: string,
        eventType?: string,
        from?: string,
        to?: string,
        limit?: number,
        direction?: "f" | "b",
    ): Promise<IReadEventRelationsResult> {
        const target = this.resolveRoom(roomId);
        const client = this.client();
        const res = await client.fetchRelations(
            target,
            eventId,
            relationType ?? null,
            relationsServerType(
                eventType,
                relationType,
                client.isRoomEncrypted(target),
            ),
            {
                ...(from !== undefined && { from }),
                ...(to !== undefined && { to }),
                limit: relationsLimit(limit),
                ...(direction === "f" && { dir: Direction.Forward }),
                ...(direction === "b" && { dir: Direction.Backward }),
            },
        );
        ownedClientOrThrow(this.deps.owner);
        // Not re-emitted: these old events must not reach the app's own
        // decryption listeners (unread counts and the like).
        const mapper = client.getEventMapper({ preventReEmit: true });
        let events = res.chunk.map((raw) =>
            mapper({ ...raw, room_id: target }),
        );
        await Promise.all(
            events
                .filter((ev) => ev.isEncrypted())
                .map((ev) => client.decryptEventIfNeeded(ev)),
        );
        ownedClientOrThrow(this.deps.owner);
        // The SDK turns an event it cannot decrypt into an m.room.message with an
        // error text, which a widget would take for a real message.
        events = events.filter((ev) => !ev.isDecryptionFailure());
        if (eventType)
            events = events.filter((ev) => ev.getType() === eventType);
        // An edit counts only when the author of the original sent it.
        if (relationType === "m.replace" && events.length > 0) {
            const author = await this.readEventSender(target, eventId);
            ownedClientOrThrow(this.deps.owner);
            events = author
                ? events.filter((ev) => ev.getSender() === author)
                : [];
        }
        return {
            chunk: events.map(toRaw),
            nextBatch: res.next_batch ?? undefined,
            prevBatch: res.prev_batch ?? undefined,
        };
    }

    /** Who sent `eventId`: from the loaded or cached event, else from the server. */
    private async readEventSender(
        roomId: string,
        eventId: string,
    ): Promise<string | undefined> {
        const held =
            this.client().getRoom(roomId)?.findEventById(eventId) ??
            (await this.readCachedEvent(roomId, eventId));
        if (held) return held.getSender();
        return (await this.client().fetchRoomEvent(roomId, eventId)).sender;
    }

    /**
     * Answers from the server, not the local state. Sliding sync loads only the
     * state types in SLIDING_ROOM_STATE, so a widget's own types (NeoBoard's
     * `net.nordeck.whiteboard`) are never in `room.currentState`. An empty answer
     * made NeoBoard create a new board over the existing one. Local state is the
     * fallback when the server cannot be reached. Live changes still arrive via
     * feedStateUpdate.
     */
    override async readRoomState(
        roomId: string,
        eventType: string,
        stateKey: string | undefined,
    ): Promise<IRoomEvent[]> {
        const targets = this.expandRoomIds([roomId]);
        const parts = await Promise.all(
            targets.map((id) => this.readOneRoomState(id, eventType, stateKey)),
        );
        return parts.flat();
    }

    /** The state of one room, from the server with a local fallback. */
    private async readOneRoomState(
        roomId: string,
        eventType: string,
        stateKey: string | undefined,
    ): Promise<IRoomEvent[]> {
        const reader = stateReader(this.client());
        let fetched: ServerStateEvent[] | null = null;
        if (this.readsStateFromServer(roomId)) {
            try {
                fetched = await reader.read(roomId, eventType, stateKey);
            } catch (e) {
                console.warn(
                    "[zam] widget state read fell back to local state",
                    e,
                );
            }
        }
        const client = ownedClientOrThrow(this.deps.owner);
        if (fetched)
            return filterStateEvents(fetched, roomId, eventType, stateKey);
        const room = client.getRoom(roomId);
        if (!room) return [];
        if (stateKey === undefined)
            return room.currentState.getStateEvents(eventType).map(toRaw);
        const ev = room.currentState.getStateEvents(eventType, stateKey);
        return ev ? [toRaw(ev)] : [];
    }

    override async readStateEvents(
        eventType: string,
        stateKey: string | undefined,
        limit: number,
        roomIds?: string[] | null,
    ): Promise<IRoomEvent[]> {
        const parts = await Promise.all(
            this.expandRoomIds(roomIds).map((id) =>
                this.readRoomState(id, eventType, stateKey),
            ),
        );
        const all = parts.flat();
        // Newest first and limited across rooms, as the timeline reads are.
        all.sort(
            (a, b) => (b.origin_server_ts ?? 0) - (a.origin_server_ts ?? 0),
        );
        return limit > 0 ? all.slice(0, limit) : all;
    }

    /** The account data of one type in each room the call names (the viewed room by default). */
    override async readRoomAccountData(
        eventType: string,
        roomIds?: string[] | null,
    ): Promise<IRoomAccountData[]> {
        const client = this.client();
        const out: IRoomAccountData[] = [];
        for (const roomId of this.expandRoomIds(roomIds)) {
            const ev = client.getRoom(roomId)?.getAccountData(eventType);
            if (ev)
                out.push({
                    type: eventType,
                    room_id: roomId,
                    content: ev.getContent(),
                });
        }
        return out;
    }

    override askOpenID(observer: SimpleObservable<IOpenIDUpdate>): void {
        observer.update({ state: OpenIDRequestState.PendingUserConfirmation });
        void this.resolveOpenId(observer);
    }

    private async resolveOpenId(
        observer: SimpleObservable<IOpenIDUpdate>,
    ): Promise<void> {
        let approved = false;
        try {
            approved = await this.deps.requestOpenId();
        } catch {
            approved = false;
        }
        if (!approved) {
            observer.update({ state: OpenIDRequestState.Blocked });
            return;
        }
        try {
            const token = await this.client().getOpenIdToken();
            observer.update({
                state: OpenIDRequestState.Allowed,
                token: {
                    access_token: token.access_token,
                    token_type: token.token_type,
                    matrix_server_name: token.matrix_server_name,
                    expires_in: token.expires_in,
                },
            });
        } catch (e) {
            console.warn("[zam] widget openid failed", e);
            observer.update({ state: OpenIDRequestState.Blocked });
        }
    }

    /** Opens a matrix link in Zam. Other urls are refused. */
    override async navigate(uri: string): Promise<void> {
        this.client();
        if (!parseMatrixLink(uri))
            throw new Error("widget navigation needs a matrix link");
        if (!this.deps.onNavigate) throw new Error("navigation not available");
        await this.deps.onNavigate(uri);
    }

    override async *getTurnServers(): AsyncGenerator<ITurnServer> {
        const client = ownedClient(this.deps.owner);
        if (!client) return;
        for (const server of client.getTurnServers()) {
            yield {
                uris: server.urls,
                username: server.username,
                password: server.credential,
            };
        }
    }

    override async searchUserDirectory(
        searchTerm: string,
        limit?: number,
    ): Promise<ISearchUserDirectoryResult> {
        const res = await this.client().searchUserDirectory({
            term: searchTerm,
            limit,
        });
        return {
            limited: res.limited,
            results: res.results.map((r) => ({
                userId: r.user_id,
                displayName: r.display_name,
                avatarUrl: r.avatar_url,
            })),
        };
    }

    override async getMediaConfig(): Promise<IGetMediaConfigResult> {
        const client = this.client();
        try {
            return { ...(await client.getMediaConfig(true)) };
        } catch (e) {
            // Servers that predate authenticated media only have the
            // deprecated unauthenticated route; anything else is a real error.
            if (e instanceof MatrixError && e.httpStatus === 404) {
                return { ...(await client.getMediaConfig(false)) };
            }
            throw e;
        }
    }

    override async uploadFile(
        file: XMLHttpRequestBodyInit,
    ): Promise<{ contentUri: string }> {
        this.client();
        const upload = await widgetUploadBodyToFile(file);
        return { contentUri: await uploadContent(upload) };
    }

    override async downloadFile(
        contentUri: string,
    ): Promise<{ file: XMLHttpRequestBodyInit }> {
        this.client();
        const http = mxcToHttp(contentUri);
        if (!http) throw new Error("widget download needs an mxc uri");
        return { file: await fetchMediaBytes(http, MAX_WIDGET_DOWNLOAD_BYTES) };
    }
}

// ---------------------------------------------------------------------------
// Mounting a widget in an iframe.
// ---------------------------------------------------------------------------

export interface MountedWidget {
    dispose(): void;
    setTheme(theme: "light" | "dark"): void;
    setLanguage(code: string): void;
    /** Opener side: tells the modal widget it was closed with `data`. */
    notifyModalClosed(data: IModalWidgetReturnData): void;
    /** Modal side: tells the opener that the button `id` was clicked. */
    notifyButtonClicked(id: string): void;
    /**
     * Hands the widget launch data from a widget launch message (the
     * `moe.crafty.widget_launch` toWidget action). Sent once the widget is
     * ready; before that, the latest data waits for it.
     */
    launch(data: Record<string, unknown>): void;
}

export interface MountWidgetOptions {
    iframe: HTMLIFrameElement;
    widget: RoomWidget;
    roomId: string;
    /** The already-templated url the iframe loads. Set on the iframe only if it has no src yet. */
    url: string;
    /** Ask the user. Gets the requested set, resolves with the approved subset. */
    requestCapabilities(requested: Set<string>): Promise<Set<string>>;
    /** Ask the user whether the widget may get an OpenID token (identity). */
    requestOpenId(): Promise<boolean>;
    /** Told which requested capabilities Zam cannot provide (never asked about). */
    onUnsupportedCapabilities?(caps: string[]): void;
    /** Opens a matrix link the widget navigated to. Without it navigation is refused. */
    onNavigate?(uri: string): Promise<void>;
    /**
     * Opener side: the widget asks to open a modal. Return false when one is
     * already open; the widget is then told so. Without it the library refuses.
     */
    onOpenModal?(data: IModalWidgetOpenRequestData): boolean;
    /** Set when this widget is itself shown as a modal of another widget. */
    modal?: {
        /** Sent to the modal widget as its widget_config once it is ready. */
        config: IModalWidgetOpenRequestData;
        onClose(data: IModalWidgetReturnData): void;
        onSetButtonEnabled(id: string, enabled: boolean): void;
    };
    onReady?(): void;
}

/**
 * Starts the widget API for `opts.widget` in `opts.iframe`. Live room events
 * and to-device messages are fed to the widget once it reports ready.
 * Returns a no-op handle when no client is logged in.
 */
export function mountWidget(opts: MountWidgetOptions): MountedWidget {
    const noop: MountedWidget = {
        dispose() {},
        setTheme() {},
        setLanguage() {},
        notifyModalClosed() {},
        notifyButtonClicked() {},
        launch() {},
    };
    let owner: ClientOwnership<MatrixClient>;
    try {
        owner = captureClient();
    } catch {
        console.warn("[zam] widget mount without a client");
        return noop;
    }
    const client = owner.client;
    ensureHistoryObserver(client);
    // A widget the user has open shows in rich presence. A modal of another
    // widget is part of that one, so it does not count again.
    if (!opts.modal) widgetOpened(opts.roomId, opts.widget);

    const widget = new Widget({
        id: opts.widget.id,
        creatorUserId: opts.widget.creatorUserId,
        type: opts.widget.type,
        url: opts.widget.url,
        name: opts.widget.name,
        data: opts.widget.data,
        waitForIframeLoad: opts.widget.waitForIframeLoad,
    });
    const driver = new ZamWidgetDriver({
        roomId: opts.roomId,
        owner,
        // Read from the API, which holds the approved capabilities. It is
        // only called once the API exists, so the forward reference is safe.
        canUseRoom: (roomId: string) => api.canUseRoomTimeline(roomId),
        hasExplicitTimeline: (roomId: string) =>
            api.hasCapability(`org.matrix.msc2762.timeline:${roomId}`),
        requestCapabilities: opts.requestCapabilities,
        requestOpenId: opts.requestOpenId,
        onUnsupportedCapabilities: opts.onUnsupportedCapabilities,
        onNavigate: opts.onNavigate,
    });
    const api: ClientWidgetApi = new ClientWidgetApi(
        widget,
        opts.iframe,
        driver,
    );
    if (opts.widget.bundle) {
        // The bundle frame has an opaque ("null") origin, so the library's
        // default target (the widget URL's origin, which is the app origin for
        // the runner) would drop every message. The frame is our own sandboxed
        // runner document, so posting to any origin is safe here.
        (api.transport as unknown as { targetOrigin: string }).targetOrigin =
            "*";
    }
    // A frame in a widget window (pop-out, PiP) has that window as its
    // parent. Widgets that accept only window.parent's messages would drop
    // ours, so they go through the relay there (widgetFrameRelay.ts).
    const relay = framePoster(opts.iframe);
    if (relay) {
        (
            api.transport as unknown as {
                transportWindow: { postMessage: FramePost };
            }
        ).transportWindow = { postMessage: relay };
    }
    // Without a viewed room the API drops every fed event and state update
    // for a widget that has no timeline capability (most of them), and never
    // pushes the initial room state after capabilities are approved: the
    // widget then waits forever. The API filters the fed events per room, so
    // events from other rooms are fed too (see canFeedRoom below).
    api.setViewedRoomId(opts.roomId);
    // The API is listening for the iframe load now, so the caller sets the
    // src next. Setting it here as well would navigate the frame twice (a
    // second assignment of the same src reloads it) and break the handshake.

    let disposed = false;
    let ready = false;
    let theme: "light" | "dark" | null = null;
    let language: string | null = null;
    const modal = opts.modal;
    // Launch data waiting for the widget to be ready.
    let pendingLaunch: Record<string, unknown> | null = null;
    const unsubs: Array<() => void> = [];
    // A widget keeps running while the user is in other rooms (a popped-out
    // widget especially). Under sliding sync a room that is not viewed only
    // gets its newest event per update, so hold the widget's room at full
    // timeline depth while it is mounted, or a burst of its events is lost.
    unsubs.push(holdSlidingSyncRoom(opts.roomId));
    // Live encrypted events waiting for their decryption, and the ids already fed.
    const pendingEncrypted = new Set<string>();
    const fed = new Set<string>();
    // State updates already fed, by event id. Kept apart from `fed`: a state
    // event can arrive both as a timeline event and as a room state change.
    const fedState = new Set<string>();
    const live = () => !disposed && ownedClient(owner) !== null;
    /**
     * Whether events of `roomId` may reach the widget API: the viewed room, or
     * a room a timeline capability covers. Checked before any conversion, so a
     * widget with no room capability costs one Set lookup per event. The API
     * repeats the same check when it receives them.
     */
    const canFeedRoom = (roomId: string | null | undefined): boolean =>
        !!roomId && (roomId === opts.roomId || api.canUseRoomTimeline(roomId));

    const feedEvent = (event: MatrixEvent) => {
        const id = event.getId();
        if (id) {
            if (fed.has(id)) return;
            rememberId(fed, id);
        }
        api.feedEvent(toRaw(event)).catch((e) =>
            console.warn("[zam] widget feedEvent failed", e),
        );
    };

    /**
     * Feeds a state change as a widget `update_state`, once per event id.
     * Reached from RoomStateEvent.Events and from live timeline state events.
     */
    const feedState = (event: MatrixEvent) => {
        if (!live() || !canFeedRoom(event.getRoomId())) return;
        const id = event.getId();
        if (id) {
            if (fedState.has(id)) return;
            rememberId(fedState, id);
        }
        api.feedStateUpdate(toRaw(event)).catch((e) =>
            console.warn("[zam] widget feedStateUpdate failed", e),
        );
    };

    const attachFeeds = () => {
        const onTimeline = (
            event: MatrixEvent,
            room: Room | undefined,
            toStartOfTimeline?: boolean,
            removed?: boolean,
            data?: { liveEvent?: boolean },
        ) => {
            if (!live() || toStartOfTimeline || removed) return;
            if (!room || !canFeedRoom(room.roomId)) return;
            // Under sliding sync live timeline events are added with
            // addToState false, so RoomStateEvent.Events never fires for a
            // state type that required_state does not list (a widget's own
            // type). Feed those from here. Only live events: backfilled
            // history must not overwrite newer widget state.
            if (data?.liveEvent === true && event.getStateKey() !== undefined) {
                feedState(event);
            }
            // State events are fed here too, as Element does: a widget
            // without MSC2762 update_state only learns of them as send_event.
            if (event.getType() === "m.room.encrypted") {
                const id = event.getId();
                if (id) rememberId(pendingEncrypted, id);
                return;
            }
            feedEvent(event);
        };
        const onState = (event: MatrixEvent) => feedState(event);
        const onDecrypted = (event: MatrixEvent) => {
            if (!live() || !canFeedRoom(event.getRoomId())) return;
            const id = event.getId();
            if (!id || !pendingEncrypted.delete(id)) return;
            if (event.getType() === "m.room.encrypted") return;
            feedEvent(event);
        };
        const onToDevice = (event: MatrixEvent) => {
            if (!live() || event.getType() === "m.room.encrypted") return;
            const encrypted = event.getWireType() === "m.room.encrypted";
            api.feedToDevice(
                {
                    type: event.getType(),
                    sender: event.getSender() ?? "",
                    content: event.getContent(),
                },
                encrypted,
            ).catch((e) => console.warn("[zam] widget feedToDevice failed", e));
        };
        // Redactions whose target is not loaded in the room are dropped from
        // the room timeline by the SDK, so the timeline feed never sees them.
        // ClientEvent.Event still carries every event that arrived from sync.
        const onClientEvent = (event: MatrixEvent) => {
            if (!live() || event.getType() !== "m.room.redaction") return;
            if (!canFeedRoom(event.getRoomId())) return;
            feedEvent(event);
        };

        client.on(RoomEvent.Timeline as never, onTimeline as never);
        client.on(RoomStateEvent.Events as never, onState as never);
        client.on(MatrixEventEvent.Decrypted as never, onDecrypted as never);
        client.on(ClientEvent.ToDeviceEvent as never, onToDevice as never);
        client.on(ClientEvent.Event as never, onClientEvent as never);
        unsubs.push(() => {
            client.off(RoomEvent.Timeline as never, onTimeline as never);
            client.off(RoomStateEvent.Events as never, onState as never);
            client.off(
                MatrixEventEvent.Decrypted as never,
                onDecrypted as never,
            );
            client.off(ClientEvent.ToDeviceEvent as never, onToDevice as never);
            client.off(ClientEvent.Event as never, onClientEvent as never);
        });
    };

    // Rooms a request names are recorded before the API answers it (the
    // event is emitted first, and it is not prevented), so state reads for
    // them go to the server while rooms reached only through `*` do not.
    const noteNamed = (ev: CustomEvent<IWidgetApiRequest>) => {
        const data = ev.detail.data as {
            room_id?: unknown;
            room_ids?: unknown;
        };
        const ids = [
            ...(typeof data.room_id === "string" ? [data.room_id] : []),
            ...(Array.isArray(data.room_ids)
                ? data.room_ids.filter(
                      (id): id is string => typeof id === "string",
                  )
                : []),
        ];
        driver.noteNamedRooms(ids);
    };
    for (const action of [
        WidgetApiFromWidgetAction.SendEvent,
        WidgetApiFromWidgetAction.MSC2876ReadEvents,
        WidgetApiFromWidgetAction.MSC3869ReadRelations,
    ]) {
        api.on(`action:${action}`, noteNamed as never);
    }

    api.on("ready", () => {
        if (disposed) return;
        ready = true;
        attachFeeds();
        if (theme) applyTheme(theme);
        if (language !== null) applyLanguage(language);
        if (modal) {
            api.sendWidgetConfig(modal.config).catch((e) =>
                console.warn("[zam] widget config failed", e),
            );
        }
        if (pendingLaunch) {
            const data = pendingLaunch;
            pendingLaunch = null;
            sendLaunch(data);
        }
        opts.onReady?.();
    });
    api.on("error:preparing", (e: unknown) => {
        console.warn("[zam] widget failed to prepare", e);
    });

    // Sticker sending: the widget's own room only, through the owned client.
    api.on("action:m.sticker", (ev: CustomEvent<IWidgetApiRequest>) => {
        if (!api.hasCapability("m.sticker")) return;
        ev.preventDefault();
        const data = ev.detail.data as Partial<IStickerActionRequestData>;
        const url = data.content?.url;
        if (typeof url !== "string" || !url.startsWith("mxc://")) {
            api.transport.reply(ev.detail, {
                error: { message: "a sticker needs an mxc url" },
            });
            return;
        }
        void (async () => {
            try {
                await ownedClientOrThrow(owner).sendEvent(
                    opts.roomId,
                    "m.sticker" as never,
                    {
                        body: data.description || data.name || "",
                        url,
                        info: data.content?.info ?? {},
                    } as never,
                );
                api.transport.reply(ev.detail, {});
            } catch (e) {
                api.transport.reply(ev.detail, {
                    error: {
                        message:
                            e instanceof Error ? e.message : "sticker not sent",
                        ...driver.processError(e),
                    },
                });
            }
        })();
    });

    // One event by id, for widgets that keep their games as a DAG of events.
    // The viewed room by default; another room only when a timeline capability
    // covers it. The history cache answers first, then the server. Only events
    // the widget may receive (the same rules as its live feed) are returned.
    api.on(
        "action:moe.crafty.read_event",
        (ev: CustomEvent<IWidgetApiRequest>) => {
            ev.preventDefault();
            const data = ev.detail.data as {
                event_id?: unknown;
                room_id?: unknown;
            };
            const eventId =
                typeof data.event_id === "string" ? data.event_id : "";
            const roomId =
                typeof data.room_id === "string" ? data.room_id : opts.roomId;
            if (!eventId) {
                api.transport.reply(ev.detail, {
                    error: { message: "an event id is needed" },
                });
                return;
            }
            if (roomId !== opts.roomId && !api.canUseRoomTimeline(roomId)) {
                api.transport.reply(ev.detail, {
                    error: { message: "Cannot read this event" },
                });
                return;
            }
            void (async () => {
                try {
                    let mev = await driver.readCachedEvent(roomId, eventId);
                    if (!mev) {
                        const client = ownedClientOrThrow(owner);
                        const raw = await client.fetchRoomEvent(
                            roomId,
                            eventId,
                        );
                        const mapper = client.getEventMapper({
                            preventReEmit: true,
                        });
                        mev = mapper({ ...raw, room_id: roomId } as never);
                        if (mev.isEncrypted())
                            await client.decryptEventIfNeeded(mev);
                        ownedClientOrThrow(owner);
                    }
                    const stateKey = mev.getStateKey();
                    // An undecryptable event looks like a message with an
                    // error text.
                    const allowed =
                        !mev.isDecryptionFailure() &&
                        (stateKey !== undefined
                            ? api.canReceiveStateEvent(mev.getType(), stateKey)
                            : api.canReceiveRoomEvent(
                                  mev.getType(),
                                  mev.getContent().msgtype,
                              ));
                    if (!allowed) {
                        api.transport.reply(ev.detail, {
                            error: { message: "Cannot read this event" },
                        });
                        return;
                    }
                    api.transport.reply(ev.detail, { event: toRaw(mev) });
                } catch (e) {
                    api.transport.reply(ev.detail, {
                        error: {
                            message:
                                e instanceof Error
                                    ? e.message
                                    : "event not read",
                            ...driver.processError(e),
                        },
                    });
                }
            })();
        },
    );

    // Always on screen: widgets stay mounted while open, so this is acknowledged.
    api.on(
        "action:set_always_on_screen",
        (ev: CustomEvent<IWidgetApiRequest>) => {
            if (
                !api.hasCapability("m.always_on_screen") &&
                !api.hasCapability("org.matrix.msc2931.always_on_screen")
            )
                return;
            ev.preventDefault();
            const res: IStickyActionResponseData = { success: true };
            api.transport.reply(ev.detail, res);
        },
    );

    // Modal widgets (MSC2790). The opener side asks to open one; the modal
    // side answers its close and button-state requests.
    api.on("action:open_modal", (ev: CustomEvent<IWidgetApiRequest>) => {
        if (!opts.onOpenModal) return;
        ev.preventDefault();
        const opened = opts.onOpenModal(
            ev.detail.data as IModalWidgetOpenRequestData,
        );
        api.transport.reply(
            ev.detail,
            opened ? {} : { error: { message: "a modal is already open" } },
        );
    });
    api.on("action:close_modal", (ev: CustomEvent<IWidgetApiRequest>) => {
        if (!modal) return;
        ev.preventDefault();
        api.transport.reply(ev.detail, {});
        modal.onClose(ev.detail.data as IModalWidgetReturnData);
    });
    api.on(
        "action:set_button_enabled",
        (ev: CustomEvent<IWidgetApiRequest>) => {
            if (!modal) return;
            ev.preventDefault();
            const data = ev.detail.data as {
                button?: unknown;
                enabled?: unknown;
            };
            if (
                typeof data.button !== "string" ||
                typeof data.enabled !== "boolean"
            ) {
                api.transport.reply(ev.detail, {
                    error: {
                        message: "set_button_enabled needs button and enabled",
                    },
                });
                return;
            }
            api.transport.reply(ev.detail, {});
            modal.onSetButtonEnabled(data.button, data.enabled);
        },
    );

    const applyTheme = (next: "light" | "dark") => {
        api.updateTheme({ name: next }).catch((e) =>
            console.warn("[zam] widget theme update failed", e),
        );
    };

    // Any reply is accepted: a widget that does not know the action answers
    // with an error, and that is not worth reporting.
    const sendLaunch = (data: Record<string, unknown>) => {
        api.transport
            .send(WIDGET_LAUNCH_ACTION, { data })
            .catch((e) => console.warn("[zam] widget launch failed", e));
    };

    const applyLanguage = (code: string) => {
        api.updateLanguage(code).catch((e) =>
            console.warn("[zam] widget language update failed", e),
        );
    };

    return {
        dispose() {
            if (disposed) return;
            disposed = true;
            ready = false;
            if (!modal) widgetClosed(opts.roomId, opts.widget.id);
            for (const off of unsubs) off();
            try {
                api.stop();
            } catch (e) {
                console.warn("[zam] widget stop failed", e);
            }
            api.removeAllListeners();
        },
        setTheme(next) {
            theme = next;
            if (!disposed && ready) applyTheme(next);
        },
        setLanguage(next) {
            language = next;
            if (!disposed && ready) applyLanguage(next);
        },
        notifyModalClosed(data) {
            if (disposed || !ready) return;
            api.notifyModalWidgetClose(data).catch((e) =>
                console.warn("[zam] widget modal close failed", e),
            );
        },
        launch(data) {
            if (disposed) return;
            if (ready) sendLaunch(data);
            else pendingLaunch = data;
        },
        notifyButtonClicked(id) {
            if (disposed || !ready) return;
            api.notifyModalWidgetButtonClicked(id).catch((e) =>
                console.warn("[zam] widget button notify failed", e),
            );
        },
    };
}
