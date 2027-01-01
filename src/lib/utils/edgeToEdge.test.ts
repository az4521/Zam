import { describe, expect, it } from "vitest";
import {
    barOffsets,
    blocksFrom,
    floatShift,
    revealScroll,
    sideOffsets,
} from "./edgeToEdge";

const none = { top: 0, right: 0, bottom: 34, left: 0 };

describe("edgeToEdge", () => {
    it("iPhone Duo closed sideways: the composer's buttons move in from the camera", () => {
        const b = blocksFrom([[612, 412, 37, 37]], none, 678);
        const composer = { left: 0, top: 380, right: 678, bottom: 466 };
        expect(sideOffsets(composer, b)).toEqual({ left: 0, right: 66 });
        expect(sideOffsets({ ...composer, right: 600 }, b)).toEqual({
            left: 0,
            right: 0,
        });
        const mirrored = blocksFrom([[29, 412, 37, 37]], none, 678);
        expect(sideOffsets(composer, mirrored)).toEqual({ left: 66, right: 0 });
    });
    it("iPhone Duo closed: header buttons clear the column, full width kept", () => {
        const b = blocksFrom(
            [
                [399, 29, 37, 37],
                [382, 0, 84, 174],
            ],
            { ...none, right: 84 },
            466,
        );
        expect(
            barOffsets({ left: 0, top: 0, right: 466, bottom: 48 }, b),
        ).toEqual({ left: 0, right: 84, down: 0 });
        expect(
            barOffsets({ left: 0, top: 200, right: 466, bottom: 248 }, b),
        ).toEqual({ left: 0, right: 0, down: 0 });
    });
    it("falls back to the safe area when iOS reports only the camera", () => {
        const side = blocksFrom(
            [[399, 29, 37, 37]],
            { ...none, right: 84 },
            466,
        );
        expect(
            barOffsets({ left: 0, top: 0, right: 466, bottom: 48 }, side).right,
        ).toBe(84);
        const top = blocksFrom([[300, 20, 37, 37]], { ...none, top: 82 }, 669);
        expect(
            barOffsets({ left: 0, top: 0, right: 669, bottom: 48 }, top),
        ).toEqual({ left: 0, right: 0, down: 82 });
    });
    it("uses the space beside a status pill across the top", () => {
        const b = blocksFrom([[469, 0, 200, 82]], { ...none, top: 82 }, 669);
        expect(
            barOffsets({ left: 0, top: 0, right: 669, bottom: 48 }, b),
        ).toEqual({ left: 0, right: 200, down: 0 });
    });
    it("iPhone Duo open: a narrow clock pill only moves the buttons in", () => {
        const b = blocksFrom([[540, 0, 110, 72]], { ...none, top: 72 }, 669);
        expect(
            barOffsets({ left: 0, top: 0, right: 669, bottom: 48 }, b),
        ).toEqual({ left: 0, right: 129, down: 0 });
    });
    it("moves the narrow rail down when the column is on its side", () => {
        const b = blocksFrom([[0, 0, 84, 174]], { ...none, left: 84 }, 951);
        expect(
            barOffsets({ left: 0, top: 0, right: 72, bottom: 60 }, b).down,
        ).toBe(174);
        expect(
            barOffsets({ left: 72, top: 0, right: 312, bottom: 48 }, b),
        ).toEqual({ left: 12, right: 0, down: 0 });
    });
    it("other iPhones: the bar goes below the status bar", () => {
        const b = blocksFrom([[134, 14, 126, 37]], { ...none, top: 62 }, 402);
        expect(
            barOffsets({ left: 0, top: 0, right: 402, bottom: 48 }, b),
        ).toEqual({ left: 0, right: 0, down: 62 });
    });
    it("moves menus beside the block, or below it", () => {
        const b = blocksFrom([[382, 0, 84, 174]], { ...none, right: 84 }, 466);
        expect(
            floatShift({ left: 230, top: 48, right: 458, bottom: 300 }, b, 466),
        ).toEqual({ x: -84, y: 0 });
        expect(
            floatShift({ left: 20, top: 16, right: 450, bottom: 90 }, b, 466),
        ).toEqual({ x: 0, y: 166 });
    });

    it("a field under the keyboard scrolls up just above it", () => {
        const view = { top: 0, bottom: 400 };
        expect(revealScroll({ top: 420, bottom: 460 }, view)).toBe(72);
        expect(revealScroll({ top: 100, bottom: 140 }, view)).toBe(0);
        expect(revealScroll({ top: -30, bottom: 10 }, view)).toBe(-42);
    });

    it("a field taller than what is left keeps its top in sight", () => {
        expect(
            revealScroll({ top: 300, bottom: 900 }, { top: 50, bottom: 400 }),
        ).toBe(238);
    });

    it("iPhone Duo closed sideways, camera low on the right: only lines beside it move", () => {
        // 678 x 461, the camera column in the bottom-right corner.
        const b = blocksFrom(
            [[594, 287, 84, 174]],
            { ...none, right: 84 },
            678,
            461,
        );
        const header = { left: 0, top: 0, right: 678, bottom: 48 };
        expect(barOffsets(header, b)).toEqual({ left: 0, right: 0, down: 0 });
        const row = (top: number) => ({
            left: 0,
            top,
            right: 678,
            bottom: top + 44,
        });
        expect(b.some((x) => overlapsBox(row(100), x))).toBe(false);
        expect(b.some((x) => overlapsBox(row(300), x))).toBe(true);
        expect(sideOffsets(row(400), b)).toEqual({ left: 0, right: 84 });
    });

    it("a camera dot low on the right takes no strip from the top", () => {
        const b = blocksFrom(
            [[612, 412, 37, 37]],
            { ...none, right: 66 },
            678,
            461,
        );
        expect(
            barOffsets({ left: 0, top: 0, right: 678, bottom: 48 }, b),
        ).toEqual({ left: 0, right: 0, down: 0 });
    });
});

function overlapsBox(
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number },
): boolean {
    return (
        a.left < b.right &&
        a.right > b.left &&
        a.top < b.bottom &&
        a.bottom > b.top
    );
}
