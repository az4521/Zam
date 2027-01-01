import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

// static/sw.js is un-bundled: evaluate its mirrored read-check helpers directly.
const SW_SOURCE = readFileSync(resolve(ROOT, "static/sw.js"), "utf-8");
const start = SW_SOURCE.indexOf("// #region mirrored:pushReadCheck");
const end = SW_SOURCE.indexOf("// #endregion mirrored:pushReadCheck");
const sw = new Function(
    `${SW_SOURCE.slice(start, end)}
    return {
        syncV3FilterObject,
        syncV3RoomUnread,
        slidingSyncRequestBody,
        threadRootOf,
        slidingSyncEventRead,
        slidingSyncNotificationRead,
        redactedEventIds,
    };`,
)() as {
    syncV3FilterObject: (roomIds: string[]) => Record<string, unknown>;
    redactedEventIds: (json: unknown, roomId: string) => string[];
    syncV3RoomUnread: (json: unknown, roomId: string) => number | null;
    slidingSyncRequestBody: (
        connId: string,
        roomIds: string[],
    ) => Record<string, unknown>;
    threadRootOf: (content: unknown) => string | null;
    slidingSyncEventRead: (
        json: unknown,
        roomId: string,
        selfUserId: string,
        eventId: string,
        eventTs?: number,
        threadKnown?: boolean,
        threadRoot?: string | null,
    ) => boolean | null;
    slidingSyncNotificationRead: (
        json: unknown,
        roomId: string,
        selfUserId: string,
        eventIds: string[],
        latestTs?: number,
    ) => boolean;
};

const ME = "@alice:example.org";
const BOB = "@bob:example.org";
const ROOM = "!room:example.org";

function ev(
    event_id: string,
    sender: string,
    type: string,
    origin_server_ts: number,
    threadRoot: string | null = null,
) {
    return {
        event_id,
        sender,
        type,
        origin_server_ts,
        content: threadRoot
            ? {
                  "m.relates_to": {
                      rel_type: "m.thread",
                      event_id: threadRoot,
                  },
              }
            : {},
    };
}

function slidingResponse(
    roomId: string,
    notif: number | null,
    hl: number | null,
    timeline: unknown[] | null,
    receiptContent: Record<string, unknown> | null,
) {
    const room: Record<string, unknown> = {};
    if (notif !== null) room.notification_count = notif;
    if (hl !== null) room.highlight_count = hl;
    if (timeline !== null) room.timeline = timeline;
    const out: Record<string, unknown> = { rooms: { [roomId]: room } };
    if (receiptContent !== null) {
        out.extensions = {
            receipts: {
                rooms: {
                    [roomId]: {
                        type: "m.receipt",
                        content: receiptContent,
                    },
                },
            },
        };
    }
    return out;
}

function receiptContent(
    eventId: string,
    receiptType: string,
    userId: string,
    threadId: string | null,
) {
    const entry: Record<string, unknown> = { ts: 1000 };
    if (threadId !== null) entry.thread_id = threadId;
    return { [eventId]: { [receiptType]: { [userId]: entry } } };
}

describe("static/sw.js push read-check mirror", () => {
    it("builds a room-scoped /v3/sync filter", () => {
        const filter = sw.syncV3FilterObject(["!a:x", "!b:x"]) as {
            room: {
                rooms: string[];
                timeline: { limit: number };
                state: { lazy_load_members: boolean };
                include_leave: boolean;
            };
        };
        expect(filter.room.rooms).toEqual(["!a:x", "!b:x"]);
        expect(filter.room.timeline.limit).toBe(30);
        expect(filter.room.state.lazy_load_members).toBe(true);
        expect(filter.room.include_leave).toBe(false);
    });

    it("parses classic /v3/sync unread counts", () => {
        const make = (n: unknown, h: unknown) => ({
            rooms: {
                join: {
                    [ROOM]: {
                        unread_notifications: {
                            notification_count: n,
                            highlight_count: h,
                        },
                    },
                },
            },
        });
        expect(sw.syncV3RoomUnread(make(0, 0), ROOM)).toBe(0);
        expect(sw.syncV3RoomUnread(make(3, 1), ROOM)).toBe(3);
        expect(sw.syncV3RoomUnread(make(1, 2), ROOM)).toBe(2);
        expect(sw.syncV3RoomUnread(JSON.stringify(make(0, 0)), ROOM)).toBe(0);
        expect(
            sw.syncV3RoomUnread({ rooms: { invite: { [ROOM]: {} } } }, ROOM),
        ).toBeNull();
        expect(sw.syncV3RoomUnread("not json", ROOM)).toBeNull();
        expect(sw.syncV3RoomUnread(null, ROOM)).toBeNull();
    });

    it("builds sliding sync body with timeline_limit 30 and receipts extension", () => {
        const req = sw.slidingSyncRequestBody("zam-push-check", [ROOM]) as {
            conn_id: string;
            room_subscriptions: Record<string, { timeline_limit: number }>;
            extensions: { receipts: { enabled: boolean; rooms: string[] } };
        };
        expect(req.conn_id).toBe("zam-push-check");
        expect(req.room_subscriptions[ROOM].timeline_limit).toBe(30);
        expect(req.extensions.receipts.enabled).toBe(true);
        expect(req.extensions.receipts.rooms).toEqual([ROOM]);
    });

    it("treats positive sliding sync counts as unread", () => {
        const tl = [ev("$e1", BOB, "m.room.message", 100)];
        const rc = receiptContent("$e1", "m.read", ME, null);
        expect(
            sw.slidingSyncEventRead(
                slidingResponse(ROOM, 2, 0, tl, rc),
                ROOM,
                ME,
                "$e1",
                100,
                true,
                null,
            ),
        ).toBe(false);
        expect(
            sw.slidingSyncEventRead(
                slidingResponse(ROOM, 0, 1, tl, rc),
                ROOM,
                ME,
                "$e1",
                100,
                true,
                null,
            ),
        ).toBe(false);
    });

    it("confirms read from m.read and m.read.private when counts are 0 or omitted", () => {
        const tl = [
            ev("$e1", BOB, "m.room.message", 100),
            ev("$e2", BOB, "m.room.message", 200),
            ev("$e3", BOB, "m.room.message", 300),
        ];
        const rc = receiptContent("$e2", "m.read", ME, null);
        for (const c of [0, null]) {
            const json = slidingResponse(ROOM, c, c, tl, rc);
            expect(
                sw.slidingSyncEventRead(json, ROOM, ME, "$e1", 100, true, null),
            ).toBe(true);
            expect(
                sw.slidingSyncEventRead(json, ROOM, ME, "$e2", 200, true, null),
            ).toBe(true);
            expect(
                sw.slidingSyncEventRead(json, ROOM, ME, "$e3", 300, true, null),
            ).toBe(false);
        }

        const priv = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$e2", "m.read.private", ME, "main"),
        );
        expect(
            sw.slidingSyncEventRead(priv, ROOM, ME, "$e1", 100, true, null),
        ).toBe(true);
        expect(
            sw.slidingSyncEventRead(priv, ROOM, ME, "$e3", 300, true, null),
        ).toBe(false);
    });

    it("isolates main and thread receipts unless unthreaded", () => {
        const tl = [
            ev("$main1", BOB, "m.room.message", 100),
            ev("$t1", BOB, "m.room.message", 200, "$root"),
            ev("$main2", BOB, "m.room.message", 300),
        ];
        const mainRead = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$main2", "m.read", ME, "main"),
        );
        expect(
            sw.slidingSyncEventRead(
                mainRead,
                ROOM,
                ME,
                "$main1",
                100,
                true,
                null,
            ),
        ).toBe(true);
        expect(
            sw.slidingSyncEventRead(
                mainRead,
                ROOM,
                ME,
                "$t1",
                200,
                true,
                "$root",
            ),
        ).toBe(false);

        const threadRead = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$t1", "m.read", ME, "$root"),
        );
        expect(
            sw.slidingSyncEventRead(
                threadRead,
                ROOM,
                ME,
                "$main1",
                100,
                true,
                null,
            ),
        ).toBe(false);
        expect(
            sw.slidingSyncEventRead(
                threadRead,
                ROOM,
                ME,
                "$t1",
                200,
                true,
                "$root",
            ),
        ).toBe(true);

        const unthreaded = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$main2", "m.read", ME, null),
        );
        expect(
            sw.slidingSyncEventRead(
                unthreaded,
                ROOM,
                ME,
                "$t1",
                200,
                true,
                "$root",
            ),
        ).toBe(true);
    });

    it("treats own later reply in same thread as read, not reactions", () => {
        const tlReaction = [
            ev("$e1", BOB, "m.room.message", 100),
            ev("$r1", ME, "m.reaction", 200),
        ];
        expect(
            sw.slidingSyncEventRead(
                slidingResponse(ROOM, 0, 0, tlReaction, null),
                ROOM,
                ME,
                "$e1",
                100,
                true,
                null,
            ),
        ).toBe(false);

        const tlMsg = [
            ev("$e1", BOB, "m.room.message", 100),
            ev("$t1", ME, "m.room.message", 150, "$root"),
            ev("$m1", ME, "m.room.message", 200),
        ];
        expect(
            sw.slidingSyncEventRead(
                slidingResponse(ROOM, 0, 0, tlMsg, null),
                ROOM,
                ME,
                "$e1",
                100,
                true,
                null,
            ),
        ).toBe(true);

        const tlOnlyThread = [
            ev("$e1", BOB, "m.room.message", 100),
            ev("$t1", ME, "m.room.message", 150, "$root"),
        ];
        expect(
            sw.slidingSyncEventRead(
                slidingResponse(ROOM, 0, 0, tlOnlyThread, null),
                ROOM,
                ME,
                "$e1",
                100,
                true,
                null,
            ),
        ).toBe(false);
    });

    it("requires strictly older eventTs when event scrolled past the 30-event tail", () => {
        const tl = [
            ev("$newer1", BOB, "m.room.message", 500),
            ev("$newer2", BOB, "m.room.message", 600),
        ];
        const json = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$newer2", "m.read", ME, "main"),
        );
        expect(
            sw.slidingSyncEventRead(json, ROOM, ME, "$old", 200, true, null),
        ).toBe(true);
        expect(
            sw.slidingSyncEventRead(
                json,
                ROOM,
                ME,
                "$unlisted",
                0,
                false,
                null,
            ),
        ).toBe(false);
        expect(
            sw.slidingSyncEventRead(
                json,
                ROOM,
                ME,
                "$brandNew",
                700,
                true,
                null,
            ),
        ).toBe(false);
        expect(
            sw.slidingSyncEventRead(
                json,
                ROOM,
                ME,
                "$oldUnknownThread",
                200,
                false,
                null,
            ),
        ).toBe(false);

        const unthreaded = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$newer2", "m.read", ME, null),
        );
        expect(
            sw.slidingSyncEventRead(
                unthreaded,
                ROOM,
                ME,
                "$oldUnknownThread",
                200,
                false,
                null,
            ),
        ).toBe(true);
    });

    it("checks all notification lines and legacy fallback", () => {
        const tl = [
            ev("$e1", BOB, "m.room.message", 100),
            ev("$e2", BOB, "m.room.message", 200),
        ];
        const partial = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$e1", "m.read", ME, "main"),
        );
        expect(
            sw.slidingSyncNotificationRead(
                partial,
                ROOM,
                ME,
                ["$e1", "$e2"],
                200,
            ),
        ).toBe(false);
        expect(
            sw.slidingSyncNotificationRead(partial, ROOM, ME, ["$e1"], 100),
        ).toBe(true);
        expect(sw.slidingSyncNotificationRead(partial, ROOM, ME, [], 0)).toBe(
            false,
        );

        const allRead = slidingResponse(
            ROOM,
            0,
            0,
            tl,
            receiptContent("$e2", "m.read", ME, "main"),
        );
        expect(sw.slidingSyncNotificationRead(allRead, ROOM, ME, [], 0)).toBe(
            true,
        );
    });

    it("collects redacted event ids from sliding sync timelines", () => {
        const redaction = {
            event_id: "$red1",
            sender: BOB,
            type: "m.room.redaction",
            origin_server_ts: 400,
            redacts: "$gone1",
            content: {},
        };
        const contentRedaction = {
            event_id: "$red2",
            sender: BOB,
            type: "m.room.redaction",
            origin_server_ts: 410,
            content: { redacts: "$gone2" },
        };
        const tombstone = {
            event_id: "$gone3",
            sender: BOB,
            type: "m.room.message",
            origin_server_ts: 300,
            content: {},
            unsigned: { redacted_because: { event_id: "$red3" } },
        };
        const json = slidingResponse(
            ROOM,
            0,
            0,
            [tombstone, redaction, contentRedaction, redaction],
            null,
        );
        expect(sw.redactedEventIds(json, ROOM)).toEqual([
            "$gone3",
            "$gone1",
            "$gone2",
        ]);
        expect(sw.redactedEventIds(JSON.stringify(json), ROOM)).toEqual([
            "$gone3",
            "$gone1",
            "$gone2",
        ]);
    });

    it("collects redacted event ids from classic sync timelines", () => {
        const json = {
            rooms: {
                join: {
                    [ROOM]: {
                        timeline: {
                            events: [
                                {
                                    event_id: "$gone1",
                                    type: "m.room.message",
                                    content: {},
                                    unsigned: { redacted_because: {} },
                                },
                                {
                                    event_id: "$red1",
                                    type: "m.room.redaction",
                                    redacts: "$gone2",
                                    content: {},
                                },
                            ],
                        },
                    },
                },
            },
        };
        expect(sw.redactedEventIds(json, ROOM)).toEqual(["$gone1", "$gone2"]);
    });

    it("returns [] for a missing room, no redactions, or garbage", () => {
        const json = slidingResponse(
            ROOM,
            0,
            0,
            [ev("$e1", BOB, "m.room.message", 100)],
            null,
        );
        expect(sw.redactedEventIds(json, "!other:example.org")).toEqual([]);
        expect(sw.redactedEventIds(json, ROOM)).toEqual([]);
        expect(sw.redactedEventIds("not json", ROOM)).toEqual([]);
        expect(sw.redactedEventIds(null, ROOM)).toEqual([]);
        expect(sw.redactedEventIds({ rooms: null }, ROOM)).toEqual([]);
        expect(sw.redactedEventIds(json, "")).toEqual([]);
    });

    it("fails safely on unreadable responses", () => {
        expect(
            sw.slidingSyncEventRead(null, ROOM, ME, "$1", 0, false, null),
        ).toBeNull();
        expect(
            sw.slidingSyncEventRead("bad", ROOM, ME, "$1", 0, false, null),
        ).toBeNull();
        expect(
            sw.slidingSyncEventRead({}, ROOM, ME, "$1", 0, false, null),
        ).toBeNull();
        expect(sw.slidingSyncNotificationRead({}, ROOM, ME, [], 0)).toBe(false);
    });
});
