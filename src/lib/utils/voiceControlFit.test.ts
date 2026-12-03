import { describe, it, expect } from "vitest";
import { fitControlRow, type ControlFitItem } from "./voiceControlFit";

const BUTTON = 32;
const COMPACT = 28;
const GAP = 4;

// Same shape as the voice panel: mic, deafen, camera, screen share,
// soundboard, then the pinned hang-up on the right.
const PANEL_ITEMS: ControlFitItem[] = [
    { id: "mic", width: BUTTON, compactWidth: COMPACT, pinned: true },
    { id: "deafen", width: BUTTON, compactWidth: COMPACT, pinned: true },
    { id: "camera", width: BUTTON, compactWidth: COMPACT },
    { id: "screenShare", width: BUTTON, compactWidth: COMPACT },
    { id: "soundboard", width: BUTTON, compactWidth: COMPACT },
    { id: "hangup", width: BUTTON, compactWidth: COMPACT, pinned: true },
];
const PANEL_PRIORITY = [
    "hangup",
    "mic",
    "deafen",
    "camera",
    "screenShare",
    "soundboard",
];

function fitPanel(containerWidth: number) {
    return fitControlRow({
        containerWidth,
        gap: GAP,
        moreWidth: BUTTON,
        moreCompactWidth: COMPACT,
        items: PANEL_ITEMS,
        priority: PANEL_PRIORITY,
    });
}

describe("fitControlRow", () => {
    it("keeps every control and adds no More button when all fit", () => {
        // 6 * 32 + 5 * 4 = 212
        const r = fitPanel(400);
        expect(r.visible).toEqual([
            "mic",
            "deafen",
            "camera",
            "screenShare",
            "soundboard",
            "hangup",
        ]);
        expect(r.overflow).toEqual([]);
        expect(r.compact).toBe(false);
    });

    it("moves the lowest-priority controls to overflow, keeping display order", () => {
        // avail for controls = 150 - 32 (More) - 4 = 114: hang-up, mic and
        // deafen take 104, camera (36 more) does not fit.
        const r = fitPanel(150);
        expect(r.visible).toEqual(["mic", "deafen", "hangup"]);
        expect(r.overflow).toEqual(["camera", "screenShare", "soundboard"]);
        expect(r.compact).toBe(false);
    });

    it("keeps higher-priority controls before lower ones at a middle width", () => {
        const r = fitPanel(180);
        expect(r.visible).toEqual(["mic", "deafen", "camera", "hangup"]);
        expect(r.overflow).toEqual(["screenShare", "soundboard"]);
    });

    it("never moves pinned controls into overflow, even when nothing else fits", () => {
        const r = fitPanel(50);
        expect(r.visible).toEqual(
            expect.arrayContaining(["mic", "deafen", "hangup"]),
        );
        expect(r.overflow).toEqual(["camera", "screenShare", "soundboard"]);
        expect(r.compact).toBe(true);
    });

    it("shrinks padding before it resorts to overflow for pinned controls", () => {
        // Normal padding: hang-up + mic + deafen + More = 140 > 130.
        // Compact: 3 * 28 + 2 * 4 + 28 + 4 = 124 <= 130.
        const r = fitPanel(130);
        expect(r.compact).toBe(true);
        expect(r.visible).toEqual(["mic", "deafen", "hangup"]);
        expect(r.overflow).toEqual(["camera", "screenShare", "soundboard"]);
    });

    it("only shrinks padding when the pinned controls need it", () => {
        // Normal padding still fits hang-up, mic, deafen and More (140 <= 156),
        // so compact padding is not used even though it would fit camera too.
        const r = fitPanel(156);
        expect(r.compact).toBe(false);
        expect(r.visible).toEqual(["mic", "deafen", "hangup"]);
    });

    it("ranks ids missing from the priority list after the listed ones", () => {
        const r = fitControlRow({
            containerWidth: 25,
            gap: 2,
            moreWidth: 10,
            items: [
                { id: "a", width: 10 },
                { id: "b", width: 10 },
                { id: "c", width: 10 },
            ],
            priority: ["c"],
        });
        expect(r.visible).toEqual(["c"]);
        expect(r.overflow).toEqual(["a", "b"]);
    });

    it("does not let a lower-priority control jump a higher one that does not fit", () => {
        const r = fitControlRow({
            containerWidth: 60,
            gap: 0,
            moreWidth: 10,
            items: [
                { id: "big", width: 100 },
                { id: "small", width: 10 },
            ],
            priority: ["big", "small"],
        });
        expect(r.visible).toEqual([]);
        expect(r.overflow).toEqual(["big", "small"]);
    });

    it("moves everything unpinned to overflow in a zero-width row", () => {
        const r = fitPanel(0);
        expect(r.visible).toEqual(["mic", "deafen", "hangup"]);
        expect(r.overflow).toHaveLength(3);
    });
});
