/**
 * Reads the room state a widget asks for, and nothing else. `GET /state`
 * returns every member of the room (5.9 MB with 8,500 of them) for the sake of
 * one small event, so the reader sends a one-shot sliding sync request that
 * names the wanted types, and downloads the whole state only as a fallback.
 * No SDK imports, so the batching is testable without a homeserver.
 */

/** A state event as the server returns it for a known room (no room_id). */
export interface ServerStateEvent {
    type: string;
    state_key: string;
    event_id?: string;
    sender?: string;
    origin_server_ts?: number;
    content: Record<string, unknown>;
    unsigned?: Record<string, unknown>;
}

export type StateSelector = [type: string, stateKey: string];

/**
 * Its own connection, never the main sync's (which has none): a request
 * without `pos` starts that connection over.
 */
const STATE_CONN_ID = "zam-widget-state";
const MAX_ROOMS_PER_REQUEST = 50;

/**
 * What to ask the server for. One member is asked for by key, because rooms
 * have thousands. Any other type is asked for whole: one answer then serves
 * every state key.
 */
export function stateSelector(
    type: string,
    stateKey: string | undefined,
): StateSelector {
    return type === "m.room.member" && stateKey !== undefined
        ? [type, stateKey]
        : [type, "*"];
}

/**
 * The request body for the wanted state of each room. It must never name
 * extensions: a request for `to_device` would delete room keys on the server.
 */
export function buildStateQuery(
    wants: ReadonlyMap<string, readonly StateSelector[]>,
): object {
    const subscriptions: Record<string, object> = {};
    for (const [roomId, selectors] of wants) {
        subscriptions[roomId] = {
            timeline_limit: 0,
            // Every room has a create event, so parseStateAnswer can tell an
            // answer without the wanted state from no answer.
            required_state: [["m.room.create", ""], ...selectors],
        };
    }
    return {
        conn_id: STATE_CONN_ID,
        lists: {},
        room_subscriptions: subscriptions,
    };
}

/**
 * The state the answer holds for `roomId`, or null when its create event is
 * missing. Null means unknown, never "no such state": a whiteboard widget that
 * was told its board does not exist created a new one over it. State that was
 * deleted comes as an entry without content, and is left out.
 */
export function parseStateAnswer(
    response: unknown,
    roomId: string,
): ServerStateEvent[] | null {
    const rooms = (
        response as {
            rooms?: Record<
                string,
                { required_state?: Partial<ServerStateEvent>[] }
            >;
        } | null
    )?.rooms;
    const state = rooms?.[roomId]?.required_state;
    if (!Array.isArray(state)) return null;
    // A key and "*" of one type overlap, and servers then send the event twice.
    const events = new Map<string, ServerStateEvent>();
    for (const e of state) {
        if (e?.content)
            events.set(
                JSON.stringify([e.type, e.state_key]),
                e as ServerStateEvent,
            );
    }
    const list = [...events.values()];
    return list.some((e) => e.type === "m.room.create") ? list : null;
}

export interface StateReader {
    /**
     * State of `roomId` that includes all there is of the wanted type and key.
     * It can hold other events too, so the caller filters.
     */
    read(
        roomId: string,
        type: string,
        stateKey: string | undefined,
    ): Promise<ServerStateEvent[]>;
    /** Later reads of the room ask the server again. Waiting ones keep their answer. */
    forget(roomId: string): void;
}

interface SharedRead {
    startedAt: number;
    settled: boolean;
    promise: Promise<ServerStateEvent[]>;
}

interface WaitingRead {
    roomId: string;
    selector: StateSelector;
    resolve: (events: ServerStateEvent[] | Promise<ServerStateEvent[]>) => void;
}

/** Key of a room's full state among its shared reads; selectors are JSON arrays. */
const FULL_STATE = "full";

/**
 * Batches and shares state reads. Use one per client: the server keeps one
 * connection per conn_id, so only one filtered request may be in flight.
 */
export function createStateReader(deps: {
    /** One filtered request for several rooms. */
    fetchFiltered(
        wants: ReadonlyMap<string, readonly StateSelector[]>,
    ): Promise<unknown>;
    fetchFull(roomId: string): Promise<ServerStateEvent[]>;
    /** Whether the error means that the server lacks the filtered request. */
    isUnsupported(err: unknown): boolean;
    /** How long after its start a finished read still answers new ones. */
    ttlMs: number;
    now?: () => number;
}): StateReader {
    const now = deps.now ?? Date.now;
    /** Room id, then selector, to the read that answers it. */
    const shared = new Map<string, Map<string, SharedRead>>();
    let waiting: WaitingRead[] = [];
    let sending = false;
    let supported = true;

    function dropExpired(): void {
        const t = now();
        for (const [roomId, reads] of shared) {
            for (const [key, read] of reads) {
                if (read.settled && t - read.startedAt >= deps.ttlMs)
                    reads.delete(key);
            }
            if (reads.size === 0) shared.delete(roomId);
        }
    }

    /** Joins the room's read of `key`, or starts it. */
    function share(
        roomId: string,
        key: string,
        start: () => Promise<ServerStateEvent[]>,
    ): Promise<ServerStateEvent[]> {
        dropExpired();
        const held = shared.get(roomId)?.get(key);
        if (held) return held.promise;
        const read: SharedRead = {
            startedAt: now(),
            settled: false,
            promise: start(),
        };
        let reads = shared.get(roomId);
        if (!reads) shared.set(roomId, (reads = new Map()));
        reads.set(key, read);
        read.promise.then(
            () => {
                read.settled = true;
            },
            () => {
                // After forget() the key can belong to a newer read.
                if (shared.get(roomId)?.get(key) === read)
                    shared.get(roomId)?.delete(key);
            },
        );
        return read.promise;
    }

    const readFull = (roomId: string) =>
        share(roomId, FULL_STATE, async () => deps.fetchFull(roomId));

    function askFiltered(
        roomId: string,
        selector: StateSelector,
    ): Promise<ServerStateEvent[]> {
        return new Promise((resolve) => {
            waiting.push({ roomId, selector, resolve });
            if (sending) return;
            sending = true;
            // Not a timer: those run once a second in a hidden window.
            queueMicrotask(() => void sendWaiting());
        });
    }

    async function sendWaiting(): Promise<void> {
        while (waiting.length > 0) await sendBatch(takeBatch());
        sending = false;
    }

    /** The waiting reads of the first rooms, grouped by room. */
    function takeBatch(): Map<string, WaitingRead[]> {
        const batch = new Map<string, WaitingRead[]>();
        const later: WaitingRead[] = [];
        for (const read of waiting) {
            const reads = batch.get(read.roomId);
            if (reads) reads.push(read);
            else if (batch.size < MAX_ROOMS_PER_REQUEST)
                batch.set(read.roomId, [read]);
            else later.push(read);
        }
        waiting = later;
        return batch;
    }

    /** Never rejects, and does not wait for the full reads it falls back to. */
    async function sendBatch(
        batch: ReadonlyMap<string, readonly WaitingRead[]>,
    ): Promise<void> {
        let response: unknown;
        if (supported) {
            const wants = new Map<string, StateSelector[]>();
            for (const [roomId, reads] of batch) {
                // forget() can leave two waiting reads of the same selector.
                const unique = new Map(
                    reads.map((r) => [JSON.stringify(r.selector), r.selector]),
                );
                wants.set(roomId, [...unique.values()]);
            }
            try {
                response = await deps.fetchFiltered(wants);
            } catch (err) {
                if (deps.isUnsupported(err)) supported = false;
            }
        }
        for (const [roomId, reads] of batch) {
            const answer = parseStateAnswer(response, roomId);
            for (const read of reads) read.resolve(answer ?? readFull(roomId));
        }
    }

    return {
        read(roomId, type, stateKey) {
            const selector = stateSelector(type, stateKey);
            return share(roomId, JSON.stringify(selector), () =>
                supported ? askFiltered(roomId, selector) : readFull(roomId),
            );
        },
        forget(roomId) {
            shared.delete(roomId);
        },
    };
}
