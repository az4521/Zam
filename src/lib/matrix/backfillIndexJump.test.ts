import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    Direction,
    EventTimeline,
    MatrixEvent,
    PendingEventOrdering,
    Room,
    type IEvent,
    type MatrixClient,
} from "matrix-js-sdk";

const hoisted = vi.hoisted(() => ({
    client: null as MatrixClient | null,
    generation: 1,
    indexActive: true,
    findPreviousIndexedMessageTs: vi.fn<
        (roomId: string, beforeTs: number) => Promise<number | null>
    >(async () => null),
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
    ownedClient: (owner: { client: MatrixClient; generation: number }) =>
        hoisted.client === owner.client &&
        hoisted.generation === owner.generation
            ? owner.client
            : null,
    ownedClientOrThrow: (owner: {
        client: MatrixClient;
        generation: number;
    }) => {
        if (
            hoisted.client !== owner.client ||
            hoisted.generation !== owner.generation
        ) {
            throw new Error("stale client");
        }
        return owner.client;
    },
    captureClient: () => ({
        client: hoisted.client!,
        generation: hoisted.generation,
    }),
    setRuntime: vi.fn(),
    bumpGeneration: vi.fn(),
}));

vi.mock("./eventIndex", async () => {
    const actual =
        await vi.importActual<typeof import("./eventIndex")>("./eventIndex");
    return {
        ...actual,
        isEventIndexActive: () => hoisted.indexActive,
        findPreviousIndexedMessageTs: (roomId: string, beforeTs: number) =>
            hoisted.findPreviousIndexedMessageTs(roomId, beforeTs),
    };
});

import {
    getTimelineMessages,
    jumpBackwardViaIndex,
    loadPreviousMessages,
} from "./client";

const ROOM = "!room:example.org";

function rawMsg(id: string, ts: number, body = id): Partial<IEvent> {
    return {
        event_id: id,
        room_id: ROOM,
        sender: "@alice:example.org",
        origin_server_ts: ts,
        type: "m.room.message",
        content: { msgtype: "m.text", body },
    };
}

function rawEncrypted(id: string, ts: number): Partial<IEvent> {
    return {
        event_id: id,
        room_id: ROOM,
        sender: "@alice:example.org",
        origin_server_ts: ts,
        type: "m.room.encrypted",
        content: {
            algorithm: "m.megolm.v1.aes-sha2",
            ciphertext: "cipher",
        },
    };
}

function chainIds(room: Room): string[] {
    const out: string[] = [];
    let tl: EventTimeline | null = room.getLiveTimeline();
    while (tl) {
        out.unshift(...tl.getEvents().map((e) => e.getId()!));
        tl = tl.getNeighbouringTimeline(Direction.Backward);
    }
    return out;
}

function mockBaseClient(): MatrixClient {
    return {
        getUserId: () => "@me:example.org",
        supportsThreads: () => false,
        decryptEventIfNeeded: () => Promise.resolve(),
        isInitialSyncComplete: () => true,
        getRoom: () => null,
        store: {
            getPendingEvents: async () => [],
            setPendingEvents: async () => {},
        },
        getEventMapper: () => (raw: Partial<IEvent>) => new MatrixEvent(raw),
        on: () => {},
        off: () => {},
        emit: () => {},
    } as unknown as MatrixClient;
}

describe("timeline splicing via /context", () => {
    it("splices reverse-chronological context events onto the oldest timeline and updates its token", async () => {
        const client = mockBaseClient();
        const room = new Room(ROOM, client, "@me:example.org", {
            timelineSupport: true,
            pendingEventOrdering: PendingEventOrdering.Detached,
        });
        const set = room.getUnfilteredTimelineSet();
        await room.addLiveEvents(
            [
                new MatrixEvent(rawMsg("$old_live", 5000)),
                new MatrixEvent(rawMsg("$new_live", 6000)),
            ],
            { addToState: false },
        );
        room.getLiveTimeline().setPaginationToken(
            "tok-live",
            Direction.Backward,
        );

        // Simulate a /context response around $target (ts 2000):
        // events_after is chronological [2500, 5000(dup)], events_before is reverse-chronological [1500, 1000].
        const currentOldestTs = 5000;
        const olderAfter = [
            new MatrixEvent(rawMsg("$after1", 2500)),
            new MatrixEvent(rawMsg("$old_live", 5000)),
        ]
            .filter((e) => e.getTs() < currentOldestTs)
            .reverse();
        const contextBatch = [
            ...olderAfter,
            new MatrixEvent(rawMsg("$target", 2000)),
            new MatrixEvent(rawMsg("$before1", 1500)),
            new MatrixEvent(rawMsg("$before2", 1000)),
        ].filter((e) => !set.getTimelineForEvent(e.getId()!));

        set.addEventsToTimeline(
            contextBatch,
            true,
            false,
            room.getLiveTimeline(),
            "tok-after-jump",
        );

        expect(chainIds(room)).toEqual([
            "$before2",
            "$before1",
            "$target",
            "$after1",
            "$old_live",
            "$new_live",
        ]);
        expect(
            room.getLiveTimeline().getPaginationToken(Direction.Backward),
        ).toBe("tok-after-jump");

        // Reaching start (start omitted -> null) clears the backward token.
        set.addEventsToTimeline(
            [new MatrixEvent(rawMsg("$create", 500))],
            true,
            false,
            room.getLiveTimeline(),
            null,
        );
        expect(
            room.getLiveTimeline().getPaginationToken(Direction.Backward),
        ).toBeNull();
    });
});

describe("decryption-aware visibility and jumpBackwardViaIndex", () => {
    beforeEach(() => {
        hoisted.client = null;
        hoisted.generation = 1;
        hoisted.indexActive = true;
        hoisted.findPreviousIndexedMessageTs.mockReset();
        hoisted.findPreviousIndexedMessageTs.mockResolvedValue(null);
    });

    it("hides in-flight encrypted events from getTimelineMessages while keeping failed ones", async () => {
        const room = new Room(ROOM, mockBaseClient(), "@me:example.org", {
            timelineSupport: true,
            pendingEventOrdering: PendingEventOrdering.Detached,
        });

        const inFlight = new MatrixEvent(rawEncrypted("$enc_pending", 1000));
        vi.spyOn(inFlight, "isBeingDecrypted").mockReturnValue(true);
        vi.spyOn(inFlight, "isDecryptionFailure").mockReturnValue(false);

        const failed = new MatrixEvent(rawEncrypted("$enc_failed", 2000));
        vi.spyOn(failed, "isBeingDecrypted").mockReturnValue(false);
        vi.spyOn(failed, "isDecryptionFailure").mockReturnValue(true);

        const plain = new MatrixEvent(rawMsg("$plain", 3000));
        await room.addLiveEvents([inFlight, failed, plain], {
            addToState: false,
        });

        const visible = getTimelineMessages(room).map((e) => e.getId());
        expect(visible).toEqual(["$enc_failed", "$plain"]);
    });

    it("jumpBackwardViaIndex resolves timestamp_to_event + /context and awaits decryption", async () => {
        let room!: Room;
        const decryptCalls: string[] = [];
        const authedRequest = vi.fn(async () => ({
            start: "tok-jumped",
            end: "tok-end",
            event: rawEncrypted("$target", 2000),
            events_after: [rawMsg("$after", 2500)],
            events_before: [rawMsg("$before", 1500)],
            state: [],
        }));
        const timestampToEvent = vi.fn(async () => ({
            event_id: "$target",
            origin_server_ts: 2000,
        }));
        const client = {
            ...mockBaseClient(),
            getRoom: () => room,
            getCrypto: () => ({}),
            timestampToEvent,
            http: { authedRequest },
            processAggregatedTimelineEvents: vi.fn(),
            processThreadEvents: vi.fn(),
            getEventMapper: () => (raw: Partial<IEvent>) => {
                const ev = new MatrixEvent(raw);
                if (ev.getType() === "m.room.encrypted") {
                    vi.spyOn(ev, "shouldAttemptDecryption").mockReturnValue(
                        true,
                    );
                }
                return ev;
            },
            decryptEventIfNeeded: async (ev: MatrixEvent) => {
                decryptCalls.push(ev.getId()!);
                // Simulate resolving to a hidden widget event (not renderable)
                if (ev.getId() === "$target") {
                    await Promise.resolve();
                    ev.event.type = "com.example.widget.move";
                    ev.event.content = { x: 1 };
                }
            },
        } as unknown as MatrixClient;
        hoisted.client = client;

        room = new Room(ROOM, client, "@me:example.org", {
            timelineSupport: true,
            pendingEventOrdering: PendingEventOrdering.Detached,
        });
        await room.addLiveEvents([new MatrixEvent(rawMsg("$live", 5000))], {
            addToState: false,
        });
        room.getLiveTimeline().setPaginationToken("tok-1", Direction.Backward);

        hoisted.findPreviousIndexedMessageTs.mockResolvedValueOnce(2000);

        const res = await jumpBackwardViaIndex(room);
        expect(res).toEqual({ jumped: true, hasMore: true, targetTs: 2000 });
        expect(hoisted.findPreviousIndexedMessageTs).toHaveBeenCalledWith(
            ROOM,
            5000,
        );
        expect(timestampToEvent).toHaveBeenCalledWith(
            ROOM,
            2000,
            Direction.Forward,
        );
        expect(decryptCalls).toContain("$target");
        expect(chainIds(room)).toEqual([
            "$before",
            "$target",
            "$after",
            "$live",
        ]);
        expect(
            room.getLiveTimeline().getPaginationToken(Direction.Backward),
        ).toBe("tok-jumped");
        // Hidden widget event decrypted during the jump does not render in visible messages.
        expect(getTimelineMessages(room).map((e) => e.getId())).toEqual([
            "$before",
            "$after",
            "$live",
        ]);
    });

    it("loadPreviousMessages awaits batch decryption before returning", async () => {
        let room!: Room;
        let decrypted = false;
        const client = {
            ...mockBaseClient(),
            getRoom: () => room,
            getCrypto: () => ({}),
            paginateEventTimeline: vi.fn(async (tl: EventTimeline) => {
                const enc = new MatrixEvent(rawEncrypted("$w1", 1000));
                vi.spyOn(enc, "isBeingDecrypted").mockImplementation(
                    () => !decrypted,
                );
                vi.spyOn(enc, "shouldAttemptDecryption").mockImplementation(
                    () => !decrypted,
                );
                room.getUnfilteredTimelineSet().addEventsToTimeline(
                    [enc],
                    true,
                    false,
                    tl,
                    "tok-2",
                );
            }),
            decryptEventIfNeeded: vi.fn(async (ev: MatrixEvent) => {
                await Promise.resolve();
                decrypted = true;
                ev.event.type = "com.example.widget.move";
                ev.event.content = { move: 1 };
            }),
        } as unknown as MatrixClient;
        hoisted.client = client;

        room = new Room(ROOM, client, "@me:example.org", {
            timelineSupport: true,
            pendingEventOrdering: PendingEventOrdering.Detached,
        });
        await room.addLiveEvents([new MatrixEvent(rawMsg("$live", 5000))], {
            addToState: false,
        });
        room.getLiveTimeline().setPaginationToken("tok-1", Direction.Backward);

        const hasMore = await loadPreviousMessages(room, 15);
        expect(hasMore).toBe(true);
        expect(decrypted).toBe(true);
        expect(getTimelineMessages(room).map((e) => e.getId())).toEqual([
            "$live",
        ]);
    });
});
