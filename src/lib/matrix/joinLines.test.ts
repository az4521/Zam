import { beforeEach, describe, expect, it } from "vitest";
import {
    createClient,
    EventType,
    MatrixEvent,
    PendingEventOrdering,
    Room,
} from "matrix-js-sdk";
import { getTimelineMessages, postingRulesKey } from "./client";
import { installClient } from "./runtime";
import { settingsState } from "$lib/stores/settings.svelte";

const ROOM = "!r:example.org";
const ADMIN = "@admin:example.org";
const READER = "@reader:example.org";
let n = 0;

function state(type: string, sender: string, key: string, content: object) {
    return new MatrixEvent({
        type,
        sender,
        state_key: key,
        content: content as never,
        room_id: ROOM,
        event_id: `$${type}-${++n}`,
        origin_server_ts: n,
    });
}

function setUp() {
    const client = createClient({
        baseUrl: "https://example.org",
        userId: ADMIN,
    });
    const room = new Room(ROOM, client, ADMIN, {
        pendingEventOrdering: PendingEventOrdering.Detached,
    });
    client.store.storeRoom(room);
    installClient(client);
    const add = (events: MatrixEvent[]) =>
        room.addLiveEvents(events, { addToState: true });
    const levels = (content: object) =>
        state(EventType.RoomPowerLevels, ADMIN, "", content);
    const join = (id: string) =>
        state(EventType.RoomMember, id, id, { membership: "join" });
    const shown = () => getTimelineMessages(room).map((e) => e.getStateKey());
    return { room, add, levels, join, shown };
}

describe("join lines in an announcement room", () => {
    beforeEach(() => {
        settingsState.showJoinEvents = true;
        settingsState.hideReadOnlyJoins = true;
    });

    it("leaves out only the people who may not post", async () => {
        const { add, levels, join, shown } = setUp();
        await add([join(ADMIN), join(READER)]);
        // No power levels yet: nothing to go by.
        expect(shown()).toEqual([ADMIN, READER]);
        await add([levels({ events_default: 50, users: { [ADMIN]: 100 } })]);
        expect(shown()).toEqual([ADMIN]);
        settingsState.hideReadOnlyJoins = false;
        expect(shown()).toEqual([ADMIN, READER]);
    });

    it("brings the line back once they may post", async () => {
        const { room, add, levels, join, shown } = setUp();
        await add([join(READER), levels({ events_default: 50 })]);
        expect(shown()).toEqual([]);
        const before = postingRulesKey(room);
        await add([levels({ events_default: 0 })]);
        expect(postingRulesKey(room)).not.toBe(before);
        expect(shown()).toEqual([READER]);
    });

    it("goes by the level for encrypted messages in an encrypted room", async () => {
        const { add, levels, join, shown } = setUp();
        await add([
            join(READER),
            levels({ events: { "m.room.encrypted": 50 } }),
        ]);
        expect(shown()).toEqual([READER]);
        await add([
            state(EventType.RoomEncryption, ADMIN, "", {
                algorithm: "m.megolm.v1.aes-sha2",
            }),
        ]);
        expect(shown()).toEqual([]);
    });
});
