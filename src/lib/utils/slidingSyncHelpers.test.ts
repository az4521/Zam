import { describe, it, expect } from "vitest";
import {
    hasTimelineHole,
    hasUnflaggedScrollback,
    isEmptyTimelineGap,
    isSlidingSyncUnsupportedError,
    isSlidingTimelineGap,
    shouldKickSync,
    nextWindowEnd,
    watchdogOverdueMs,
    roomsWithDroppedTimeline,
    shouldRecoverSkippedEvents,
} from "./slidingSyncHelpers";

describe("hasUnflaggedScrollback", () => {
    const known = (...ids: string[]) => {
        const set = new Set(ids);
        return (id: string) => set.has(id);
    };

    it("spots history resent around an event we hold (timeline_limit raised)", () => {
        expect(
            hasUnflaggedScrollback(
                { timelineEventIds: ["a", "b", "c"] },
                known("c"),
            ),
        ).toBe(true);
    });

    it("ignores new events after a known one", () => {
        expect(
            hasUnflaggedScrollback(
                { timelineEventIds: ["c", "d"] },
                known("c"),
            ),
        ).toBe(false);
    });

    it("ignores an update of only new events", () => {
        expect(
            hasUnflaggedScrollback({ timelineEventIds: ["d", "e"] }, known()),
        ).toBe(false);
    });

    it("leaves updates the SDK already splits itself", () => {
        const timelineEventIds = ["a", "b", "c"];
        expect(
            hasUnflaggedScrollback(
                { limited: true, timelineEventIds },
                known("c"),
            ),
        ).toBe(false);
        expect(
            hasUnflaggedScrollback(
                { initial: true, timelineEventIds },
                known("c"),
            ),
        ).toBe(false);
    });
});

describe("hasTimelineHole", () => {
    const page = (...ids: string[]) =>
        ids.map((id) => ({ id, isRelation: false }));
    const hole = (
        update: { id: string; isRelation: boolean }[],
        live: string[],
        elsewhere: string[] = [],
    ) =>
        hasTimelineHole(
            update,
            live,
            (id) => live.includes(id) || elsewhere.includes(id),
        );

    it("spots unread messages missing between old history and our forward", () => {
        expect(hole(page("new1", "new2", "own"), ["old1", "old2", "own"])).toBe(
            true,
        );
    });

    it("accepts scrollback before the oldest event we hold", () => {
        expect(hole(page("a", "b", "c"), ["c", "d"])).toBe(false);
    });

    it("accepts a page that starts on or after an event we hold", () => {
        expect(hole(page("b", "c", "d"), ["a", "b", "c"])).toBe(false);
        expect(hole(page("d", "e"), ["a", "b"])).toBe(false);
    });

    it("ignores relations and events held outside the live timeline", () => {
        expect(
            hole([{ id: "edit", isRelation: true }, ...page("b")], ["a", "b"]),
        ).toBe(false);
        expect(hole(page("reply", "b"), ["a", "b"], ["reply"])).toBe(false);
    });

    it("leaves a page alone that only orders our events differently", () => {
        expect(hole(page("x", "a", "b"), ["b", "a"])).toBe(false);
    });
});

describe("isEmptyTimelineGap", () => {
    it("spots a limited update whose only event was filtered out", () => {
        const update = { limited: true, timelineEventIds: [] };
        expect(isEmptyTimelineGap(update, false)).toBe(true);
        expect(isEmptyTimelineGap(update, true)).toBe(false);
    });

    it("ignores updates that skipped nothing or brought events", () => {
        expect(
            isEmptyTimelineGap({ limited: false, timelineEventIds: [] }, false),
        ).toBe(false);
        expect(
            isEmptyTimelineGap(
                { limited: true, timelineEventIds: ["a"] },
                false,
            ),
        ).toBe(false);
    });
});

describe("watchdogOverdueMs", () => {
    it("starts at a poll interval plus slack", () => {
        expect(watchdogOverdueMs(0)).toBe(45_000);
    });

    it("doubles with each restart that brought no response, up to 5 minutes", () => {
        expect(watchdogOverdueMs(1)).toBe(90_000);
        expect(watchdogOverdueMs(2)).toBe(180_000);
        expect(watchdogOverdueMs(3)).toBe(300_000);
        expect(watchdogOverdueMs(10)).toBe(300_000);
    });

    it("never fires inside the in-flight request's own allowance", () => {
        expect(watchdogOverdueMs(0, 160_000)).toBe(175_000);
    });

    it("feeds shouldKickSync so a slow download is left alone", () => {
        const overdue = watchdogOverdueMs(1);
        expect(shouldKickSync("watchdog", 60_000, 0, overdue)).toBe(false);
        expect(shouldKickSync("watchdog", 95_000, 0, overdue)).toBe(true);
    });
});

describe("nextWindowEnd", () => {
    it("grows by one step", () => {
        expect(nextWindowEnd(29, 1000, 100)).toBe(129);
    });

    it("clamps to the last index", () => {
        expect(nextWindowEnd(129, 150, 100)).toBe(149);
    });

    it("stops once the window covers every room", () => {
        expect(nextWindowEnd(149, 150, 100)).toBeNull();
        expect(nextWindowEnd(500, 150, 100)).toBeNull();
    });

    it("does nothing before the server has reported a total", () => {
        expect(nextWindowEnd(29, 0, 100)).toBeNull();
        expect(nextWindowEnd(undefined, 500, 100)).toBeNull();
    });
});

describe("isSlidingSyncUnsupportedError", () => {
    it("treats missing-endpoint responses as unsupported", () => {
        expect(isSlidingSyncUnsupportedError({ httpStatus: 404 })).toBe(true);
        expect(isSlidingSyncUnsupportedError({ httpStatus: 405 })).toBe(true);
        expect(isSlidingSyncUnsupportedError({ httpStatus: 501 })).toBe(true);
        expect(
            isSlidingSyncUnsupportedError({ errcode: "M_UNRECOGNIZED" }),
        ).toBe(true);
    });

    it("does not treat transient or auth failures as unsupported", () => {
        expect(isSlidingSyncUnsupportedError({ httpStatus: 500 })).toBe(false);
        expect(isSlidingSyncUnsupportedError({ httpStatus: 429 })).toBe(false);
        expect(isSlidingSyncUnsupportedError({ httpStatus: 401 })).toBe(false);
        expect(isSlidingSyncUnsupportedError(new Error("network"))).toBe(false);
        expect(isSlidingSyncUnsupportedError(null)).toBe(false);
    });
});

describe("isSlidingTimelineGap", () => {
    const liveIds = new Set(["$a", "$b", "$c"]);
    const live = {
        liveIsEmpty: false,
        isKnown: (id: string) => liveIds.has(id),
    };

    it("is a gap when a limited update shares nothing with the room", () => {
        // Room-list update (timeline_limit 1) after several new messages.
        expect(
            isSlidingTimelineGap(
                { limited: true, timelineEventIds: ["$f"] },
                live,
            ),
        ).toBe(true);
    });

    it("is not a gap when the update overlaps the timeline", () => {
        expect(
            isSlidingTimelineGap(
                { limited: true, timelineEventIds: ["$c", "$d", "$e"] },
                live,
            ),
        ).toBe(false);
    });

    it("is not a gap when the events are known outside the live timeline", () => {
        // A notification tap loaded the newest messages into a context
        // timeline (or they are thread replies) before sync delivered them.
        const elsewhere = new Set(["$f", "$g"]);
        expect(
            isSlidingTimelineGap(
                { limited: true, timelineEventIds: ["$f", "$g"] },
                {
                    liveIsEmpty: false,
                    isKnown: (id) => liveIds.has(id) || elsewhere.has(id),
                },
            ),
        ).toBe(false);
    });

    it("is never a gap when the update is not limited", () => {
        expect(
            isSlidingTimelineGap(
                { limited: false, timelineEventIds: ["$d"] },
                live,
            ),
        ).toBe(false);
        expect(isSlidingTimelineGap({ timelineEventIds: ["$d"] }, live)).toBe(
            false,
        );
    });

    it("needs events on both sides", () => {
        expect(
            isSlidingTimelineGap({ limited: true, timelineEventIds: [] }, live),
        ).toBe(false);
        expect(
            isSlidingTimelineGap(
                { limited: true, timelineEventIds: ["$d"] },
                { liveIsEmpty: true, isKnown: () => false },
            ),
        ).toBe(false);
    });
});

describe("shouldKickSync", () => {
    it("always restarts when the browser comes back online", () => {
        expect(shouldKickSync("online", 1_000)).toBe(true);
    });

    it("restarts after the app was hidden for a while", () => {
        // A notification tap after the app sat in the background.
        expect(shouldKickSync("visible", 2_000, 60_000)).toBe(true);
        // A quick app switch (Android task switch, a second away) is enough:
        // the socket may be dead even though the app was gone briefly.
        expect(shouldKickSync("visible", 2_000, 1_000)).toBe(true);
        expect(shouldKickSync("visible", 2_000, 4_999)).toBe(true);
        // Focus flicker (under a second hidden) doesn't disturb a healthy poll.
        expect(shouldKickSync("visible", 2_000, 999)).toBe(false);
        expect(shouldKickSync("visible", 2_000, 0)).toBe(false);
        // ...and a visible return with sync already overdue always restarts.
        expect(shouldKickSync("visible", 90_000, 0)).toBe(true);
        expect(shouldKickSync("visible", 90_000, 999)).toBe(true);
    });

    it("watchdog only fires once a response is well overdue", () => {
        expect(shouldKickSync("watchdog", 30_000)).toBe(false);
        expect(shouldKickSync("watchdog", 44_000)).toBe(false);
        expect(shouldKickSync("watchdog", 46_000)).toBe(true);
    });
});

describe("roomsWithDroppedTimeline", () => {
    const empty = new Set(["!dropped", "!quiet"]);
    const isEmpty = (id: string) => empty.has(id);

    it("names rooms that were sent events but kept none", () => {
        expect(
            roomsWithDroppedTimeline(
                {
                    "!dropped": { timeline: [{ type: "m.reaction" }] },
                    "!kept": { timeline: [{ type: "m.room.message" }] },
                },
                isEmpty,
            ),
        ).toEqual(["!dropped"]);
    });

    it("ignores rooms the response sent no timeline for", () => {
        expect(
            roomsWithDroppedTimeline(
                { "!quiet": { timeline: [] }, "!space": {} },
                isEmpty,
            ),
        ).toEqual([]);
    });

    it("copes with a response without rooms", () => {
        expect(roomsWithDroppedTimeline(undefined, isEmpty)).toEqual([]);
    });
});

describe("shouldRecoverSkippedEvents", () => {
    const base = {
        encrypted: false,
        prevHighlight: 0,
        prevTotal: 3,
        highlight: undefined,
        total: undefined,
        delivered: 1,
        countsSeen: true,
        muted: false,
    };

    it("recovers when the mention count rose", () => {
        expect(shouldRecoverSkippedEvents({ ...base, highlight: 1 })).toBe(
            true,
        );
    });

    it("leaves an unencrypted room alone when only the total rose", () => {
        // No mention among the skipped messages: the newest one, which did
        // arrive, already raises the room's one alert.
        expect(shouldRecoverSkippedEvents({ ...base, total: 6 })).toBe(false);
    });

    it("recovers in an encrypted room when more notified than arrived", () => {
        expect(
            shouldRecoverSkippedEvents({ ...base, encrypted: true, total: 6 }),
        ).toBe(true);
    });

    it("leaves an encrypted room alone when the delivered event accounts for the rise", () => {
        expect(
            shouldRecoverSkippedEvents({ ...base, encrypted: true, total: 4 }),
        ).toBe(false);
    });

    it("ignores counts that fell (read elsewhere) or didn't change", () => {
        expect(
            shouldRecoverSkippedEvents({
                ...base,
                prevHighlight: 2,
                highlight: 0,
                encrypted: true,
                total: 0,
            }),
        ).toBe(false);
        expect(shouldRecoverSkippedEvents(base)).toBe(false);
    });

    it("recovers from a server that only ever reports zero (Synapse)", () => {
        const zeros = {
            ...base,
            prevTotal: 0,
            highlight: 0,
            total: 0,
            countsSeen: false,
        };
        expect(shouldRecoverSkippedEvents(zeros)).toBe(true);
        expect(shouldRecoverSkippedEvents({ ...zeros, encrypted: true })).toBe(
            true,
        );
        // Nothing in a muted room can alert.
        expect(shouldRecoverSkippedEvents({ ...zeros, muted: true })).toBe(
            false,
        );
        // A server that counts means its zero.
        expect(shouldRecoverSkippedEvents({ ...zeros, countsSeen: true })).toBe(
            false,
        );
    });
});
