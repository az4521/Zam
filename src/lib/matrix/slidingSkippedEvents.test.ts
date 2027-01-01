import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MatrixClient } from "matrix-js-sdk";
import { SlidingSyncEvent } from "matrix-js-sdk";

vi.mock("$lib/matrix/slidingSyncPref", async (original) => ({
    ...(await original<object>()),
    isSlidingSyncEnabled: () => true,
    isSlidingSyncKnownSupported: () => true,
}));

import { buildSlidingSync } from "./slidingSync";

const ROOM = "!room:x";

/** A room that holds one message, in a client with these push rules. */
function setup(override: unknown[] = []) {
    const held = [{ getId: () => "$old" }];
    const room = {
        roomId: ROOM,
        hasEncryptionStateEvent: () => true,
        getUnreadNotificationCount: () => 0,
        getLiveTimeline: () => ({ getEvents: () => held }),
        findEventById: (id: string) => held.find((e) => e.getId() === id),
        resetLiveTimeline: vi.fn(),
    };
    const client = {
        getUserId: () => "@me:x",
        getDeviceId: () => "DEV",
        getRoom: (id: string) => (id === ROOM ? room : null),
        baseUrl: "https://x",
        getHomeserverUrl: () => "https://x",
        pushRules: { global: { override, room: [] } },
        slidingSync: vi.fn(),
        on: vi.fn(),
        off: vi.fn(),
    } as unknown as MatrixClient;
    return client;
}

/** Two messages arrived at once: only the newest is delivered. */
const gap = (counts: object) => ({
    limited: true,
    prev_batch: "before-new",
    timeline: [{ event_id: "$new", type: "m.room.encrypted", content: {} }],
    ...counts,
});

describe("messages a gap skipped", () => {
    const onSkippedEvents = vi.fn();
    const build = async (client: MatrixClient) =>
        (await buildSlidingSync(client, {
            onListComplete: () => {},
            onDroppedTimelines: () => {},
            onRoomsUpdated: () => {},
            onReceiptsApplied: () => {},
            onSkippedEvents,
        }))!;
    beforeEach(() => onSkippedEvents.mockClear());

    it("are fetched when the server only reports zero", async () => {
        const sync = await build(setup());
        sync.emit(
            SlidingSyncEvent.RoomData,
            ROOM,
            gap({ notification_count: 0, highlight_count: 0 }) as never,
        );
        expect(onSkippedEvents).toHaveBeenCalledWith(
            ROOM,
            "before-new",
            "$old",
        );
    });

    it("are left alone in a muted room", async () => {
        const sync = await build(setup([{ rule_id: ROOM, actions: [] }]));
        sync.emit(
            SlidingSyncEvent.RoomData,
            ROOM,
            gap({ notification_count: 0, highlight_count: 0 }) as never,
        );
        expect(onSkippedEvents).not.toHaveBeenCalled();
    });

    it("are left alone at zero once the server has counted in any room", async () => {
        const sync = await build(setup());
        sync.emit(SlidingSyncEvent.RoomData, "!other:x", {
            notification_count: 2,
            timeline: [],
        } as never);
        sync.emit(
            SlidingSyncEvent.RoomData,
            ROOM,
            gap({ notification_count: 0, highlight_count: 0 }) as never,
        );
        expect(onSkippedEvents).not.toHaveBeenCalled();
    });
});
