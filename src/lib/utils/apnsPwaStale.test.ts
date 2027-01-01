import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

// apns-pwa/sw.js is un-bundled: evaluate its mirrored stale-notification helpers.
const SW_SOURCE = readFileSync(resolve(ROOT, "apns-pwa/sw.js"), "utf-8");
const start = SW_SOURCE.indexOf("// #region mirrored:apnsStale");
const end = SW_SOURCE.indexOf("// #endregion mirrored:apnsStale");
const sw = new Function(
    `${SW_SOURCE.slice(start, end)}
    return {
        buildStaleSyncFilter,
        staleCandidateNotifications,
        syncStaleSummary,
    };`,
)() as {
    buildStaleSyncFilter: (roomIds: string[]) => Record<string, any>;
    staleCandidateNotifications: (
        list: { data?: Record<string, unknown> }[],
        userId: string,
    ) => { data?: Record<string, unknown> }[];
    syncStaleSummary: (
        json: unknown,
    ) => Record<string, { zero: boolean; redacted: string[] }>;
};

const ROOM = "!room:example.org";
const ROOM2 = "!other:example.org";

function joinedRoom(opts: {
    notif?: number | null;
    hl?: number | null;
    events?: unknown[];
}) {
    const unread: Record<string, number> = {};
    if (opts.notif !== undefined && opts.notif !== null) {
        unread.notification_count = opts.notif;
    }
    if (opts.hl !== undefined && opts.hl !== null) {
        unread.highlight_count = opts.hl;
    }
    return {
        unread_notifications: unread,
        timeline: { events: opts.events ?? [] },
    };
}

describe("apns-pwa stale notification sync parsing", () => {
    it("reports zero when both counts are 0", () => {
        const s = sw.syncStaleSummary({
            rooms: { join: { [ROOM]: joinedRoom({ notif: 0, hl: 0 }) } },
        });
        expect(s[ROOM]).toEqual({ zero: true, redacted: [] });
    });

    it("is not zero when either count is missing or non-zero", () => {
        const s = sw.syncStaleSummary({
            rooms: {
                join: {
                    [ROOM]: joinedRoom({ notif: 1, hl: 0 }),
                    [ROOM2]: joinedRoom({ notif: 0, hl: null }),
                },
            },
        });
        expect(s[ROOM].zero).toBe(false);
        expect(s[ROOM2].zero).toBe(false);
    });

    it("treats a room without unread_notifications as not zero", () => {
        const s = sw.syncStaleSummary({
            rooms: { join: { [ROOM]: { timeline: { events: [] } } } },
        });
        expect(s[ROOM]).toEqual({ zero: false, redacted: [] });
    });

    it("collects the target of an m.room.redaction event (top-level and content)", () => {
        const s = sw.syncStaleSummary({
            rooms: {
                join: {
                    [ROOM]: joinedRoom({
                        notif: 1,
                        hl: 0,
                        events: [
                            {
                                event_id: "$r1",
                                type: "m.room.redaction",
                                redacts: "$a",
                                content: {},
                            },
                            {
                                event_id: "$r2",
                                type: "m.room.redaction",
                                content: { redacts: "$b" },
                            },
                        ],
                    }),
                },
            },
        });
        expect(s[ROOM].redacted).toEqual(["$a", "$b"]);
        expect(s[ROOM].zero).toBe(false);
    });

    it("collects events that carry unsigned.redacted_because", () => {
        const s = sw.syncStaleSummary({
            rooms: {
                join: {
                    [ROOM]: joinedRoom({
                        notif: 0,
                        hl: 0,
                        events: [
                            {
                                event_id: "$gone",
                                type: "m.room.message",
                                content: {},
                                unsigned: {
                                    redacted_because: { event_id: "$r" },
                                },
                            },
                            {
                                event_id: "$kept",
                                type: "m.room.message",
                                content: {},
                                unsigned: {},
                            },
                        ],
                    }),
                },
            },
        });
        expect(s[ROOM].redacted).toEqual(["$gone"]);
    });

    it("omits rooms that are missing from the classic sync response", () => {
        const s = sw.syncStaleSummary({
            rooms: { join: { [ROOM2]: joinedRoom({ notif: 0, hl: 0 }) } },
        });
        expect(s[ROOM]).toBeUndefined();
        expect(s[ROOM2].zero).toBe(true);
    });

    it("returns an empty summary for malformed responses", () => {
        expect(sw.syncStaleSummary(null)).toEqual({});
        expect(sw.syncStaleSummary({})).toEqual({});
        expect(sw.syncStaleSummary({ rooms: { join: null } })).toEqual({});
    });
});

describe("apns-pwa stale notification candidates and filter", () => {
    it("keeps only this account's non-call notifications with a roomId", () => {
        const list = [
            { data: { userId: "@me:x", roomId: ROOM, eventId: "$1" } },
            { data: { userId: "@me:x", roomId: ROOM, isCall: true } },
            { data: { userId: "@me:x" } },
            { data: { userId: "@other:x", roomId: ROOM } },
            {},
        ];
        const out = sw.staleCandidateNotifications(list, "@me:x");
        expect(out).toEqual([list[0]]);
    });

    it("builds the sync filter with the room ids and wildcard not_types", () => {
        const f = sw.buildStaleSyncFilter([ROOM, ROOM2]);
        expect(f.room.rooms).toEqual([ROOM, ROOM2]);
        expect(f.room.timeline).toEqual({ limit: 30 });
        expect(f.room.state.not_types).toEqual(["*"]);
        expect(f.room.include_leave).toBe(false);
        expect(f.presence).toEqual({ not_types: ["*"] });
    });
});
