// Pure planning for the pack sprite sheets (matrix/packSheets.ts): how a pack
// is split into sheets, how a sheet is identified, where one cell sits, which
// cached sheets to drop, and how a stored manifest is validated. Nothing here
// touches the DOM, Cache Storage or the network.
//
// A sheet is identified by the ordered mxc list it holds. mxc media never
// changes, so a sheet built once stays valid for as long as it is kept.

import { EMOJI_THUMB_SIZE } from "./pickerThumbCache";

/**
 * v2: each cell records the rect its image was drawn into (`rects`).
 * v3: emoji are fetched at EMOJI_THUMB_SIZE (128, scale); v2 sheets came from
 * 96px requests the server cropped square, so they are rebuilt.
 * v4: emoji cells grow from 96 to 128 px and cells are drawn with high
 * quality smoothing; v3 cells were aliased and too small for 36 px jumbo
 * emoji on 3x screens.
 */
export const SHEET_FORMAT_VERSION = 4;
/** Cells per row. Every sheet is this many columns wide. */
export const SHEET_COLS = 8;
/** Most cells in one sheet; a bigger pack is split into several sheets. */
export const SHEET_MAX_CELLS = 64;

/** Total bytes of stored sheets kept on the device. */
export const PACK_SHEET_CACHE_MAX_BYTES = 64 * 1024 * 1024;
export const PACK_SHEET_CACHE_MAX_ENTRIES = 400;

export type PackSheetKind = "emoji" | "sticker";

export interface PackSheetKindConfig {
    /** Edge of one square cell, in device pixels of the sheet. */
    cell: number;
    /** Thumbnail edge requested from the homeserver. */
    fetchSize: number;
}

export const PACK_SHEET_KINDS: Record<PackSheetKind, PackSheetKindConfig> = {
    emoji: { cell: 128, fetchSize: EMOJI_THUMB_SIZE },
    sticker: { cell: 128, fetchSize: 192 },
};

export function isPackSheetKind(value: unknown): value is PackSheetKind {
    return value === "emoji" || value === "sticker";
}

export interface SheetImage {
    mxc: string;
    mimetype?: string;
    /** Set when the pack says the image is animated, whatever the thumbnail
     *  shows (a server without animated thumbnails returns a still). */
    animatedHint?: boolean;
}

/** A pack split into sheet-sized chunks. Duplicate mxc URIs are dropped
 *  (first one wins), order is kept, and no chunk exceeds SHEET_MAX_CELLS. */
export function chunkPack(images: SheetImage[]): SheetImage[][] {
    const seen = new Set<string>();
    const unique: SheetImage[] = [];
    for (const img of images) {
        if (!img || typeof img.mxc !== "string" || img.mxc === "") continue;
        if (seen.has(img.mxc)) continue;
        seen.add(img.mxc);
        unique.push(img);
    }
    const chunks: SheetImage[][] = [];
    for (let i = 0; i < unique.length; i += SHEET_MAX_CELLS)
        chunks.push(unique.slice(i, i + SHEET_MAX_CELLS));
    return chunks;
}

/** cyrb53: a synchronous 53-bit string hash. `seed` selects an independent
 *  hash, so two seeds give 106 bits without BigInt (old WebViews). */
function cyrb53(text: string, seed: number): number {
    let h1 = 0xdeadbeef ^ seed;
    let h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < text.length; i++) {
        const ch = text.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** Stable identity of a sheet: format version, kind, cell size and the
 *  ordered mxc list. The same images in another order are another sheet
 *  (the cells sit in another place). */
export function sheetKey(kind: PackSheetKind, mxcs: string[]): string {
    const cell = PACK_SHEET_KINDS[kind].cell;
    const text = [SHEET_FORMAT_VERSION, kind, cell, ...mxcs].join("\n");
    const hi = cyrb53(text, 0).toString(16).padStart(14, "0");
    const lo = cyrb53(text, 1).toString(16).padStart(14, "0");
    return `${kind}-${hi}${lo}`;
}

/** Rows a sheet of `count` cells needs. */
export function sheetRows(count: number, cols = SHEET_COLS): number {
    return Math.ceil(count / cols);
}

/** Whether a cell should play as an animation. `sniffed` is the result of
 *  looking at the bytes; the pack hint and the mimetype also count. */
export function likelyAnimated(img: SheetImage, sniffed: boolean): boolean {
    return (
        sniffed ||
        img.animatedHint === true ||
        img.mimetype === "image/gif" ||
        img.mimetype === "image/apng"
    );
}

/** `[dx, dy, w, h]`: where an image was drawn, relative to its cell. */
export type CellRect = [number, number, number, number];

const isPosInt = (n: unknown): n is number =>
    typeof n === "number" && Number.isInteger(n) && n > 0;

/** Whether `rect` is a drawn rect that lies wholly inside a cell of `cell`
 *  px, leaving at least one clear pixel on the top and left. */
export function isCellRect(rect: unknown, cell: number): rect is CellRect {
    if (!Array.isArray(rect) || rect.length !== 4) return false;
    const [dx, dy, w, h] = rect;
    return (
        Number.isInteger(dx) &&
        Number.isInteger(dy) &&
        isPosInt(w) &&
        isPosInt(h) &&
        dx >= 1 &&
        dy >= 1 &&
        dx + w <= cell - 1 &&
        dy + h <= cell - 1
    );
}

/** Fit a `srcW` x `srcH` image into a `cell` px square, contain-style, keeping
 *  at least 1 px clear on every side, with integer pixels (w, h >= 1). Null
 *  for a source with no size. */
export function fitInCell(
    cell: number,
    srcW: number,
    srcH: number,
): CellRect | null {
    if (!isPosInt(cell) || cell < 3) return null;
    if (!(srcW > 0) || !(srcH > 0)) return null;
    if (!Number.isFinite(srcW) || !Number.isFinite(srcH)) return null;
    const inner = cell - 2;
    const scale = Math.min(inner / srcW, inner / srcH);
    const w = Math.min(inner, Math.max(1, Math.round(srcW * scale)));
    const h = Math.min(inner, Math.max(1, Math.round(srcH * scale)));
    return [Math.floor((cell - w) / 2), Math.floor((cell - h) / 2), w, h];
}

/** The blob URL is ours and safe to put inside url("..."). */
function isSafeBlobUrl(blobUrl: unknown): blobUrl is string {
    if (typeof blobUrl !== "string" || !blobUrl.startsWith("blob:"))
        return false;
    // The URL goes inside url("..."): refuse anything that could end the
    // string or the declaration. Real blob URLs contain none of these.
    return !/["'()\\;<>\s]/.test(blobUrl);
}

/** CSS that paints exactly the drawn rect of cell `index` stretched over the
 *  element box, so an element with `aspect-ratio: w / h` shows the image with
 *  no transparent margin. Sizes and offsets are percentages of the element:
 *  with sheet width W = cols*cell and drawn rect (x0, w), the background is
 *  W/w * 100% wide and the x offset is x0 / (W - w) * 100% (y likewise with
 *  rows*cell and h). "" for a bad blob URL, index or rect. */
export function tightStyle(
    blobUrl: string,
    index: number,
    layout: {
        cell: number;
        rows: number;
        rect: CellRect | null | undefined;
        cols?: number;
    },
): string {
    const cols = layout.cols ?? SHEET_COLS;
    const { cell, rows, rect } = layout;
    if (!isSafeBlobUrl(blobUrl)) return "";
    if (!isPosInt(cell) || !isPosInt(rows) || !isPosInt(cols)) return "";
    if (!isCellRect(rect, cell)) return "";
    if (!Number.isInteger(index) || index < 0 || index >= rows * cols)
        return "";
    const [dx, dy, w, h] = rect;
    const sheetW = cols * cell;
    const sheetH = rows * cell;
    const x0 = (index % cols) * cell + dx;
    const y0 = Math.floor(index / cols) * cell + dy;
    const sizeX = (sheetW / w) * 100;
    const sizeY = (sheetH / h) * 100;
    const posX = sheetW - w > 0 ? (x0 / (sheetW - w)) * 100 : 0;
    const posY = sheetH - h > 0 ? (y0 / (sheetH - h)) * 100 : 0;
    return (
        `background-image:url("${blobUrl}");` +
        `background-size:${sizeX}% ${sizeY}%;` +
        `background-position:${posX}% ${posY}%;` +
        `background-repeat:no-repeat`
    );
}

/** CSS that paints cell `index` of a sheet as a background, or "" when the
 *  blob URL is not one of ours or the index is outside the sheet. Every
 *  number is computed here, so the percent math matches emojiSprites.ts: 0%
 *  puts the first column/row at the start, 100% the last. */
export function cellStyle(
    blobUrl: string,
    index: number,
    rows: number,
    cols = SHEET_COLS,
): string {
    if (!isSafeBlobUrl(blobUrl)) return "";
    if (
        !Number.isInteger(index) ||
        index < 0 ||
        !Number.isInteger(rows) ||
        rows < 1 ||
        !Number.isInteger(cols) ||
        cols < 1 ||
        index >= rows * cols
    )
        return "";
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = cols > 1 ? (col / (cols - 1)) * 100 : 0;
    const y = rows > 1 ? (row / (rows - 1)) * 100 : 0;
    return (
        `background-image:url("${blobUrl}");` +
        `background-size:${cols * 100}% ${rows * 100}%;` +
        `background-position:${x}% ${y}%;` +
        `background-repeat:no-repeat`
    );
}

/** One stored sheet, as the cache index remembers it. */
export interface PackSheetEntry {
    key: string;
    /** Bytes of the stored image. */
    bytes: number;
    /** Epoch ms of the last read or write. */
    lastUsed: number;
}

export type PackSheetIndex = PackSheetEntry[];

/** An index from whatever was stored: bad entries are dropped, never thrown. */
export function parsePackSheetIndex(json: unknown): PackSheetIndex {
    if (!Array.isArray(json)) return [];
    const seen = new Set<string>();
    const out: PackSheetIndex = [];
    for (const raw of json) {
        if (!raw || typeof raw !== "object") continue;
        const { key, bytes, lastUsed } = raw as Record<string, unknown>;
        if (typeof key !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(key))
            continue;
        if (seen.has(key)) continue;
        if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0)
            continue;
        if (typeof lastUsed !== "number" || !Number.isFinite(lastUsed))
            continue;
        seen.add(key);
        out.push({ key, bytes, lastUsed });
    }
    return out;
}

/** Keys to remove, least recently used first, so what is left fits the byte
 *  and entry caps. A `lastUsed` in the future (clock moved back) counts as
 *  `now`, so such an entry cannot stay forever. */
export function planPackSheetEviction(
    index: PackSheetIndex,
    now: number,
): string[] {
    let bytes = 0;
    for (const e of index) bytes += e.bytes;
    let count = index.length;
    const oldest = index
        .map((e) => ({
            key: e.key,
            bytes: e.bytes,
            used: Math.min(e.lastUsed, now),
        }))
        .sort((a, b) => a.used - b.used);
    const drop: string[] = [];
    for (const e of oldest) {
        if (
            bytes <= PACK_SHEET_CACHE_MAX_BYTES &&
            count <= PACK_SHEET_CACHE_MAX_ENTRIES
        )
            break;
        drop.push(e.key);
        bytes -= e.bytes;
        count--;
    }
    return drop;
}

/** The manifest stored beside each sheet image. */
export interface PackSheetMeta {
    v: number;
    kind: PackSheetKind;
    cell: number;
    cols: number;
    rows: number;
    mxcs: string[];
    animated: boolean[];
    missing: boolean[];
    /** Per cell, aligned with `mxcs`: the drawn rect, or null when missing. */
    rects: (CellRect | null)[];
}

/** A manifest, validated, or null. Lengths must agree and match the sheet
 *  shape the current format version would make for those images. A manifest
 *  without valid rects (an older format) is null, so its sheet is rebuilt. */
export function parseSheetMeta(json: unknown): PackSheetMeta | null {
    if (!json || typeof json !== "object") return null;
    const m = json as Record<string, unknown>;
    if (m.v !== SHEET_FORMAT_VERSION) return null;
    if (!isPackSheetKind(m.kind)) return null;
    const cfg = PACK_SHEET_KINDS[m.kind];
    if (m.cell !== cfg.cell || m.cols !== SHEET_COLS) return null;
    const { mxcs, animated, missing, rects } = m;
    if (
        !Array.isArray(mxcs) ||
        !Array.isArray(animated) ||
        !Array.isArray(missing) ||
        !Array.isArray(rects)
    )
        return null;
    const n = mxcs.length;
    if (n < 1 || n > SHEET_MAX_CELLS) return null;
    if (animated.length !== n || missing.length !== n || rects.length !== n)
        return null;
    if (m.rows !== sheetRows(n)) return null;
    if (!mxcs.every((s) => typeof s === "string" && s !== "")) return null;
    if (!animated.every((b) => typeof b === "boolean")) return null;
    if (!missing.every((b) => typeof b === "boolean")) return null;
    // A missing cell has no rect; every drawn cell has a valid one.
    for (let i = 0; i < n; i++) {
        const rect = rects[i];
        if (missing[i]) {
            if (rect !== null) return null;
        } else if (!isCellRect(rect, cfg.cell)) {
            return null;
        }
    }
    return {
        v: SHEET_FORMAT_VERSION,
        kind: m.kind,
        cell: cfg.cell,
        cols: SHEET_COLS,
        rows: sheetRows(n),
        mxcs: mxcs as string[],
        animated: animated as boolean[],
        missing: missing as boolean[],
        rects: rects as (CellRect | null)[],
    };
}

/** Pixel size of a sheet of `count` cells. */
export function sheetDimensions(
    kind: PackSheetKind,
    count: number,
): { width: number; height: number } {
    const cell = PACK_SHEET_KINDS[kind].cell;
    return {
        width: SHEET_COLS * cell,
        height: sheetRows(count) * cell,
    };
}
