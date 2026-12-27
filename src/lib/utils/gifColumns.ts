/**
 * Column placement for the GIF picker that stays put between renders.
 *
 * `distributeColumns` (utils/masonry) recomputes every tile's column from the
 * whole list. Trimming the oldest page, or removing a favourite, shifts every
 * later tile into another column, and Svelte then destroys and recreates each
 * moved <img>/<video>: the tile blanks and reloads. Here a tile that is already
 * placed keeps its column for as long as the column count holds; only tiles
 * new to the list are placed, into the currently shortest column.
 */
import type { Placed } from "$lib/utils/masonry";

export interface ColumnMemory {
    /** Column count the remembered placements were made for. */
    cols: number;
    /** Column of each key placed on the last call. */
    columnOf: Map<string, number>;
}

export function createColumnMemory(): ColumnMemory {
    return { cols: 0, columnOf: new Map() };
}

/**
 * Split `items` into `cols` columns in list order, reusing `memory` for the
 * columns of keys it has already placed. Keys not in the list any more are
 * forgotten. A change of column count starts the placement afresh.
 */
export function placeStably<T>(
    items: readonly T[],
    cols: number,
    keyOf: (item: T) => string,
    heightOf: (item: T) => number,
    memory: ColumnMemory,
): Placed<T>[][] {
    const n = Math.max(1, Math.floor(cols));
    if (memory.cols !== n) {
        memory.cols = n;
        memory.columnOf = new Map();
    }
    const heights = new Array<number>(n).fill(0);
    const column = new Array<number>(items.length).fill(-1);
    const kept = new Map<string, number>();

    // Tiles already placed keep their column.
    items.forEach((item, idx) => {
        const key = keyOf(item);
        const known = memory.columnOf.get(key);
        if (known === undefined) return;
        column[idx] = known;
        kept.set(key, known);
        heights[known] += heightOf(item);
    });
    // New tiles go to the shortest column, ties to the leftmost.
    items.forEach((item, idx) => {
        if (column[idx] !== -1) return;
        let c = 0;
        for (let i = 1; i < n; i++) if (heights[i] < heights[c]) c = i;
        heights[c] += heightOf(item);
        column[idx] = c;
        kept.set(keyOf(item), c);
    });

    memory.columnOf = kept;
    const out: Placed<T>[][] = Array.from({ length: n }, () => []);
    items.forEach((item, idx) => out[column[idx]].push({ item, idx }));
    return out;
}
