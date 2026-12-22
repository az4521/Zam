import { describe, expect, it } from "vitest";
import { belowAnchorPosition } from "./placeBelow";

const viewport = { width: 1000, height: 600 };

describe("belowAnchorPosition", () => {
    it("lines the menu's end edge up with the anchor's", () => {
        expect(
            belowAnchorPosition(
                { left: 476, right: 500, bottom: 40 },
                200,
                viewport,
                false,
            ),
        ).toEqual({ left: 300, top: 44, maxHeight: 552 });
    });

    it("keeps a menu wider than the space before the anchor on screen", () => {
        const pos = belowAnchorPosition(
            { left: 220, right: 244, bottom: 40 },
            260,
            viewport,
            false,
        );
        expect(pos.left).toBe(4);
    });

    it("mirrors in RTL and clamps at the right edge", () => {
        const at = (left: number) =>
            belowAnchorPosition(
                { left, right: left + 24, bottom: 40 },
                200,
                viewport,
                true,
            ).left;
        expect(at(300)).toBe(300);
        expect(at(950)).toBe(796);
    });
});
