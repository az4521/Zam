import { describe, expect, it } from "vitest";
import {
    centredCrop,
    flipEdit,
    initialEdit,
    isIdentityEdit,
    moveCrop,
    outputSize,
    resizeCrop,
    rotateEdit,
    turnedSize,
    type CropHandle,
    type CropRect,
    type ImageEdit,
} from "./imageEdit";

// Model of the picture: a grid of ids, rotated clockwise and then mirrored
// exactly as the edit describes. Crops are applied to this grid, so the tests
// check what the user sees, not only the arithmetic.
type Grid = number[][];

function sourceGrid(w: number, h: number): Grid {
    const g: Grid = [];
    for (let y = 0; y < h; y++) {
        const row: number[] = [];
        for (let x = 0; x < w; x++) row.push(y * w + x);
        g.push(row);
    }
    return g;
}

function rotCw(g: Grid): Grid {
    const rows = g.length;
    const cols = g[0].length;
    const out: Grid = [];
    for (let i = 0; i < cols; i++) {
        const row: number[] = [];
        for (let j = 0; j < rows; j++) row.push(g[rows - 1 - j][i]);
        out.push(row);
    }
    return out;
}

function mirror(g: Grid): Grid {
    return g.map((row) => [...row].reverse());
}

function visible(src: Grid, e: ImageEdit): Grid {
    let g = src;
    for (let i = 0; i < e.turns; i++) g = rotCw(g);
    return e.flip ? mirror(g) : g;
}

function cropGrid(g: Grid, c: CropRect): number[] {
    const rows = g.length;
    const cols = g[0].length;
    const x0 = Math.round(c.x * cols);
    const x1 = Math.round((c.x + c.width) * cols);
    const y0 = Math.round(c.y * rows);
    const y1 = Math.round((c.y + c.height) * rows);
    const out: number[] = [];
    for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) out.push(g[y][x]);
    }
    return out;
}

const W = 6;
const H = 4;
const src = sourceGrid(W, H);

// A crop on pixel boundaries of the 6x4 source for every turn state.
const crop: CropRect = { x: 1 / 6, y: 1 / 4, width: 3 / 6, height: 2 / 4 };
const base: ImageEdit = { turns: 0, flip: false, crop };

function withState(turns: 0 | 1 | 2 | 3, flip: boolean): ImageEdit {
    return { turns, flip, crop };
}

describe("initialEdit and isIdentityEdit", () => {
    it("starts as the identity", () => {
        expect(isIdentityEdit(initialEdit())).toBe(true);
    });

    it("tolerates float error in the full crop", () => {
        const e: ImageEdit = {
            turns: 0,
            flip: false,
            crop: { x: 1e-9, y: 0, width: 1 - 1e-9, height: 1 },
        };
        expect(isIdentityEdit(e)).toBe(true);
    });

    it("is not the identity when turned, flipped or cropped", () => {
        expect(isIdentityEdit({ ...initialEdit(), turns: 1 })).toBe(false);
        expect(isIdentityEdit({ ...initialEdit(), flip: true })).toBe(false);
        expect(
            isIdentityEdit({
                ...initialEdit(),
                crop: { x: 0, y: 0, width: 0.5, height: 1 },
            }),
        ).toBe(false);
    });
});

describe("turnedSize", () => {
    it("swaps the sides on odd turns", () => {
        expect(turnedSize(4, 3, 0)).toEqual({ width: 4, height: 3 });
        expect(turnedSize(4, 3, 1)).toEqual({ width: 3, height: 4 });
        expect(turnedSize(4, 3, 2)).toEqual({ width: 4, height: 3 });
        expect(turnedSize(4, 3, 3)).toEqual({ width: 3, height: 4 });
    });
});

describe("rotateEdit", () => {
    it("four clockwise rotations return to the start", () => {
        let e = base;
        for (let i = 0; i < 4; i++) e = rotateEdit(e, true);
        expect(e.turns).toBe(0);
        expect(e.flip).toBe(false);
        expect(e.crop.x).toBeCloseTo(crop.x, 9);
        expect(e.crop.y).toBeCloseTo(crop.y, 9);
        expect(e.crop.width).toBeCloseTo(crop.width, 9);
        expect(e.crop.height).toBeCloseTo(crop.height, 9);
    });

    it("four counter-clockwise rotations return to the start", () => {
        let e = base;
        for (let i = 0; i < 4; i++) e = rotateEdit(e, false);
        expect(e.turns).toBe(0);
        expect(e.crop.x).toBeCloseTo(crop.x, 9);
        expect(e.crop.y).toBeCloseTo(crop.y, 9);
    });

    it("clockwise then counter-clockwise is the identity, flipped or not", () => {
        for (const flip of [false, true]) {
            const start = { ...base, flip };
            const back = rotateEdit(rotateEdit(start, true), false);
            expect(back.turns).toBe(start.turns);
            expect(back.flip).toBe(flip);
            expect(back.crop.x).toBeCloseTo(start.crop.x, 9);
            expect(back.crop.y).toBeCloseTo(start.crop.y, 9);
        }
    });

    it("matches the visible picture after a clockwise turn", () => {
        const e = base;
        const r = rotateEdit(e, true);
        expect(visible(src, r)).toEqual(rotCw(visible(src, e)));
        expect(cropGrid(visible(src, r), r.crop)).toEqual(
            cropGrid(rotCw(visible(src, e)), {
                x: 1 - (crop.y + crop.height),
                y: crop.x,
                width: crop.height,
                height: crop.width,
            }),
        );
    });

    it("keeps the crop on the same pixels while turning, unflipped and flipped", () => {
        const turns: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
        for (const t of turns) {
            for (const flip of [false, true]) {
                for (const clockwise of [true, false]) {
                    const e = withState(t, flip);
                    const before = cropGrid(visible(src, e), e.crop);
                    const r = rotateEdit(e, clockwise);
                    const after = cropGrid(visible(src, r), r.crop);
                    // The visible picture rotated the same way, cropped, must match.
                    const turned = clockwise
                        ? rotCw(visible(src, e))
                        : rotCw(rotCw(rotCw(visible(src, e))));
                    const cropped = cropGrid(
                        turned,
                        clockwise
                            ? {
                                  x: 1 - (e.crop.y + e.crop.height),
                                  y: e.crop.x,
                                  width: e.crop.height,
                                  height: e.crop.width,
                              }
                            : {
                                  x: e.crop.y,
                                  y: 1 - (e.crop.x + e.crop.width),
                                  width: e.crop.height,
                                  height: e.crop.width,
                              },
                    );
                    expect(after).toEqual(cropped);
                    expect(after.length).toBe(before.length);
                }
            }
        }
    });

    it("rotating while flipped turns the other way in the stored turns", () => {
        const flipped = { turns: 0 as const, flip: true, crop: { ...crop } };
        expect(rotateEdit(flipped, true).turns).toBe(3);
        expect(rotateEdit(flipped, false).turns).toBe(1);
        const plain = { turns: 0 as const, flip: false, crop: { ...crop } };
        expect(rotateEdit(plain, true).turns).toBe(1);
        expect(rotateEdit(plain, false).turns).toBe(3);
    });
});

describe("flipEdit", () => {
    it("flipping twice is the identity", () => {
        const e = base;
        const f = flipEdit(flipEdit(e));
        expect(f.turns).toBe(e.turns);
        expect(f.flip).toBe(e.flip);
        expect(f.crop.x).toBeCloseTo(e.crop.x, 9);
        expect(f.crop.y).toBeCloseTo(e.crop.y, 9);
        expect(f.crop.width).toBeCloseTo(e.crop.width, 9);
        expect(f.crop.height).toBeCloseTo(e.crop.height, 9);
    });

    it("mirrors the visible picture and the crop together", () => {
        for (const t of [0, 1, 2, 3] as const) {
            for (const flip of [false, true]) {
                const e = withState(t, flip);
                const f = flipEdit(e);
                expect(visible(src, f)).toEqual(mirror(visible(src, e)));
                // The crop of the mirrored picture covers the mirror of the old crop.
                const mirroredCrop = cropGrid(mirror(visible(src, e)), {
                    x: 1 - (e.crop.x + e.crop.width),
                    y: e.crop.y,
                    width: e.crop.width,
                    height: e.crop.height,
                });
                expect(cropGrid(visible(src, f), f.crop)).toEqual(mirroredCrop);
            }
        }
    });
});

describe("moveCrop", () => {
    it("moves inside the picture", () => {
        const c = moveCrop(
            { x: 0.2, y: 0.2, width: 0.3, height: 0.3 },
            0.1,
            0.1,
        );
        expect(c.x).toBeCloseTo(0.3);
        expect(c.y).toBeCloseTo(0.3);
        expect(c.width).toBe(0.3);
    });

    it("clamps at every border and keeps the size", () => {
        const start: CropRect = { x: 0.2, y: 0.2, width: 0.3, height: 0.4 };
        const left = moveCrop(start, -5, 0);
        expect(left.x).toBe(0);
        const right = moveCrop(start, 5, 0);
        expect(right.x).toBeCloseTo(0.7);
        const top = moveCrop(start, 0, -5);
        expect(top.y).toBe(0);
        const bottom = moveCrop(start, 0, 5);
        expect(bottom.y).toBeCloseTo(0.6);
        expect(bottom.height).toBe(0.4);
    });
});

describe("centredCrop", () => {
    it("returns the full picture for a free aspect", () => {
        expect(centredCrop(400, 300, null)).toEqual({
            x: 0,
            y: 0,
            width: 1,
            height: 1,
        });
    });

    it("centres the largest 1:1 square in a wide picture", () => {
        const c = centredCrop(400, 300, 1);
        expect(c.height).toBe(1);
        expect(c.width).toBeCloseTo(300 / 400);
        expect(c.x).toBeCloseTo((1 - 0.75) / 2);
        expect(c.y).toBe(0);
        expect(c.width * 400).toBeCloseTo(c.height * 300);
    });

    it("centres the largest 1:1 square in a tall picture", () => {
        const c = centredCrop(300, 400, 1);
        expect(c.width).toBe(1);
        expect(c.height).toBeCloseTo(0.75);
        expect(c.y).toBeCloseTo(0.125);
    });

    it("keeps the pixel aspect for 16:9 in a square picture", () => {
        const c = centredCrop(500, 500, 16 / 9);
        expect(c.width).toBe(1);
        expect((c.width * 500) / (c.height * 500)).toBeCloseTo(16 / 9, 9);
        expect(c.y).toBeCloseTo((1 - c.height) / 2);
    });
});

describe("resizeCrop", () => {
    const img = { width: 800, height: 600 };
    const start: CropRect = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };
    const handles: CropHandle[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
    const pixelAspect = (c: CropRect, dims = img) =>
        (c.width * dims.width) / (c.height * dims.height);

    function inside(c: CropRect) {
        const eps = 1e-9;
        expect(c.x).toBeGreaterThanOrEqual(-eps);
        expect(c.y).toBeGreaterThanOrEqual(-eps);
        expect(c.x + c.width).toBeLessThanOrEqual(1 + eps);
        expect(c.y + c.height).toBeLessThanOrEqual(1 + eps);
        expect(c.width).toBeGreaterThanOrEqual(0);
        expect(c.height).toBeGreaterThanOrEqual(0);
    }

    it("free corner moves only its two edges", () => {
        const c = resizeCrop(start, "se", 0.1, 0.05, {
            aspect: null,
            ...img,
            minPx: 10,
        });
        expect(c.x).toBeCloseTo(0.25);
        expect(c.y).toBeCloseTo(0.25);
        expect(c.width).toBeCloseTo(0.6);
        expect(c.height).toBeCloseTo(0.55);
    });

    it("free north-west corner anchors the south-east corner", () => {
        const c = resizeCrop(start, "nw", -0.1, -0.05, {
            aspect: null,
            ...img,
            minPx: 10,
        });
        expect(c.x + c.width).toBeCloseTo(0.75);
        expect(c.y + c.height).toBeCloseTo(0.75);
        expect(c.width).toBeCloseTo(0.6);
        expect(c.height).toBeCloseTo(0.55);
    });

    it("free edge changes only one axis", () => {
        const c = resizeCrop(start, "e", 0.1, 0.3, {
            aspect: null,
            ...img,
            minPx: 10,
        });
        expect(c.y).toBe(0.25);
        expect(c.height).toBe(0.5);
        expect(c.width).toBeCloseTo(0.6);
    });

    it("free edge cannot run past the picture", () => {
        const c = resizeCrop(start, "e", 5, 0, {
            aspect: null,
            ...img,
            minPx: 10,
        });
        expect(c.x + c.width).toBe(1);
        const w = resizeCrop(start, "w", -5, 0, {
            aspect: null,
            ...img,
            minPx: 10,
        });
        expect(w.x).toBe(0);
    });

    it("free edge never inverts past the minimum size", () => {
        const c = resizeCrop(start, "w", 1, 0, {
            aspect: null,
            ...img,
            minPx: 100,
        });
        expect(c.width).toBeCloseTo(100 / 800);
        expect(c.x + c.width).toBeCloseTo(0.75);
        const n = resizeCrop(start, "n", 0, 1, {
            aspect: null,
            ...img,
            minPx: 100,
        });
        expect(n.height).toBeCloseTo(100 / 600);
        expect(n.y + n.height).toBeCloseTo(0.75);
    });

    it("min size is capped by a tiny picture", () => {
        const tiny = { width: 20, height: 10 };
        const c = resizeCrop(
            { x: 0, y: 0, width: 1, height: 1 },
            "se",
            -1,
            -1,
            { aspect: null, ...tiny, minPx: 500 },
        );
        inside(c);
        // A 500 px minimum cannot exceed a 20 px wide picture: the crop is
        // capped by the picture, so it spans its full width from the anchor.
        expect(c.width).toBeCloseTo(1);
    });

    it("with a 4:3 aspect every corner keeps the pixel aspect", () => {
        for (const h of ["nw", "ne", "sw", "se"] as CropHandle[]) {
            for (const [dx, dy] of [
                [0.1, 0.02],
                [-0.2, 0.15],
                [0.03, -0.3],
                [-0.4, -0.4],
            ]) {
                const c = resizeCrop(start, h, dx, dy, {
                    aspect: 4 / 3,
                    ...img,
                    minPx: 8,
                });
                expect(pixelAspect(c)).toBeCloseTo(4 / 3, 6);
                inside(c);
            }
        }
    });

    it("with an aspect every edge keeps the pixel aspect, growing symmetrically", () => {
        const c = resizeCrop(start, "e", 0.15, 0, {
            aspect: 1,
            ...img,
            minPx: 8,
        });
        expect(pixelAspect(c)).toBeCloseTo(1, 6);
        // Vertical centre stays put.
        expect(c.y + c.height / 2).toBeCloseTo(0.5);
        inside(c);
        const n = resizeCrop(start, "n", 0, -0.2, {
            aspect: 1,
            ...img,
            minPx: 8,
        });
        expect(pixelAspect(n)).toBeCloseTo(1, 6);
        expect(n.x + n.width / 2).toBeCloseTo(0.5);
        inside(n);
    });

    it("aspect is kept when pushed into the borders for every handle", () => {
        for (const h of handles) {
            for (const big of [-3, -1, 1, 3]) {
                const c = resizeCrop(start, h, big, big * 0.7, {
                    aspect: 16 / 9,
                    ...img,
                    minPx: 4,
                });
                inside(c);
                expect(Math.abs(pixelAspect(c) - 16 / 9)).toBeLessThan(1e-6);
            }
        }
    });

    it("corners clamp to the picture while keeping the aspect", () => {
        const c = resizeCrop(start, "se", 10, 10, {
            aspect: 1,
            ...img,
            minPx: 8,
        });
        expect(c.x + c.width).toBeLessThanOrEqual(1 + 1e-9);
        expect(c.y + c.height).toBeLessThanOrEqual(1 + 1e-9);
        expect(pixelAspect(c)).toBeCloseTo(1, 6);
        // Anchored at the top-left, the square reaches the bottom edge.
        expect(c.y + c.height).toBeCloseTo(1);
    });

    it("never grows past the picture on an edge with a fixed aspect", () => {
        const c = resizeCrop(start, "n", 0, -10, {
            aspect: 2,
            ...img,
            minPx: 8,
        });
        inside(c);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(pixelAspect(c)).toBeCloseTo(2, 6);
    });

    it("enforces a minimum with an aspect and stays inside tiny images", () => {
        const tiny = { width: 6, height: 4 };
        const c = resizeCrop(
            { x: 0.2, y: 0.2, width: 0.6, height: 0.6 },
            "nw",
            0.5,
            0.5,
            { aspect: 1, ...tiny, minPx: 50 },
        );
        inside(c);
        expect(pixelAspect(c, tiny)).toBeCloseTo(1, 6);
    });
});

describe("outputSize", () => {
    it("is the crop size in source pixels when unconstrained", () => {
        const e = {
            turns: 0 as const,
            flip: false,
            crop: { x: 0, y: 0, width: 0.5, height: 0.25 },
        };
        expect(outputSize(800, 400, e)).toEqual({ width: 400, height: 100 });
    });

    it("uses the turned size on odd turns", () => {
        const e = {
            turns: 1 as const,
            flip: false,
            crop: { x: 0, y: 0, width: 1, height: 0.5 },
        };
        // Turned picture is 400x800, crop is 400x400.
        expect(outputSize(800, 400, e)).toEqual({ width: 400, height: 400 });
    });

    it("never returns less than one pixel", () => {
        const e = {
            turns: 0 as const,
            flip: false,
            crop: { x: 0, y: 0, width: 0.0001, height: 0.0001 },
        };
        expect(outputSize(100, 100, e)).toEqual({ width: 1, height: 1 });
    });

    it("shrinks to the longest side and never grows", () => {
        const e = initialEdit();
        expect(outputSize(4000, 2000, e, 1000)).toEqual({
            width: 1000,
            height: 500,
        });
        expect(outputSize(400, 200, e, 1000)).toEqual({
            width: 400,
            height: 200,
        });
    });

    it("shrinks to the pixel budget", () => {
        const e = initialEdit();
        const out = outputSize(4000, 4000, e, undefined, 1_000_000);
        expect(out.width * out.height).toBeLessThanOrEqual(1_000_000);
        expect(out.width).toBe(out.height);
        expect(out.width).toBe(1000);
    });

    it("applies both limits, keeping the stricter", () => {
        const e = initialEdit();
        const out = outputSize(3000, 1000, e, 2000, 1_000_000);
        expect(out.width * out.height).toBeLessThanOrEqual(1_000_000);
        expect(out.width).toBeLessThanOrEqual(2000);
    });
});
