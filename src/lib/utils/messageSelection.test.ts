import { describe, expect, it } from "vitest";
import {
    canSelectMessage,
    formatSelectedMessages,
    formatSelectionLine,
    formatSelectionTime,
    splitDeletable,
} from "./messageSelection";

// Local-time constructor so the HH:MM expectations hold in any timezone.
function at(h: number, m: number, s = 0): number {
    return new Date(2026, 0, 15, h, m, s).getTime();
}

describe("formatSelectionTime", () => {
    it("zero-pads hours and minutes", () => {
        expect(formatSelectionTime(at(9, 5))).toBe("09:05");
        expect(formatSelectionTime(at(23, 59))).toBe("23:59");
    });
});

describe("formatSelectionLine", () => {
    it("formats as [HH:MM] Sender: body", () => {
        expect(
            formatSelectionLine({
                ts: at(14, 7),
                sender: "Ada",
                body: "hello",
            }),
        ).toBe("[14:07] Ada: hello");
    });
});

describe("formatSelectedMessages", () => {
    it("orders oldest first without mutating the input", () => {
        const input = [
            { ts: at(12, 0), sender: "B", body: "second" },
            { ts: at(9, 30), sender: "A", body: "first" },
            { ts: at(18, 45), sender: "C", body: "third" },
        ];
        const copy = [...input];
        expect(formatSelectedMessages(input)).toBe(
            "[09:30] A: first\n[12:00] B: second\n[18:45] C: third",
        );
        expect(input).toEqual(copy);
    });

    it("keeps one line per message even when a body is empty", () => {
        expect(
            formatSelectedMessages([{ ts: at(8, 0), sender: "A", body: "" }]),
        ).toBe("[08:00] A: ");
    });

    it("returns an empty string for an empty selection", () => {
        expect(formatSelectedMessages([])).toBe("");
    });
});

describe("splitDeletable", () => {
    const candidates = [
        { eventId: "$own", isOwn: true },
        { eventId: "$theirs", isOwn: false },
        { eventId: "$own2", isOwn: true },
    ];

    it("keeps own events and drops others without redact power", () => {
        expect(splitDeletable(candidates, 0, 50)).toEqual({
            deletable: ["$own", "$own2"],
            skipped: 1,
        });
    });

    it("allows others' events once the user meets the redact level", () => {
        expect(splitDeletable(candidates, 50, 50)).toEqual({
            deletable: ["$own", "$theirs", "$own2"],
            skipped: 0,
        });
    });

    it("handles an empty selection", () => {
        expect(splitDeletable([], 100, 50)).toEqual({
            deletable: [],
            skipped: 0,
        });
    });
});

describe("canSelectMessage", () => {
    it("allows sent events with a $ id", () => {
        expect(canSelectMessage("$abc", false)).toBe(true);
    });

    it("refuses failed sends and local echoes", () => {
        expect(canSelectMessage("$abc", true)).toBe(false);
        expect(canSelectMessage("~local-1", false)).toBe(false);
    });
});
