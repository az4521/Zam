import { beforeAll, describe, expect, it, vi } from "vitest";
import {
    createClient,
    EventStatus,
    MatrixEvent,
    MatrixEventEvent,
    Room,
    type IEvent,
    type MatrixClient,
} from "matrix-js-sdk";
import { installSharedReEmitter } from "./sharedReEmitter";
import {
    installEditSelection,
    loadNewestEdit,
    patchEventMapper,
} from "./editDelivery";
import { editToApply } from "$lib/utils/bundledEdit";

const ROOM_ID = "!room:example.org";
const ALICE = "@alice:example.org";

beforeAll(() => {
    installSharedReEmitter();
    installEditSelection();
});

function message(id: string, ts: number, edit?: Partial<IEvent>) {
    return {
        event_id: id,
        room_id: ROOM_ID,
        sender: ALICE,
        type: "m.room.message",
        origin_server_ts: ts,
        content: { msgtype: "m.text", body: "original" },
        unsigned: edit ? { "m.relations": { "m.replace": edit } } : {},
    } as Partial<IEvent>;
}

function edit(id: string, ts: number, body: string, target = "$target") {
    return {
        event_id: id,
        room_id: ROOM_ID,
        sender: ALICE,
        type: "m.room.message",
        origin_server_ts: ts,
        content: {
            msgtype: "m.text",
            body: `* ${body}`,
            "m.new_content": { msgtype: "m.text", body },
            "m.relates_to": { rel_type: "m.replace", event_id: target },
        },
        unsigned: {},
    } as Partial<IEvent>;
}

function setup(): { client: MatrixClient; room: Room } {
    const client = createClient({
        baseUrl: "https://example.org",
        userId: ALICE,
    });
    const room = new Room(ROOM_ID, client, ALICE);
    client.store.storeRoom(room);
    patchEventMapper(client);
    return { client, room };
}

const live = (room: Room, ...events: MatrixEvent[]) =>
    room.addLiveEvents(events, { addToState: false });
const settle = () => new Promise((r) => setTimeout(r, 0));

describe("edit updates reach the client", () => {
    it("for a message mapped after an already known one", async () => {
        const { client, room } = setup();
        await live(room, client.getEventMapper()(message("$known", 1)));
        const mapper = client.getEventMapper();
        mapper(message("$known", 1));
        await live(room, mapper(message("$target", 2)));
        const replaced = vi.fn();
        client.on(MatrixEventEvent.Replaced as never, replaced as never);
        await live(room, client.getEventMapper()(edit("$e1", 3, "new")));
        await settle();
        expect(room.findEventById("$target")!.getContent().body).toBe("new");
        expect(replaced).toHaveBeenCalledTimes(1);
    });

    it("for an old message whose bundled edit is already loaded", async () => {
        const { client, room } = setup();
        const e1 = edit("$e1", 3, "first");
        // The edit is in the live timeline, its message is not.
        room.getUnfilteredTimelineSet().addLiveEvent(
            client.getEventMapper()(e1),
            { addToState: false },
        );
        const target = client.getEventMapper()(message("$target", 1, e1));
        room.addEventsToTimeline([target], true, false, room.getLiveTimeline());
        await settle();
        const replaced = vi.fn();
        client.on(MatrixEventEvent.Replaced as never, replaced as never);
        await live(room, client.getEventMapper()(edit("$e2", 4, "second")));
        await settle();
        expect(target.getContent().body).toBe("second");
        expect(replaced).toHaveBeenCalledTimes(1);
    });
});

describe("which edit is applied", () => {
    it("shows our own unsent edit when this device's clock is behind", async () => {
        const { client, room } = setup();
        const map = client.getEventMapper();
        const target = map(message("$target", 1000));
        await live(room, target, map(edit("$e1", 9000, "first")));
        const echo = new MatrixEvent(edit("~local", 5000, "second"));
        echo.setStatus(EventStatus.SENDING);
        room.relations.aggregateChildEvent(echo);
        await settle();
        expect(target.getContent().body).toBe("second");
    });

    it("falls back to the edit before a deleted bundled one", async () => {
        const { client, room } = setup();
        const map = client.getEventMapper();
        const target = map(message("$target", 1, edit("$e2", 5, "second")));
        await live(room, target, map(edit("$e1", 3, "first")));
        await settle();
        expect(target.getContent().body).toBe("second");
        const bundled = target.replacingEvent()!;
        bundled.makeRedacted(
            new MatrixEvent({
                type: "m.room.redaction",
                event_id: "$r",
                room_id: ROOM_ID,
                sender: ALICE,
                content: {},
            }),
            room,
        );
        await settle();
        expect(target.getContent().body).toBe("first");
    });

    it("finds the edit for a second copy of the message", async () => {
        const { client, room } = setup();
        const map = client.getEventMapper();
        // A window built ahead of time holds its own copy.
        const copy = map(message("$target", 1));
        const main = map(message("$target", 1));
        await live(room, main, map(edit("$e1", 3, "new")));
        await settle();
        expect(main.getContent().body).toBe("new");
        expect(copy.getContent().body).toBe("original");
        const newest = editToApply(room.relations, copy);
        copy.makeReplaced(newest!);
        expect(copy.getContent().body).toBe("new");
        expect(editToApply(room.relations, copy)).toBeNull();
    });
});

describe("edits with the same time", () => {
    it.each([
        [["$e1", "$e2", "$e3"]],
        [["$e3", "$e2", "$e1"]],
        [["$e2", "$e3", "$e1"]],
    ])("shows the largest event id when they arrive as %j", async (order) => {
        const { client, room } = setup();
        const map = client.getEventMapper();
        const target = map(message("$target", 1));
        await live(room, target);
        for (const id of order) await live(room, map(edit(id, 5, id)));
        await settle();
        expect(target.getContent().body).toBe("$e3");
    });
});

describe("loading the newest edit", () => {
    function serving(client: MatrixClient, ...edits: Partial<IEvent>[]) {
        const fetchRelations = vi.fn(async () => ({ chunk: edits }));
        (client as unknown as Record<string, unknown>).fetchRelations =
            fetchRelations;
        return fetchRelations;
    }

    it("shows the newest edit, not the older one that was loaded", async () => {
        const { client, room } = setup();
        const map = client.getEventMapper();
        const target = map(message("$target", 1));
        await live(room, target, map(edit("$e1", 3, "first")));
        await settle();
        expect(target.getContent().body).toBe("first");
        serving(client, edit("$e2", 9, "newest"), edit("$e1", 3, "first"));
        const replaced = vi.fn();
        client.on(MatrixEventEvent.Replaced as never, replaced as never);
        await loadNewestEdit(client, room, target, () => true);
        expect(target.getContent().body).toBe("newest");
        expect(replaced).toHaveBeenCalled();
    });

    it("also for a copy the room does not hold, such as a reply target", async () => {
        const { client, room } = setup();
        const copy = client.getEventMapper()(message("$target", 1));
        serving(client, edit("$e2", 9, "newest"));
        await loadNewestEdit(client, room, copy, () => true);
        expect(copy.getContent().body).toBe("newest");
    });

    it("applies nothing once the account has changed", async () => {
        const { client, room } = setup();
        const copy = client.getEventMapper()(message("$target", 1));
        serving(client, edit("$e2", 9, "newest"));
        await loadNewestEdit(client, room, copy, () => false);
        expect(copy.getContent().body).toBe("original");
    });
});

describe("our own edit whose copy from sync was missed", () => {
    /** Send an edit that the server acknowledges `ago` ms before now. */
    async function sentEdit(ago: number) {
        const { client, room } = setup();
        const map = client.getEventMapper();
        const now = Date.now();
        const target = map(message("$target", now - 1e6));
        await live(room, target);
        const echo = new MatrixEvent(edit("~r:tx", now - ago, "first"));
        echo.setStatus(EventStatus.SENDING);
        echo.setTxnId("tx");
        room.addPendingEvent(echo, "tx");
        room.updatePendingEvent(echo, EventStatus.SENT, "$e1");
        await settle();
        expect(target.getContent().body).toBe("first");
        return { room, map, target, now };
    }

    it("does not win over a later edit for good", async () => {
        const { room, map, target, now } = await sentEdit(120_000);
        await live(room, map(edit("$e2", now, "second")));
        await settle();
        expect(target.getContent().body).toBe("second");
    });

    it("gives way at once when its copy came without a transaction id", async () => {
        const { room, map, target, now } = await sentEdit(10);
        room.relations.aggregateChildEvent(map(edit("$e1", now - 10, "first")));
        await live(room, map(edit("$e2", now, "second")));
        await settle();
        expect(target.getContent().body).toBe("second");
    });
});
