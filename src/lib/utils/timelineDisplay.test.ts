import { describe, it, expect } from "vitest";
import {
    shouldShowHeader,
    hiddenRuns,
    countMessageRows,
    dateSeparatorLabel,
    unreadDividerBefore,
    unreadDividerIndex,
    isNearBottom,
    timelineKey,
} from "./timelineDisplay";

// Minimal structural stand-in for a MatrixEvent in chronological lists.
function ev(id: string, sender: string, ts: number) {
    return {
        getId: () => id,
        getSender: () => sender,
        getTs: () => ts,
    };
}

const MIN = 60_000;

describe("hiddenRuns", () => {
    const reasonOf = (e: { getSender(): string }) =>
        e.getSender() === "@ignored"
            ? "ignored"
            : e.getSender() === "@blocked"
              ? "blocked"
              : null;
    const events = ["@ignored", "@ignored", "@a", "@ignored", "@blocked"].map(
        (sender, i) => ev(`$${i}`, sender, i),
    );

    it("joins neighbours with the same reason", () => {
        const runs = hiddenRuns(events, reasonOf, () => false);
        expect(runs.map((r) => r?.start ?? null)).toEqual([0, 0, null, 3, 4]);
        expect(runs[0]).toBe(runs[1]);
        expect(runs[0]?.ids).toEqual(["$0", "$1"]);
        expect(runs[4]?.reason).toBe("blocked");
    });

    it("splits where something is drawn between the rows", () => {
        const runs = hiddenRuns(
            events,
            reasonOf,
            () => false,
            (i) => i === 1,
        );
        expect(runs.map((r) => r?.start ?? null)).toEqual([0, 1, null, 3, 4]);
    });

    it("opens the whole block when one of its messages is shown", () => {
        const runs = hiddenRuns(events, reasonOf, (id) => id === "$1");
        expect(runs.map((r) => r?.open ?? null)).toEqual([
            true,
            true,
            null,
            false,
            false,
        ]);
    });
});

describe("shouldShowHeader (chronological order)", () => {
    it("shows a header for the first message", () => {
        const events = [ev("$a", "@alice:hs", 1000)];
        expect(shouldShowHeader(events, 0)).toBe(true);
    });

    it("hides the header for a quick follow-up from the same sender", () => {
        const events = [
            ev("$a", "@alice:hs", 1000),
            ev("$b", "@alice:hs", 1000 + 2 * MIN),
        ];
        expect(shouldShowHeader(events, 1)).toBe(false);
    });

    it("shows a header when the sender changes", () => {
        const events = [
            ev("$a", "@alice:hs", 1000),
            ev("$b", "@bob:hs", 1000 + MIN),
        ];
        expect(shouldShowHeader(events, 1)).toBe(true);
    });

    it("shows a header after more than five minutes of silence", () => {
        const events = [
            ev("$a", "@alice:hs", 1000),
            ev("$b", "@alice:hs", 1000 + 6 * MIN),
        ];
        expect(shouldShowHeader(events, 1)).toBe(true);
    });

    it("hides the header at exactly five minutes", () => {
        const events = [
            ev("$a", "@alice:hs", 1000),
            ev("$b", "@alice:hs", 1000 + 5 * MIN),
        ];
        expect(shouldShowHeader(events, 1)).toBe(false);
    });
});

describe("dateSeparatorLabel — boundary ts or null (formatting lives in timeFormat)", () => {
    // Local-time components so same-day comparison is timezone-stable.
    const dayA = new Date(2026, 6, 3, 10, 0).getTime();
    const dayB = new Date(2026, 6, 10, 10, 0).getTime();

    it("returns the first loaded message's ts", () => {
        const events = [ev("$a", "@alice:hs", dayA)];
        expect(dateSeparatorLabel(events, 0)).toBe(dayA);
    });

    it("returns null between two messages on the same day", () => {
        const events = [
            ev("$a", "@alice:hs", dayA),
            ev("$b", "@alice:hs", dayA + MIN),
        ];
        expect(dateSeparatorLabel(events, 1)).toBeNull();
    });

    it("returns the current message's ts at a day boundary", () => {
        const events = [ev("$a", "@alice:hs", dayA), ev("$b", "@bob:hs", dayB)];
        expect(dateSeparatorLabel(events, 1)).toBe(dayB);
    });
});

describe("unreadDividerBefore", () => {
    const events = [
        ev("$read1", "@alice:hs", 1000),
        ev("$read2", "@bob:hs", 2000),
        ev("$unread1", "@alice:hs", 3000),
        ev("$unread2", "@bob:hs", 4000),
    ];

    it("places the divider directly before the first unread message", () => {
        expect(unreadDividerBefore(events, 2, "$read2")).toBe(true);
    });

    it("does not place the divider anywhere else", () => {
        expect(unreadDividerBefore(events, 0, "$read2")).toBe(false);
        expect(unreadDividerBefore(events, 1, "$read2")).toBe(false);
        expect(unreadDividerBefore(events, 3, "$read2")).toBe(false);
    });

    it("places no divider when the read marker is not in the loaded window", () => {
        for (let i = 0; i < events.length; i++) {
            expect(unreadDividerBefore(events, i, "$elsewhere")).toBe(false);
        }
    });

    it("places no divider without a read marker", () => {
        for (let i = 0; i < events.length; i++) {
            expect(unreadDividerBefore(events, i, null)).toBe(false);
        }
    });
});

describe("isNearBottom", () => {
    it("is true at the exact bottom", () => {
        expect(isNearBottom(900, 100, 1000)).toBe(true);
    });

    it("is true within the slack distance", () => {
        expect(isNearBottom(801, 100, 1000)).toBe(true);
    });

    it("is false beyond the slack distance", () => {
        expect(isNearBottom(750, 100, 1000)).toBe(false);
    });

    it("is true when the content does not fill the viewport", () => {
        expect(isNearBottom(0, 500, 300)).toBe(true);
    });
});

describe("timelineKey", () => {
    it("stays the same when a local echo gets its real event id", () => {
        let id = "~!room:txn1";
        const echo = { getId: () => id, getTxnId: () => "txn1" };
        const before = timelineKey(echo);
        id = "$real";
        expect(timelineKey(echo)).toBe(before);
    });

    it("falls back to the event id for events with no transaction id", () => {
        expect(
            timelineKey({ getId: () => "$other", getTxnId: () => undefined }),
        ).toBe("$other");
    });
});

describe("unreadDividerIndex", () => {
    const events = [
        ev("$a", "@alice:hs", 1000),
        ev("$b", "@bob:hs", 2000),
        ev("$c", "@alice:hs", 3000),
    ];

    it("goes after the receipt's event when it is loaded", () => {
        expect(unreadDividerIndex(events, "$a", 1000)).toBe(1);
    });

    it("has no spot when the receipt is on the newest row", () => {
        expect(unreadDividerIndex(events, "$c", 3000)).toBe(-1);
    });

    it("falls back to the receipt's time for an unloaded event", () => {
        expect(unreadDividerIndex(events, "$hidden", 2500)).toBe(2);
        expect(unreadDividerIndex(events, null, 1500)).toBe(1);
    });

    it("is unknown while the rows don't reach back to the receipt", () => {
        expect(unreadDividerIndex(events, "$old", 500)).toBe(-1);
        expect(unreadDividerIndex(events, null, null)).toBe(-1);
    });

    it("has no spot when everything loaded is older than the receipt", () => {
        expect(unreadDividerIndex(events, "$gone", 4000)).toBe(-1);
    });
});

describe("shouldShowHeader around membership lines", () => {
    function member(id: string, sender: string, ts: number) {
        return { ...ev(id, sender, ts), getType: () => "m.room.member" };
    }
    function msg(id: string, sender: string, ts: number) {
        return { ...ev(id, sender, ts), getType: () => "m.room.message" };
    }

    it("starts a new header after a membership line from the same sender", () => {
        const events = [
            msg("a", "@kim", 0),
            member("m", "@kim", MIN),
            msg("b", "@kim", 2 * MIN),
        ];
        expect(shouldShowHeader(events, 2)).toBe(true);
    });

    it("keeps grouping two messages when no membership line is between them", () => {
        const events = [msg("a", "@kim", 0), msg("b", "@kim", MIN)];
        expect(shouldShowHeader(events, 1)).toBe(false);
    });
});

describe("countMessageRows", () => {
    it("leaves membership lines out of the unread count", () => {
        const rows = [
            { ...ev("a", "@kim", 0), getType: () => "m.room.message" },
            { ...ev("m", "@kim", 1), getType: () => "m.room.member" },
            { ...ev("b", "@kim", 2), getType: () => "m.room.message" },
        ];
        expect(countMessageRows(rows)).toBe(2);
    });
});
