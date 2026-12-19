import { isWebm, readId, readSize } from "./webmProbe";

/**
 * Whole-file WebM demuxer for the canvas GIF player (webmCanvasPlayer.ts).
 *
 * The file is walked flat, like mkvRemux.ts: the containers that carry blocks
 * are entered, every other element is stepped over by its size. Unknown-size
 * Segments and Clusters (live or ffmpeg-streamed files) are normal here, since
 * containers are entered rather than measured. Only the first VP8/VP9 video
 * track is read; audio and everything else is ignored.
 *
 * An alpha channel is carried as a second bitstream in the block's
 * BlockAdditions (BlockAddID 1), coded with the same codec. Its luma plane is
 * the alpha plane, which is why the player needs a second decoder.
 */

export interface WebmFrame {
    /** Presentation time in microseconds from the start of the file. */
    timestampUs: number;
    /** How long the frame stays up, in microseconds, when the file implies it. */
    durationUs?: number;
    /** A keyframe: a SimpleBlock keyframe flag, or a BlockGroup with no ReferenceBlock. */
    key: boolean;
    /** The colour bitstream, one VP8/VP9 frame. */
    data: Uint8Array;
    /** The alpha bitstream for this frame (BlockAddID 1), same codec as `data`. */
    alpha?: Uint8Array;
}

export interface WebmVideoFile {
    codec: "vp8" | "vp9";
    width: number;
    height: number;
    /** The track declares its alpha (TrackEntry > Video > AlphaMode 1). */
    alphaMode: boolean;
    durationMs: number;
    frames: WebmFrame[];
    /** The first Opus audio track, when the file has one this reader can use. */
    audio?: WebmAudioTrack;
}

export interface WebmAudioPacket {
    timestampUs: number;
    durationUs: number;
    data: Uint8Array;
}

export interface WebmAudioTrack {
    codec: "opus" | "vorbis";
    /** Matroska CodecPrivate: the three Vorbis headers (Xiph lacing). */
    codecPrivate?: Uint8Array;
    channels: number;
    sampleRate: number;
    packets: WebmAudioPacket[];
}

/** The file is not a WebM this reader can play (wrong codec, laced, encrypted, ...). */
export class WebmDemuxError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "WebmDemuxError";
    }
}

const ID_SEGMENT = 0x18538067;
const ID_INFO = 0x1549a966;
const ID_TIMESTAMP_SCALE = 0x2ad7b1;
const ID_DURATION = 0x4489;
const ID_TRACKS = 0x1654ae6b;
const ID_TRACK_ENTRY = 0xae;
const ID_TRACK_NUMBER = 0xd7;
const ID_TRACK_TYPE = 0x83;
const ID_CODEC_ID = 0x86;
const ID_DEFAULT_DURATION = 0x23e383;
const ID_CONTENT_ENCODINGS = 0x6d80;
const ID_VIDEO = 0xe0;
const ID_AUDIO = 0xe1;
const ID_CODEC_PRIVATE = 0x63a2;
const ID_SAMPLING_FREQUENCY = 0xb5;
const ID_CHANNELS = 0x9f;
const ID_PIXEL_WIDTH = 0xb0;
const ID_PIXEL_HEIGHT = 0xba;
const ID_ALPHA_MODE = 0x53c0;
const ID_CLUSTER = 0x1f43b675;
const ID_CLUSTER_TIMESTAMP = 0xe7;
const ID_SIMPLE_BLOCK = 0xa3;
const ID_BLOCK_GROUP = 0xa0;
const ID_BLOCK = 0xa1;
const ID_BLOCK_DURATION = 0x9b;
const ID_REFERENCE_BLOCK = 0xfb;
const ID_BLOCK_ADDITIONS = 0x75a1;
const ID_BLOCK_MORE = 0xa6;
const ID_BLOCK_ADD_ID = 0xee;
const ID_BLOCK_ADDITIONAL = 0xa5;

/** Elements whose children are read (entered), not skipped. */
const CONTAINERS = new Set<number>([
    ID_SEGMENT,
    ID_INFO,
    ID_TRACKS,
    ID_TRACK_ENTRY,
    ID_VIDEO,
    ID_AUDIO,
    ID_CLUSTER,
    ID_BLOCK_GROUP,
    ID_BLOCK_ADDITIONS,
    ID_BLOCK_MORE,
]);

interface RawTrack {
    number: number | null;
    type: number | null;
    codec: string | null;
    width: number;
    height: number;
    alphaMode: number;
    channels: number;
    sampleRate: number;
    codecPrivate: Uint8Array | null;
    defaultDurationNs: number | null;
    encoded: boolean;
}

interface RawMore {
    addId: number;
    data: Uint8Array | null;
}

/** A SimpleBlock, or a BlockGroup (whose Block arrives as a child). */
interface RawEntry {
    simple: boolean;
    track: number;
    ticks: number;
    key: boolean;
    ref: boolean;
    data: Uint8Array | null;
    durationTicks: number | null;
    mores: RawMore[];
}

function newTrack(): RawTrack {
    return {
        number: null,
        type: null,
        codec: null,
        width: 0,
        height: 0,
        alphaMode: 0,
        channels: 0,
        sampleRate: 0,
        codecPrivate: null,
        defaultDurationNs: null,
        encoded: false,
    };
}

function blankEntry(simple: boolean): RawEntry {
    return {
        simple,
        track: -1,
        ticks: 0,
        key: false,
        ref: false,
        data: null,
        durationTicks: null,
        mores: [],
    };
}

function readUint(buf: Uint8Array, start: number, end: number): number {
    let v = 0;
    for (let i = start; i < end; i++) v = v * 256 + buf[i];
    return v;
}

function readFloat(buf: Uint8Array, start: number, end: number): number | null {
    const len = end - start;
    const view = new DataView(buf.buffer, buf.byteOffset + start, len);
    if (len === 4) return view.getFloat32(0);
    if (len === 8) return view.getFloat64(0);
    return null;
}

function readString(buf: Uint8Array, start: number, end: number): string {
    let s = "";
    for (let i = start; i < end; i++) s += String.fromCharCode(buf[i]);
    return s.replace(/\0+$/, "");
}

/** The track number, timecode and data of a (Simple)Block payload. */
function parseBlock(
    buf: Uint8Array,
    body: number,
    end: number,
): { track: number; rel: number; flags: number; data: Uint8Array } {
    const tn = readSize(buf, body);
    if (!tn || tn.size === null) throw new WebmDemuxError("Bad block header");
    const p = body + tn.length;
    if (p + 3 > end) throw new WebmDemuxError("Short block header");
    // Relative timecode is a signed big-endian int16.
    const rel = (((buf[p] << 8) | buf[p + 1]) << 16) >> 16;
    const flags = buf[p + 2];
    if ((flags & 0x06) !== 0)
        throw new WebmDemuxError("Laced video blocks are not supported");
    return { track: tn.size, rel, flags, data: buf.subarray(p + 3, end) };
}

/**
 * Read the first VP8/VP9 video track of a whole WebM file. Throws
 * WebmDemuxError for anything this cannot play; the caller then falls back.
 */
export function demuxWebmVideo(buf: Uint8Array): WebmVideoFile {
    if (!isWebm(buf)) throw new WebmDemuxError("Not a WebM file");

    const tracks: RawTrack[] = [];
    const entries: RawEntry[] = [];
    let timestampScale = 1_000_000;
    let durationTicks: number | null = null;
    let clusterTicks = 0;
    let track: RawTrack | null = null;
    // The most recent SimpleBlock or BlockGroup: where a Block, ReferenceBlock,
    // BlockDuration or BlockAdditions child belongs.
    let entry: RawEntry | null = null;
    let more: RawMore | null = null;

    let pos = 0;
    while (pos < buf.length) {
        const id = readId(buf, pos);
        if (!id) break;
        const sz = readSize(buf, pos + id.length);
        if (!sz) break;
        const body = pos + id.length + sz.length;

        if (CONTAINERS.has(id.id)) {
            if (id.id === ID_TRACK_ENTRY) {
                track = newTrack();
                tracks.push(track);
            } else if (id.id === ID_BLOCK_GROUP) {
                entry = blankEntry(false);
                entries.push(entry);
            } else if (id.id === ID_BLOCK_MORE) {
                more = { addId: 1, data: null };
                if (entry && !entry.simple) entry.mores.push(more);
            } else if (id.id === ID_CLUSTER) {
                clusterTicks = 0;
            }
            pos = body;
            continue;
        }

        if (sz.size === null)
            throw new WebmDemuxError(
                "Unknown-size element that is not a container",
            );
        const end = body + sz.size;
        // A truncated tail: keep what was read whole.
        if (end > buf.length) break;

        switch (id.id) {
            case ID_TIMESTAMP_SCALE:
                timestampScale = readUint(buf, body, end);
                break;
            case ID_DURATION:
                durationTicks = readFloat(buf, body, end);
                break;
            case ID_CLUSTER_TIMESTAMP:
                clusterTicks = readUint(buf, body, end);
                break;
            case ID_TRACK_NUMBER:
                if (track) track.number = readUint(buf, body, end);
                break;
            case ID_TRACK_TYPE:
                if (track) track.type = readUint(buf, body, end);
                break;
            case ID_CODEC_ID:
                if (track) track.codec = readString(buf, body, end);
                break;
            case ID_DEFAULT_DURATION:
                if (track) track.defaultDurationNs = readUint(buf, body, end);
                break;
            case ID_CONTENT_ENCODINGS:
                if (track) track.encoded = true;
                break;
            case ID_PIXEL_WIDTH:
                if (track) track.width = readUint(buf, body, end);
                break;
            case ID_PIXEL_HEIGHT:
                if (track) track.height = readUint(buf, body, end);
                break;
            case ID_CODEC_PRIVATE:
                if (track) track.codecPrivate = buf.subarray(body, end);
                break;
            case ID_CHANNELS:
                if (track) track.channels = readUint(buf, body, end);
                break;
            case ID_SAMPLING_FREQUENCY:
                if (track) track.sampleRate = readFloat(buf, body, end) ?? 0;
                break;
            case ID_ALPHA_MODE:
                if (track) track.alphaMode = readUint(buf, body, end);
                break;
            case ID_SIMPLE_BLOCK: {
                const b = parseBlock(buf, body, end);
                entry = blankEntry(true);
                entry.track = b.track;
                entry.ticks = clusterTicks + b.rel;
                entry.key = (b.flags & 0x80) !== 0;
                entry.data = b.data;
                entries.push(entry);
                break;
            }
            case ID_BLOCK:
                if (entry && !entry.simple) {
                    const b = parseBlock(buf, body, end);
                    entry.track = b.track;
                    entry.ticks = clusterTicks + b.rel;
                    entry.data = b.data;
                }
                break;
            case ID_BLOCK_DURATION:
                if (entry && !entry.simple)
                    entry.durationTicks = readUint(buf, body, end);
                break;
            case ID_REFERENCE_BLOCK:
                if (entry && !entry.simple) entry.ref = true;
                break;
            case ID_BLOCK_ADD_ID:
                if (more) more.addId = readUint(buf, body, end);
                break;
            case ID_BLOCK_ADDITIONAL:
                if (more) more.data = buf.subarray(body, end);
                break;
            default:
                break;
        }
        pos = end;
    }

    const video = tracks.find(
        (t) =>
            (t.codec === "V_VP8" || t.codec === "V_VP9") &&
            (t.type === 1 || t.type === null) &&
            t.number !== null,
    );
    if (!video || video.number === null)
        throw new WebmDemuxError("No VP8 or VP9 video track");
    if (video.encoded)
        throw new WebmDemuxError("Compressed or encrypted video track");
    if (video.width <= 0 || video.height <= 0)
        throw new WebmDemuxError("Video track has no size");

    const toUs = (ticks: number) => (ticks * timestampScale) / 1000;

    const blocks = entries.filter(
        (e): e is RawEntry & { data: Uint8Array } =>
            e.data !== null && e.track === video.number,
    );
    if (blocks.length === 0) throw new WebmDemuxError("No video blocks");
    const first = blocks[0];
    const firstKey = first.simple ? first.key : !first.ref;
    if (!firstKey)
        throw new WebmDemuxError("Stream does not start with a keyframe");

    const frames: WebmFrame[] = blocks.map((b, i) => {
        const next = blocks[i + 1];
        let durationUs: number | undefined;
        if (b.durationTicks !== null) durationUs = toUs(b.durationTicks);
        else if (next && next.ticks > b.ticks)
            durationUs = toUs(next.ticks - b.ticks);
        else if (video.defaultDurationNs)
            durationUs = video.defaultDurationNs / 1000;
        else if (durationTicks !== null && durationTicks > b.ticks)
            durationUs = toUs(durationTicks - b.ticks);

        const frame: WebmFrame = {
            timestampUs: toUs(b.ticks),
            key: b.simple ? b.key : !b.ref,
            data: b.data,
        };
        if (durationUs !== undefined) frame.durationUs = durationUs;
        const alpha = b.mores.find((m) => m.addId === 1 && m.data !== null);
        if (alpha?.data) frame.alpha = alpha.data;
        return frame;
    });

    const lastEnd = frames.reduce(
        (m, f) => Math.max(m, f.timestampUs + (f.durationUs ?? 0)),
        0,
    );
    const declared = durationTicks !== null ? toUs(durationTicks) : 0;

    const result: WebmVideoFile = {
        codec: video.codec === "V_VP8" ? "vp8" : "vp9",
        width: video.width,
        height: video.height,
        alphaMode: video.alphaMode === 1,
        durationMs: Math.round(Math.max(lastEnd, declared) / 1000),
        frames,
    };

    // Opus or Vorbis audio, for the media player. Anything else (laced or
    // encrypted audio, Opus beyond stereo) is left out and the clip plays silent.
    const audioTrack = tracks.find(
        (t) =>
            (t.codec === "A_OPUS" || t.codec === "A_VORBIS") &&
            (t.type === 2 || t.type === null) &&
            t.number !== null &&
            !t.encoded &&
            t.channels >= 1 &&
            t.channels <= (t.codec === "A_OPUS" ? 2 : 6) &&
            (t.codec === "A_OPUS" || t.codecPrivate !== null),
    );
    if (audioTrack) {
        const raw = entries.filter(
            (e): e is RawEntry & { data: Uint8Array } =>
                e.data !== null && e.track === audioTrack.number,
        );
        if (raw.length > 0) {
            const packets: WebmAudioPacket[] = raw.map((b, i) => {
                const next = raw[i + 1];
                let durationUs = 20_000;
                if (b.durationTicks !== null)
                    durationUs = toUs(b.durationTicks);
                else if (next && next.ticks > b.ticks)
                    durationUs = toUs(next.ticks - b.ticks);
                else if (audioTrack.defaultDurationNs)
                    durationUs = audioTrack.defaultDurationNs / 1000;
                return { timestampUs: toUs(b.ticks), durationUs, data: b.data };
            });
            result.audio = {
                codec: audioTrack.codec === "A_OPUS" ? "opus" : "vorbis",
                channels: audioTrack.channels,
                sampleRate: audioTrack.sampleRate || 48000,
                packets,
            };
            if (audioTrack.codecPrivate)
                result.audio.codecPrivate = audioTrack.codecPrivate;
        }
    }
    return result;
}
