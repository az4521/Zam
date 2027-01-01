import { describe, expect, it } from "vitest";
import { dividerRow, planRoomOpen, type OpenEvent } from "./roomOpenPlan";

const ME = "@me:x";
const OTHER = "@other:x";

function ev(id: string, sender: string, ts: number): OpenEvent {
    return { getId: () => id, getSender: () => sender, getTs: () => ts };
}

type Input = Parameters<typeof planRoomOpen>[0];
const plan = (input: Partial<Input>) =>
    planRoomOpen({
        shown: [],
        live: input.shown ?? [],
        me: ME,
        marker: null,
        receipt: null,
        marked: null,
        ...input,
    });

describe("planRoomOpen", () => {
    const a = ev("$a", OTHER, 100);
    const b = ev("$b", OTHER, 200);
    const c = ev("$c", OTHER, 300);

    it("opens at the loaded rows when they hold the read position", () => {
        expect(
            plan({
                shown: [a, b, c],
                marker: "$b",
                receipt: { eventId: "$b", ts: 210 },
            }),
        ).toEqual({
            kind: "loaded",
            readUpTo: "$b",
            readTs: 210,
            fromFirst: false,
        });
    });

    it("places a receipt on a hidden event by its time", () => {
        const hidden = ev("$join", OTHER, 210);
        expect(
            plan({
                shown: [a, b, c],
                live: [a, b, hidden, c],
                marker: "$join",
                receipt: { eventId: "$join", ts: 210 },
            }).kind,
        ).toBe("loaded");
    });

    it("needs a window when the read position is not loaded", () => {
        expect(
            plan({
                shown: [c],
                marker: "$old",
                receipt: { eventId: "$old", ts: 50 },
            }),
        ).toEqual({
            kind: "window",
            readUpTo: "$old",
            readTs: 50,
            fromFirst: false,
        });
    });

    it("opens at the newest when only own or hidden events follow the receipt", () => {
        const mine = ev("$mine", ME, 400);
        const hidden = ev("$reaction", OTHER, 500);
        expect(
            plan({
                shown: [a, b, mine],
                live: [a, b, mine, hidden],
                marker: "$b",
                receipt: { eventId: "$b", ts: 210 },
            }),
        ).toEqual({ kind: "newest", readTs: 210 });
    });

    it("uses the receipt when its event is unknown", () => {
        expect(
            plan({ shown: [c], receipt: { eventId: "$old", ts: 50 } }),
        ).toEqual({
            kind: "window",
            readUpTo: "$old",
            readTs: 50,
            fromFirst: false,
        });
    });

    it("opens at the newest when it is not newer than the receipt", () => {
        expect(
            plan({ shown: [c], receipt: { eventId: "$old", ts: 300 } }).kind,
        ).toBe("newest");
    });

    it("opens at the newest when that message is mine", () => {
        expect(
            plan({
                shown: [ev("$mine", ME, 300)],
                receipt: { eventId: "$old", ts: 50 },
            }),
        ).toEqual({ kind: "newest", readTs: 50 });
    });

    it("starts at the message the room was marked unread from", () => {
        const marked = { from: { eventId: "$b", ts: 200 } };
        expect(plan({ shown: [a, b, c], marker: "$c", marked })).toEqual({
            kind: "loaded",
            readUpTo: "$b",
            readTs: 199,
            fromFirst: true,
        });
        expect(plan({ shown: [c], marker: "$c", marked }).kind).toBe("window");
    });

    it("uses the last shown message when marked without one", () => {
        expect(plan({ shown: [a, b], marked: { from: null } })).toEqual({
            kind: "loaded",
            readUpTo: "$b",
            readTs: 199,
            fromFirst: true,
        });
    });

    it("opens an empty room at the newest", () => {
        expect(plan({})).toEqual({ kind: "newest", readTs: null });
        expect(plan({ marked: { from: null } }).kind).toBe("newest");
    });

    it("still looks for the read position when only hidden events are loaded", () => {
        const reaction = ev("$reaction", OTHER, 500);
        expect(plan({ shown: [], live: [reaction], marker: "$old" }).kind).toBe(
            "window",
        );
    });
});

describe("dividerRow", () => {
    const rows = [ev("$a", OTHER, 100), ev("$b", OTHER, 200)];

    it("is below the read message, and above the first unread one", () => {
        expect(dividerRow(rows, "$a", null, false)).toBe(1);
        expect(dividerRow(rows, "$b", null, true)).toBe(1);
    });

    it("falls back to the time when the marked message is not loaded", () => {
        expect(dividerRow(rows, "$gone", 150, true)).toBe(1);
        expect(dividerRow(rows, "$gone", 50, true)).toBe(-1);
    });
});
