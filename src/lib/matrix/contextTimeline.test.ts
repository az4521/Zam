import { describe, expect, it, vi } from "vitest";
import {
    EventTimeline,
    EventTimelineSet,
    MatrixEvent,
    Room,
    RoomEvent,
    type IEvent,
    type MatrixClient,
} from "matrix-js-sdk";
import { createDetachedWindow, fillContextTimeline } from "./contextTimeline";

const ROOM = "!r:x";
const raw = (id: string): Partial<IEvent> => ({
    event_id: id,
    room_id: ROOM,
    type: "m.room.message",
    sender: "@a:x",
    origin_server_ts: 1,
    content: { msgtype: "m.text", body: id },
});

function setup() {
    const getEventTimeline = vi.fn();
    const client = {
        getUserId: () => "@me:x",
        supportsThreads: () => false,
        decryptEventIfNeeded: () => Promise.resolve(),
        isInitialSyncComplete: () => true,
        getRoom: () => null,
        getEventMapper: () => (e: Partial<IEvent>) => new MatrixEvent(e),
        processAggregatedTimelineEvents: vi.fn(),
        getEventTimeline,
        on: () => {},
        off: () => {},
        emit: () => {},
    } as unknown as MatrixClient;
    const room = new Room(ROOM, client, "@me:x", { timelineSupport: true });
    const set = new EventTimelineSet(room, { timelineSupport: true }, client);
    return { client, room, set, getEventTimeline };
}

/** Two messages on each side of $t, as the server sends them. */
const page = (tokens: { start?: string; end?: string } = {}) => ({
    event: raw("$t"),
    events_before: [raw("$b1"), raw("$b2")],
    events_after: [raw("$a1"), raw("$a2")],
    state: [],
    ...tokens,
});

const ids = (events: MatrixEvent[]) => events.map((e) => e.getId());

describe("fillContextTimeline", () => {
    it("fills both sides and both tokens", () => {
        const { client, room, set } = setup();
        const res = page({ start: "s", end: "e" });
        expect(fillContextTimeline(client, room, set, "$t", res)).toEqual([]);
        const tl = set.getTimelineForEvent("$t")!;
        expect(ids(tl.getEvents())).toEqual(["$b2", "$b1", "$t", "$a1", "$a2"]);
        expect(tl.getPaginationToken(EventTimeline.BACKWARDS)).toBe("s");
        expect(tl.getPaginationToken(EventTimeline.FORWARDS)).toBe("e");
    });

    it("names senders from the response's state", () => {
        const { client, room, set } = setup();
        const member = {
            event_id: "$m",
            room_id: ROOM,
            type: "m.room.member",
            state_key: "@a:x",
            sender: "@a:x",
            origin_server_ts: 0,
            content: { membership: "join", displayname: "Alice" },
        };
        fillContextTimeline(client, room, set, "$t", {
            ...page(),
            state: [member],
        });
        const tl = set.getTimelineForEvent("$t")!;
        expect(tl.getEvents().map((e) => e.sender?.name)).toEqual(
            Array(5).fill("Alice"),
        );
    });

    it("returns the thread roots it holds", () => {
        const { client, room, set } = setup();
        const root = {
            ...raw("$b1"),
            unsigned: {
                "m.relations": {
                    "m.thread": { count: 1, latest_event: raw("$reply") },
                },
            },
        } as Partial<IEvent>;
        const roots = fillContextTimeline(client, room, set, "$t", {
            ...page(),
            events_before: [root],
        });
        expect(ids(roots!)).toEqual(["$b1"]);
    });

    it("returns null when the target is a thread reply", () => {
        const { client, room, set } = setup();
        vi.spyOn(room, "partitionThreadedEvents").mockImplementation(
            (events) => [
                events.filter((e) => e.getId() !== "$t"),
                events.filter((e) => e.getId() === "$t"),
                [],
            ],
        );
        expect(fillContextTimeline(client, room, set, "$t", page())).toBeNull();
    });

    it("the live timeline still receives the same events afterwards", async () => {
        const { client, room, set } = setup();
        await room.addLiveEvents([new MatrixEvent(raw("$old"))], {
            addToState: false,
        });
        fillContextTimeline(client, room, set, "$t", page());
        await room.addLiveEvents(
            ["$t", "$a1", "$a2", "$new"].map((id) => new MatrixEvent(raw(id))),
            { addToState: false },
        );
        expect(ids(room.getLiveTimeline().getEvents())).toEqual([
            "$old",
            "$t",
            "$a1",
            "$a2",
            "$new",
        ]);
    });
});

describe("createDetachedWindow", () => {
    it("window holds every event", async () => {
        const { client, room, set, getEventTimeline } = setup();
        fillContextTimeline(client, room, set, "$t", page());
        const window = createDetachedWindow(client, room, set);
        await window.load("$t", 2 * 5 + 2);
        expect(ids(window.getEvents())).toEqual([
            "$b2",
            "$b1",
            "$t",
            "$a1",
            "$a2",
        ]);
        expect(getEventTimeline).not.toHaveBeenCalled();
    });

    it("missing tokens end paging", async () => {
        const { client, room, set } = setup();
        fillContextTimeline(client, room, set, "$t", page());
        const window = createDetachedWindow(client, room, set);
        await window.load("$t", 2 * 5 + 2);
        expect(window.canPaginate(EventTimeline.BACKWARDS)).toBe(false);
        expect(window.canPaginate(EventTimeline.FORWARDS)).toBe(false);
    });

    it("leaves no listener", () => {
        const { client, room, set } = setup();
        const own = vi.fn();
        room.on(RoomEvent.Timeline, own);
        const before = room.listeners(RoomEvent.Timeline);
        for (let i = 0; i < 5; i++) createDetachedWindow(client, room, set);
        expect(room.listeners(RoomEvent.Timeline)).toEqual(before);
        expect(before).toContain(own);
    });
});
