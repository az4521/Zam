import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    MatrixEvent,
    PendingEventOrdering,
    Room,
    type IEvent,
    type MatrixClient,
} from "matrix-js-sdk";

const hoisted = vi.hoisted(() => ({
    client: null as MatrixClient | null,
    generation: 1,
}));

vi.mock("./runtime", () => ({
    get matrixClient() {
        return hoisted.client;
    },
    get clientGeneration() {
        return hoisted.generation;
    },
    get matrixStore() {
        return null;
    },
    getClient: () => hoisted.client,
    readOwner: () => ({
        client: hoisted.client,
        generation: hoisted.generation,
    }),
    ownedClient: (owner: { client: MatrixClient; generation: number }) =>
        hoisted.client === owner.client &&
        hoisted.generation === owner.generation
            ? owner.client
            : null,
    captureClient: () => ({
        client: hoisted.client!,
        generation: hoisted.generation,
    }),
    setRuntime: vi.fn(),
    bumpGeneration: vi.fn(),
}));

import {
    createContextWindow,
    createJumpWindow,
    getContextWindowEvents,
    prefetchContextWindow,
    prefetchJump,
    resolveQuickReplyThreadRoot,
    startSync,
} from "./client";

const ROOM = "!room:example.org";

function rawMsg(id: string, ts: number, threaded = false): Partial<IEvent> {
    return {
        event_id: id,
        room_id: ROOM,
        sender: "@alice:example.org",
        origin_server_ts: ts,
        type: "m.room.message",
        content: { msgtype: "m.text", body: id },
        unsigned: threaded
            ? {
                  "m.relations": {
                      "m.thread": {
                          count: 1,
                          latest_event: rawMsg("$reply", 9000) as IEvent,
                          current_user_participated: false,
                      },
                  },
              }
            : {},
    };
}

function setup() {
    const contextRequest = vi.fn(async () => ({
        start: "s",
        end: "e",
        event: rawMsg("$target", 2000),
        events_before: [rawMsg("$before", 1000, true)],
        events_after: [rawMsg("$after", 3000)],
        state: [],
    }));
    const processThreadRoots = vi.fn();
    const processAggregatedTimelineEvents = vi.fn();
    const authedRequest = vi.fn(
        async (
            _method: string,
            path: string,
            _query?: Record<string, string>,
        ): Promise<unknown> =>
            path.includes("/context/") ? contextRequest() : {},
    );
    let room!: Room;
    const client = {
        getUserId: () => "@me:example.org",
        getDeviceId: () => null,
        reEmitter: { reEmit: () => {} },
        supportsThreads: () => false,
        decryptEventIfNeeded: () => Promise.resolve(),
        isInitialSyncComplete: () => true,
        getRoom: () => room,
        getSyncState: () => "SYNCING",
        fetchRoomEvent: async () => rawMsg("$target", 2000),
        store: {
            getPendingEvents: async () => [],
            setPendingEvents: async () => {},
        },
        getEventMapper: () => (raw: Partial<IEvent>) => new MatrixEvent(raw),
        processAggregatedTimelineEvents,
        processThreadRoots,
        http: { authedRequest },
        on: () => {},
        off: () => {},
        emit: () => {},
    } as unknown as MatrixClient;
    room = new Room(ROOM, client, "@me:example.org", {
        timelineSupport: true,
        pendingEventOrdering: PendingEventOrdering.Detached,
    });
    room.updateMyMembership("join");
    hoisted.client = client;
    const contextCalls = () =>
        authedRequest.mock.calls.filter(([, path]) =>
            path.includes("/context/"),
        );
    return {
        room,
        contextRequest,
        contextCalls,
        processThreadRoots,
        processAggregatedTimelineEvents,
    };
}

/** A hover starts a jump's window only once sync has caught up. Resolves with
 *  what stops the sync again. */
function finishInitialSync(): Promise<() => void> {
    const client = hoisted.client!;
    let onSync!: (state: string, prev: null, data: object) => void;
    client.on = ((name: string, fn: typeof onSync) => {
        if (name === "sync") onSync = fn;
    }) as never;
    client.getRooms = () => [];
    // No crypto here, so this starts no sync: only its listener matters.
    const stop = startSync(() => {});
    onSync("PREPARED", null, {});
    return stop;
}

describe("context window loading", () => {
    beforeEach(() => {
        hoisted.client = null;
        hoisted.generation++;
    });

    it("sends one /context with limit 50", async () => {
        const { room, contextCalls } = setup();
        const win = await createContextWindow(room, "$target");
        expect(getContextWindowEvents(win!).map((e) => e.getId())).toEqual([
            "$before",
            "$target",
            "$after",
        ]);
        expect(contextCalls()).toHaveLength(1);
        expect(contextCalls()[0][2]).toMatchObject({ limit: "50" });
    });

    it("the window holds the whole page, up to its newest message", async () => {
        const { room, contextRequest } = setup();
        const page = (side: string) =>
            Array.from({ length: 25 }, (_, i) => rawMsg(`$${side}${i}`, 1));
        contextRequest.mockResolvedValueOnce({
            ...(await contextRequest()),
            events_before: page("before"),
            events_after: page("after"),
        });
        const win = await createContextWindow(room, "$target");
        const ids = getContextWindowEvents(win!).map((e) => e.getId());
        expect(ids).toHaveLength(51);
        expect(ids.at(0)).toBe("$before24");
        expect(ids.at(-1)).toBe("$after24");
    });

    it("drops the result after an account switch", async () => {
        const {
            room,
            contextRequest,
            contextCalls,
            processThreadRoots,
            processAggregatedTimelineEvents,
        } = setup();
        const answer = await contextRequest();
        contextRequest.mockImplementationOnce(async () => {
            hoisted.generation++;
            return answer;
        });
        expect(await createContextWindow(room, "$target")).toBeNull();
        expect(contextCalls()).toHaveLength(1);
        expect(processAggregatedTimelineEvents).not.toHaveBeenCalled();
        expect(processThreadRoots).not.toHaveBeenCalled();
    });

    it("does not reload a prefetched window for the next account", async () => {
        const { room, contextRequest, contextCalls } = setup();
        const answer = await contextRequest();
        const gate = Promise.withResolvers<typeof answer>();
        contextRequest.mockImplementationOnce(() => gate.promise);
        const prefetch = prefetchContextWindow(ROOM, "$target");
        const opened = createContextWindow(room, "$target");
        hoisted.generation++;
        gate.resolve(answer);
        expect(await opened).toBeNull();
        await prefetch;
        expect(contextCalls()).toHaveLength(1);
    });

    it("a prefetched window is handed over without a request", async () => {
        const { room, contextCalls } = setup();
        await prefetchContextWindow(ROOM, "$target");
        expect(contextCalls()).toHaveLength(1);
        expect(await createContextWindow(room, "$target")).not.toBeNull();
        expect(contextCalls()).toHaveLength(1);
    });

    it("threads start only when shown", async () => {
        const { room, processThreadRoots } = setup();
        await prefetchContextWindow(ROOM, "$target");
        expect(processThreadRoots).not.toHaveBeenCalled();
        await createContextWindow(room, "$target");
        expect(processThreadRoots).toHaveBeenCalledTimes(1);
        const [, roots] = processThreadRoots.mock.calls[0];
        expect(roots.map((e: MatrixEvent) => e.getId())).toEqual(["$before"]);
    });

    it("a hovered jump is reused", async () => {
        const { room, contextCalls, processThreadRoots } = setup();
        const stop = finishInitialSync();
        prefetchJump(ROOM, "$target");
        expect(contextCalls()).toHaveLength(1);
        expect(processThreadRoots).not.toHaveBeenCalled();
        expect(await createJumpWindow(room, "$target")).not.toBeNull();
        expect(contextCalls()).toHaveLength(1);
        expect(contextCalls()[0][2]).toMatchObject({ limit: "50" });
        expect(processThreadRoots).toHaveBeenCalledTimes(1);
        (await stop)();
    });

    it("the thread lookup of a jump does not wait for the message's edits", async () => {
        setup();
        const client = hoisted.client!;
        const edits = vi.fn(() => new Promise<never>(() => {}));
        client.fetchRelations = edits;
        client.fetchRoomEvent = async () => ({
            ...rawMsg("$threaded", 2000),
            content: {
                msgtype: "m.text",
                body: "x",
                "m.relates_to": { rel_type: "m.thread", event_id: "$root" },
            },
        });
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        try {
            expect(await resolveQuickReplyThreadRoot(ROOM, "$threaded")).toBe(
                "$root",
            );
            expect(edits).toHaveBeenCalled();
        } finally {
            vi.useRealTimers();
        }
    });
});
