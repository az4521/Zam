/**
 * H.264 pictures in HEIF (.avci, and the first picture of an .avcs). The
 * libheif build used for HEIC (workers/heifDecode.worker) only decodes HEVC,
 * but every browser with WebCodecs can decode H.264, so this reads the picture
 * out of the container and hands it to a VideoDecoder.
 */

import { pictureTrack } from "./heifSequence";
import { boxesIn, findBox, fourcc, viewOf, type IsoBox } from "./isoBoxes";

const MAX_PIXELS = 64_000_000;
const MAX_TILES = 1024;

interface CodedPicture {
    data: Uint8Array;
    /** The decoder's setup data (the content of the `avcC` box). */
    avcC: Uint8Array;
}

export type PictureTransform =
    | { kind: "rotate"; /** Quarter turns anticlockwise. */ turns: number }
    | { kind: "mirror"; axis: "horizontal" | "vertical" };

export interface AvcPicture {
    tiles: CodedPicture[];
    columns: number;
    /** The size to show, or null to take the decoded one. */
    size: { width: number; height: number } | null;
    transforms: PictureTransform[];
}

/** Reads big-endian numbers in order. DataView throws past the end. */
class Cursor {
    private view: DataView;
    constructor(
        bytes: Uint8Array,
        public at: number,
        end: number,
    ) {
        this.view = viewOf(bytes.subarray(0, end));
    }
    uint(size: number): number {
        let value = 0;
        for (let i = 0; i < size; i++)
            value = value * 256 + this.view.getUint8(this.at++);
        return value;
    }
}

interface ItemProperty {
    box: IsoBox;
}

/** The `meta` box's still images: what the primary one is made of. */
function primaryPicture(bytes: Uint8Array): AvcPicture | null {
    const metaBox = findBox(bytes, { body: 0, end: bytes.length }, "meta");
    if (!metaBox) return null;
    const meta = { body: metaBox.body + 4, end: metaBox.end };
    const pitm = findBox(bytes, meta, "pitm");
    const iinf = findBox(bytes, meta, "iinf");
    const iloc = findBox(bytes, meta, "iloc");
    const ipco = findBox(bytes, meta, "iprp", "ipco");
    const ipma = findBox(bytes, meta, "iprp", "ipma");
    if (!pitm || !iinf || !iloc || !ipco || !ipma) return null;
    const idat = findBox(bytes, meta, "idat");
    const primary = new Cursor(bytes, pitm.body + 4, pitm.end).uint(
        bytes[pitm.body] === 0 ? 2 : 4,
    );

    const types = new Map<number, string>();
    const entries = iinf.body + (bytes[iinf.body] === 0 ? 6 : 8);
    for (const infe of boxesIn(bytes, entries, iinf.end)) {
        const version = bytes[infe.body];
        if (infe.type !== "infe" || version < 2) continue;
        const c = new Cursor(bytes, infe.body + 4, infe.end);
        const id = c.uint(version === 2 ? 2 : 4);
        types.set(id, fourcc(bytes, c.at + 2));
    }

    const dataOf = (wanted: number): Uint8Array | null => {
        const version = bytes[iloc.body];
        const c = new Cursor(bytes, iloc.body + 4, iloc.end);
        const sizes = c.uint(2);
        const offsetSize = sizes >> 12;
        const lengthSize = (sizes >> 8) & 15;
        const baseSize = (sizes >> 4) & 15;
        const indexSize = version === 0 ? 0 : sizes & 15;
        const count = c.uint(version < 2 ? 2 : 4);
        for (let i = 0; i < count; i++) {
            const id = c.uint(version < 2 ? 2 : 4);
            const method = version === 0 ? 0 : c.uint(2) & 15;
            c.at += 2; // data_reference_index
            const base = c.uint(baseSize);
            const extents = c.uint(2);
            const parts: Uint8Array[] = [];
            for (let e = 0; e < extents; e++) {
                c.at += indexSize;
                const offset = c.uint(offsetSize) + base;
                const length = c.uint(lengthSize);
                if (id !== wanted) continue;
                // Method 0 counts from the start of the file, 1 from `idat`.
                const area =
                    method === 0
                        ? { body: 0, end: bytes.length }
                        : method === 1
                          ? idat
                          : null;
                if (!area) return null;
                const from = area.body + offset;
                const to = length === 0 ? area.end : from + length;
                if (from > to || to > area.end) return null;
                parts.push(bytes.subarray(from, to));
            }
            if (id !== wanted) continue;
            if (parts.length === 1) return parts[0];
            const total = parts.reduce((n, p) => n + p.length, 0);
            if (total > bytes.length) return null;
            const whole = new Uint8Array(total);
            let at = 0;
            for (const part of parts) {
                whole.set(part, at);
                at += part.length;
            }
            return whole;
        }
        return null;
    };

    const properties = boxesIn(bytes, ipco.body, ipco.end);
    const propertiesOf = (wanted: number): ItemProperty[] => {
        const version = bytes[ipma.body];
        const wide = (bytes[ipma.body + 3] & 1) === 1;
        const c = new Cursor(bytes, ipma.body + 4, ipma.end);
        const count = c.uint(4);
        for (let i = 0; i < count; i++) {
            const id = c.uint(version < 1 ? 2 : 4);
            const links = c.uint(1);
            const out: ItemProperty[] = [];
            for (let l = 0; l < links; l++) {
                const index = wide ? c.uint(2) & 0x7fff : c.uint(1) & 0x7f;
                const box = properties[index - 1];
                if (box) out.push({ box });
            }
            if (id === wanted) return out;
        }
        return [];
    };

    const coded = (id: number): CodedPicture | null => {
        if (types.get(id) !== "avc1") return null;
        const avcC = propertiesOf(id).find((p) => p.box.type === "avcC")?.box;
        const data = dataOf(id);
        return avcC && data
            ? { data, avcC: bytes.subarray(avcC.body, avcC.end) }
            : null;
    };

    let size: AvcPicture["size"] = null;
    const transforms: PictureTransform[] = [];
    for (const { box } of propertiesOf(primary)) {
        if (box.type === "ispe") {
            const c = new Cursor(bytes, box.body + 4, box.end);
            size = { width: c.uint(4), height: c.uint(4) };
        } else if (box.type === "irot") {
            transforms.push({ kind: "rotate", turns: bytes[box.body] & 3 });
        } else if (box.type === "imir") {
            transforms.push({
                kind: "mirror",
                // 0 swaps top and bottom, 1 swaps left and right.
                axis: bytes[box.body] & 1 ? "horizontal" : "vertical",
            });
        }
    }

    if (types.get(primary) !== "grid") {
        const picture = coded(primary);
        return picture && { tiles: [picture], columns: 1, size, transforms };
    }

    // A big picture cut into tiles, each an item of its own.
    const grid = dataOf(primary);
    const iref = findBox(bytes, meta, "iref");
    if (!grid || grid.length < 8 || !iref) return null;
    const rows = grid[2] + 1;
    const columns = grid[3] + 1;
    const g = new Cursor(grid, 4, grid.length);
    const field = grid[1] & 1 ? 4 : 2;
    size = { width: g.uint(field), height: g.uint(field) };
    const idSize = bytes[iref.body] === 0 ? 2 : 4;
    for (const ref of boxesIn(bytes, iref.body + 4, iref.end)) {
        if (ref.type !== "dimg") continue;
        const c = new Cursor(bytes, ref.body, ref.end);
        if (c.uint(idSize) !== primary) continue;
        const count = c.uint(2);
        if (count !== rows * columns || count > MAX_TILES) return null;
        const tiles: CodedPicture[] = [];
        for (let i = 0; i < count; i++) {
            const tile = coded(c.uint(idSize));
            if (!tile) return null;
            tiles.push(tile);
        }
        return { tiles, columns, size, transforms };
    }
    return null;
}

/** The first picture of an image sequence. */
function firstFrame(bytes: Uint8Array): AvcPicture | null {
    const track = pictureTrack(bytes);
    const stbl = track && findBox(bytes, track.trak, "mdia", "minf", "stbl");
    if (!stbl) return null;
    const stsd = findBox(bytes, stbl, "stsd");
    const stsz = findBox(bytes, stbl, "stsz");
    const stco = findBox(bytes, stbl, "stco");
    const chunks = stco ?? findBox(bytes, stbl, "co64");
    if (!stsd || !stsz || !chunks) return null;
    const entry = boxesIn(bytes, stsd.body + 8, stsd.end)[0];
    if (!entry || !/^avc[13]$/.test(entry.type)) return null;
    // A video sample entry's own fields take 78 bytes; boxes follow.
    const avcC = findBox(
        bytes,
        { body: entry.body + 78, end: entry.end },
        "avcC",
    );
    if (!avcC) return null;
    const sizes = new Cursor(bytes, stsz.body + 4, stsz.end);
    const shared = sizes.uint(4);
    sizes.at += 4; // sample count
    const length = shared || sizes.uint(4);
    const start = new Cursor(bytes, chunks.body + 8, chunks.end).uint(
        stco ? 4 : 8,
    );
    if (!length || start + length > bytes.length) return null;
    return {
        tiles: [
            {
                data: bytes.subarray(start, start + length),
                avcC: bytes.subarray(avcC.body, avcC.end),
            },
        ],
        columns: 1,
        size: null,
        transforms: [],
    };
}

/** What to decode for the main picture of an H.264 HEIF file, or null. */
export function readAvcPicture(bytes: Uint8Array): AvcPicture | null {
    for (const read of [primaryPicture, firstFrame]) {
        try {
            const picture = read(bytes);
            if (picture) return picture;
        } catch {
            // Cut short or malformed.
        }
    }
    return null;
}

export function avcCodec(avcC: Uint8Array): string {
    return (
        "avc1." +
        [...avcC.subarray(1, 4)]
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("")
    );
}

function canvasOf(width: number, height: number) {
    if (!width || !height || width * height > MAX_PIXELS)
        throw new Error("HEIF image dimensions exceed limit");
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas is unavailable");
    return { canvas, ctx };
}

function transformed(
    source: HTMLCanvasElement,
    transform: PictureTransform,
): HTMLCanvasElement {
    const { width: w, height: h } = source;
    const turned = transform.kind === "rotate" && transform.turns % 2 === 1;
    const { canvas, ctx } = canvasOf(turned ? h : w, turned ? w : h);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (transform.kind === "rotate")
        ctx.rotate((-transform.turns * Math.PI) / 2);
    else if (transform.axis === "horizontal") ctx.scale(-1, 1);
    else ctx.scale(1, -1);
    ctx.drawImage(source, -w / 2, -h / 2);
    return canvas;
}

/**
 * The main picture of an H.264 HEIF file as a WebP (PNG where the browser
 * can't write one), or null when it isn't one or there is no WebCodecs.
 */
export async function decodeHeifAvc(bytes: Uint8Array): Promise<Blob | null> {
    if (typeof VideoDecoder === "undefined") return null;
    const picture = readAvcPicture(bytes);
    if (!picture) return null;

    const decoded: VideoFrame[] = [];
    let failure: unknown = null;
    const decoder = new VideoDecoder({
        output: (frame) => decoded.push(frame),
        error: (err) => (failure ??= err),
    });
    let canvas: HTMLCanvasElement | null = null;
    let ctx: CanvasRenderingContext2D | null = null;
    let current = "";
    try {
        for (let i = 0; i < picture.tiles.length; i++) {
            const { data, avcC } = picture.tiles[i];
            const setup = avcC.join();
            if (setup !== current) {
                decoder.configure({
                    codec: avcCodec(avcC),
                    description: avcC as BufferSource,
                    // The picture is read back on the CPU anyway.
                    hardwareAcceleration: "prefer-software",
                });
                current = setup;
            }
            decoder.decode(
                new EncodedVideoChunk({
                    type: "key",
                    timestamp: i,
                    data: data as BufferSource,
                }),
            );
            await decoder.flush();
            if (failure) throw failure;
            const frame = decoded.shift();
            if (!frame) throw new Error("No picture in the H.264 data");
            const w = frame.displayWidth;
            const h = frame.displayHeight;
            if (!ctx) {
                const size = picture.size ?? { width: w, height: h };
                ({ canvas, ctx } = canvasOf(size.width, size.height));
            }
            ctx.drawImage(
                frame,
                (i % picture.columns) * w,
                Math.floor(i / picture.columns) * h,
            );
            frame.close();
        }
        for (const transform of picture.transforms)
            canvas = transformed(canvas!, transform);
        return await new Promise((resolve) =>
            canvas!.toBlob(resolve, "image/webp", 0.92),
        );
    } finally {
        for (const frame of decoded) frame.close();
        if (decoder.state !== "closed") decoder.close();
    }
}
