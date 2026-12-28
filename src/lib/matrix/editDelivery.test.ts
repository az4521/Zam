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
import { installEditSelection, patchEventMapper } from "./editDelivery";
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
