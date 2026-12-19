/**
 * A minimal WebM (Matroska) writer for one VP8 or VP9 video track, optionally
 * with an alpha channel. Pure bytes in, bytes out, so it is unit-tested without
 * a browser (webmMux.test.ts).
 *
 * Layout: EBML header, then Segment { Info, Tracks, Cluster*, Cues }. A new
 * Cluster opens at a keyframe about every 5 s. Blocks use a 1 ms timescale, so
 * a block's timecode is a signed 16-bit offset from its cluster's timestamp.
 *
 * Alpha follows the WebM alpha convention: the transparency is a second encoded
 * stream of the alpha plane, carried as BlockAdditional (BlockAddID 1) of the
 * block's BlockGroup, and TrackEntry.Video.AlphaMode is 1. A BlockGroup without
 * a ReferenceBlock is a keyframe, so non-keyframes get one.
 */

export interface WebmFrame {
    /** Presentation time in whole milliseconds, non-decreasing. */
    timeMs: number;
    /** A random-access point. The first frame must be one. */
    key: boolean;
    /** The encoded colour frame. */
    data: Uint8Array;
    /** The encoded alpha-plane frame for the same time (alpha videos only). */
    alpha?: Uint8Array;
}

export interface WebmVideo {
    width: number;
    height: number;
    /** The Matroska CodecID of the colour stream. */
    codec: "V_VP8" | "V_VP9";
    /** Whether the track declares an alpha channel (AlphaMode 1). */
    alpha: boolean;
    durationMs: number;
    frames: WebmFrame[];
}

export const ID = {
    EBML: 0x1a45dfa3,
    EBMLVersion: 0x4286,
    EBMLReadVersion: 0x42f7,
    EBMLMaxIDLength: 0x42f2,
    EBMLMaxSizeLength: 0x42f3,
    DocType: 0x4282,
    DocTypeVersion: 0x4287,
    DocTypeReadVersion: 0x4285,
    Segment: 0x18538067,
    Info: 0x1549a966,
    TimestampScale: 0x2ad7b1,
    Duration: 0x4489,
    MuxingApp: 0x4d80,
    WritingApp: 0x5741,
    Tracks: 0x1654ae6b,
    TrackEntry: 0xae,
    TrackNumber: 0xd7,
    TrackUID: 0x73c5,
    TrackType: 0x83,
    FlagLacing: 0x9c,
    CodecID: 0x86,
    Video: 0xe0,
    PixelWidth: 0xb0,
    PixelHeight: 0xba,
    AlphaMode: 0x53c0,
    Cluster: 0x1f43b675,
    Timestamp: 0xe7,
    SimpleBlock: 0xa3,
    BlockGroup: 0xa0,
    Block: 0xa1,
    ReferenceBlock: 0xfb,
    BlockAdditions: 0x75a1,
    BlockMore: 0xa6,
    BlockAddID: 0xee,
    BlockAdditional: 0xa5,
    Cues: 0x1c53bb6b,
    CuePoint: 0xbb,
    CueTime: 0xb3,
    CueTrackPositions: 0xb7,
    CueTrack: 0xf7,
    CueClusterPosition: 0xf1,
} as const;

/** Milliseconds of frames a cluster holds before the next keyframe opens one. */
export const CLUSTER_MS = 5000;

export function concat(parts: Uint8Array[]): Uint8Array {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
        out.set(p, at);
        at += p.length;
    }
    return out;
}

/** An element ID in its written form (marker bits kept), minimal length. */
function idBytes(id: number): Uint8Array {
    const out: number[] = [];
    for (let v = id; v > 0; v = Math.floor(v / 256)) out.unshift(v % 256);
    return Uint8Array.from(out);
}

/** An element size as a variable-length integer, minimal length. */
function sizeBytes(n: number): Uint8Array {
    for (let len = 1; len <= 8; len++) {
        // All-ones at a length is reserved for "unknown size".
        if (n < 2 ** (7 * len) - 1) {
            const out = new Uint8Array(len);
            let v = n;
            for (let i = len - 1; i >= 0; i--) {
                out[i] = v % 256;
                v = Math.floor(v / 256);
            }
            out[0] |= 0x80 >> (len - 1);
            return out;
        }
    }
    throw new Error("WebM element too large");
}

export function element(id: number, payload: Uint8Array): Uint8Array {
    return concat([idBytes(id), sizeBytes(payload.length), payload]);
}

/** An unsigned integer element, big-endian in the fewest bytes. */
export function uintEl(id: number, value: number): Uint8Array {
    const bytes: number[] = [];
    for (let v = value; v > 0 || bytes.length === 0; v = Math.floor(v / 256)) {
        bytes.unshift(v % 256);
    }
    return element(id, Uint8Array.from(bytes));
}

/** A signed integer element: two's complement in the fewest bytes. */
function sintEl(id: number, value: number): Uint8Array {
    let len = 1;
    while (value < -(2 ** (8 * len - 1)) || value >= 2 ** (8 * len - 1)) len++;
    const out = new Uint8Array(len);
    let v = value;
    for (let i = len - 1; i >= 0; i--) {
        out[i] = ((v % 256) + 256) % 256;
        v = Math.floor(v / 256);
    }
    return element(id, out);
}

export function floatEl(id: number, value: number): Uint8Array {
    const out = new Uint8Array(8);
    new DataView(out.buffer).setFloat64(0, value, false);
    return element(id, out);
}

export function strEl(id: number, value: string): Uint8Array {
    return element(id, new TextEncoder().encode(value));
}

/** A SimpleBlock/Block body: track 1, relative timecode, flags, frame data. */
function blockBody(rel: number, flags: number, data: Uint8Array): Uint8Array {
    if (rel < -32768 || rel > 32767) {
        throw new Error("WebM block too far from its cluster");
    }
    const head = new Uint8Array(4);
    head[0] = 0x81; // track number 1 as a variable-length integer
    new DataView(head.buffer).setInt16(1, rel, false);
    head[3] = flags;
    return concat([head, data]);
}

function blockElement(
    frame: WebmFrame,
    rel: number,
    prevTimeMs: number,
): Uint8Array {
    if (!frame.alpha) {
        return element(
            ID.SimpleBlock,
            blockBody(rel, frame.key ? 0x80 : 0, frame.data),
        );
    }
    const parts = [element(ID.Block, blockBody(rel, 0, frame.data))];
    if (!frame.key) {
        parts.push(sintEl(ID.ReferenceBlock, prevTimeMs - frame.timeMs));
    }
    parts.push(
        element(
            ID.BlockAdditions,
            element(
                ID.BlockMore,
                concat([
                    uintEl(ID.BlockAddID, 1),
                    element(ID.BlockAdditional, frame.alpha),
                ]),
            ),
        ),
    );
    return element(ID.BlockGroup, concat(parts));
}

/** The WebM bytes of `video`. Throws on input it cannot represent. */
export function muxWebm(video: WebmVideo): Uint8Array {
    const { frames } = video;
    if (!frames.length || !frames[0].key) {
        throw new Error("WebM needs a keyframe first");
    }
    if (!(video.width > 0 && video.height > 0)) {
        throw new Error("WebM needs a size");
    }
    if (!video.alpha && frames.some((f) => f.alpha)) {
        throw new Error("alpha frames on a track without alpha");
    }

    const ebml = element(
        ID.EBML,
        concat([
            uintEl(ID.EBMLVersion, 1),
            uintEl(ID.EBMLReadVersion, 1),
            uintEl(ID.EBMLMaxIDLength, 4),
            uintEl(ID.EBMLMaxSizeLength, 8),
            strEl(ID.DocType, "webm"),
            uintEl(ID.DocTypeVersion, 4),
            uintEl(ID.DocTypeReadVersion, 2),
        ]),
    );
    const info = element(
        ID.Info,
        concat([
            uintEl(ID.TimestampScale, 1_000_000),
            strEl(ID.MuxingApp, "Zam"),
            strEl(ID.WritingApp, "Zam"),
            floatEl(ID.Duration, video.durationMs),
        ]),
    );
    const videoEl = element(
        ID.Video,
        concat([
            uintEl(ID.PixelWidth, video.width),
            uintEl(ID.PixelHeight, video.height),
            ...(video.alpha ? [uintEl(ID.AlphaMode, 1)] : []),
        ]),
    );
    const tracks = element(
        ID.Tracks,
        element(
            ID.TrackEntry,
            concat([
                uintEl(ID.TrackNumber, 1),
                uintEl(ID.TrackUID, 1),
                uintEl(ID.TrackType, 1),
                uintEl(ID.FlagLacing, 0),
                strEl(ID.CodecID, video.codec),
                videoEl,
            ]),
        ),
    );

    // Segment body, written in order. Cluster positions in Cues are relative
    // to the first byte of this body (the Segment data start).
    const body: Uint8Array[] = [info, tracks];
    let pos = info.length + tracks.length;
    const cuePoints: { time: number; at: number }[] = [];

    let open: { time: number; children: Uint8Array[] } | null = null;
    const closeCluster = () => {
        if (!open) return;
        const el = element(ID.Cluster, concat(open.children));
        body.push(el);
        pos += el.length;
        open = null;
    };

    let prev: WebmFrame | null = null;
    for (const frame of frames) {
        let current = open as { time: number; children: Uint8Array[] } | null;
        if (
            frame.key &&
            (!current || frame.timeMs - current.time >= CLUSTER_MS)
        ) {
            closeCluster();
            cuePoints.push({ time: frame.timeMs, at: pos });
            current = {
                time: frame.timeMs,
                children: [uintEl(ID.Timestamp, frame.timeMs)],
            };
            open = current;
        }
        if (!current) throw new Error("WebM frame outside a cluster");
        current.children.push(
            blockElement(frame, frame.timeMs - current.time, prev?.timeMs ?? 0),
        );
        prev = frame;
    }
    closeCluster();

    if (cuePoints.length) {
        body.push(
            element(
                ID.Cues,
                concat(
                    cuePoints.map((c) =>
                        element(
                            ID.CuePoint,
                            concat([
                                uintEl(ID.CueTime, c.time),
                                element(
                                    ID.CueTrackPositions,
                                    concat([
                                        uintEl(ID.CueTrack, 1),
                                        uintEl(ID.CueClusterPosition, c.at),
                                    ]),
                                ),
                            ]),
                        ),
                    ),
                ),
            ),
        );
    }

    return concat([ebml, element(ID.Segment, concat(body))]);
}
