import { describe, expect, it } from "vitest";
import { menuPlacement } from "./placeMenu";

const viewport = { width: 1000, height: 600 };

describe("menuPlacement", () => {
    it("opens at the point when the menu fits below it", () => {
        expect(
            menuPlacement(
                { x: 100, y: 50 },
                { width: 200, height: 300 },
                viewport,
            ),
        ).toEqual({ left: 100, top: 50, maxHeight: 592, above: false });
    });

    it("opens upwards near the bottom edge", () => {
        const pos = menuPlacement(
            { x: 100, y: 500, aboveY: 480 },
            { width: 200, height: 300 },
            viewport,
        );
        expect(pos.top).toBe(180);
        expect(pos.above).toBe(true);
    });

    it("moves up when the menu fits on neither side of the point", () => {
        const pos = menuPlacement(
            { x: 100, y: 350 },
            { width: 200, height: 450 },
            viewport,
        );
        expect(pos.top).toBe(146);
        expect(pos.above).toBe(false);
    });

    it("limits a menu taller than the viewport", () => {
        const pos = menuPlacement(
            { x: 100, y: 350 },
            { width: 200, height: 900 },
            viewport,
        );
        expect(pos.top).toBe(4);
        expect(pos.maxHeight).toBe(592);
    });

    it("keeps its direction when the content grows", () => {
        const size = { width: 200, height: 300 };
        expect(
            menuPlacement({ x: 0, y: 400 }, size, viewport, "below").top,
        ).toBe(296);
        expect(
            menuPlacement({ x: 0, y: 400 }, size, viewport, "above").top,
        ).toBe(100);
    });

    it("stays inside the side edges", () => {
        const size = { width: 200, height: 100 };
        expect(menuPlacement({ x: 950, y: 0 }, size, viewport).left).toBe(796);
        expect(
            menuPlacement({ x: 50, y: 0, endAtX: true }, size, viewport).left,
        ).toBe(4);
    });
});
