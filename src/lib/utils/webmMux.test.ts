import { describe, expect, it } from "vitest";
import { muxWebm, type WebmFrame } from "./webmMux";
import { readId, readSize } from "./webmProbe";

const ID_EBML = 0x1a45dfa3;
const ID_SEGMENT = 0x18538067;
const ID_CLUSTER = 0x1f43b675;
const ID_SIMPLE_BLOCK = 0xa3;
const ID_BLOCK_GROUP = 0xa0;
const ID_BLOCK = 0xa1;
const ID_REFERENCE_BLOCK = 0xfb;
const ID_BLOCK_ADDITIONAL = 0xa5;
const ID_ALPHA_MODE = 0x53c0;
const ID_CODEC_ID = 0x86;
const ID_CUES = 0x1c53bb6b;
const ID_CUE_CLUSTER_POSITION = 0xf1;

interface Node {
    id: number;
    start: number; // first byte of the element (its ID)
    dataStart: number;
    end: number;
}

/** The direct children of buf[from, to), as element spans. */
function children(buf: Uint8Array, from: number, to: number): Node[] {
    const out: Node[] = [];
    let at = from;
    while (at < to) {
        const id = readId(buf, at);
        if (!id) throw new Error(`bad id at ${at}`);
        const size = readSize(buf, at + id.length);
        if (!size || size.size === null) throw new Error(`bad size at ${at}`);
        const dataStart = at + id.length + size.length;
        const end = dataStart + size.size;
        out.push({ id: id.id, start: at, dataStart, end });
        at = end;
    }
    if (at !== to) throw new Error("children overrun");
    return out;
}

function find(nodes: Node[], id: number): Node[] {
    return nodes.filter((n) => n.id === id);
}

function uint(buf: Uint8Array, n: Node): number {
    let v = 0;
    for (let i = n.dataStart; i < n.end; i++) v = v * 256 + buf[i];
    return v;
}

function str(buf: Uint8Array, n: Node): string {
    return new TextDecoder().decode(buf.subarray(n.dataStart, n.end));
}

/** Block parts of a block payload: track, relative time, flags, data. */
function blockParts(buf: Uint8Array, n: Node) {
    const track = readSize(buf, n.dataStart);
    if (!track || track.size === null) throw new Error("bad track");
    const p = n.dataStart + track.length;
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    return {
        track: track.size,
        rel: dv.getInt16(p, false),
        flags: buf[p + 2],
        data: buf.subarray(p + 3, n.end),
    };
}

const bytes = (...xs: number[]) => Uint8Array.from(xs);

function frame(timeMs: number, key: boolean, alpha?: Uint8Array): WebmFrame {
    return {
        timeMs,
        key,
        data: bytes(0x10, timeMs & 255, key ? 1 : 0),
        ...(alpha ? { alpha } : {}),
    };
}

function segmentChildren(buf: Uint8Array): {
    top: Node[];
    segment: Node;
    kids: Node[];
} {
    const top = children(buf, 0, buf.length);
    expect(top[0].id).toBe(ID_EBML);
    const segment = top.find((n) => n.id === ID_SEGMENT);
    if (!segment) throw new Error("no Segment");
    return {
        top,
        segment,
        kids: children(buf, segment.dataStart, segment.end),
    };
}

describe("muxWebm", () => {
    it("writes an EBML header, Info, a VP9 track and clusters", () => {
        const out = muxWebm({
            width: 4,
            height: 2,
            codec: "V_VP9",
            alpha: false,
            durationMs: 300,
            frames: [frame(0, true), frame(100, false), frame(200, false)],
        });
        const { top, kids } = segmentChildren(out);
        expect(top.map((n) => n.id)).toEqual([ID_EBML, ID_SEGMENT]);

        const header = children(out, top[0].dataStart, top[0].end);
        const docType = header.find((n) => n.id === 0x4282);
        expect(docType && str(out, docType)).toBe("webm");

        const info = find(kids, 0x1549a966);
        expect(info).toHaveLength(1);

        const tracks = find(kids, 0x1654ae6b);
        expect(tracks).toHaveLength(1);
        const entry = children(out, tracks[0].dataStart, tracks[0].end)[0];
        const entryKids = children(out, entry.dataStart, entry.end);
        const codec = entryKids.find((n) => n.id === ID_CODEC_ID);
        expect(codec && str(out, codec)).toBe("V_VP9");
        const video = entryKids.find((n) => n.id === 0xe0);
        expect(video).toBeDefined();
        const videoKids = children(out, video!.dataStart, video!.end);
        // Opaque track: no AlphaMode element at all.
        expect(videoKids.some((n) => n.id === ID_ALPHA_MODE)).toBe(false);

        const clusters = find(kids, ID_CLUSTER);
        expect(clusters).toHaveLength(1);
        const blocks = children(out, clusters[0].dataStart, clusters[0].end)
            .filter((n) => n.id === ID_SIMPLE_BLOCK)
            .map((n) => blockParts(out, n));
        expect(blocks.map((b) => b.rel)).toEqual([0, 100, 200]);
        expect(blocks.map((b) => b.flags)).toEqual([0x80, 0, 0]);
        expect(blocks.map((b) => b.track)).toEqual([1, 1, 1]);
        expect(Array.from(blocks[1].data)).toEqual([0x10, 100, 0]);
    });

    it("declares AlphaMode and carries alpha as BlockAdditional", () => {
        const a0 = bytes(0xaa, 0);
        const a1 = bytes(0xaa, 1);
        const a2 = bytes(0xaa, 2);
        const out = muxWebm({
            width: 4,
            height: 2,
            codec: "V_VP9",
            alpha: true,
            durationMs: 300,
            frames: [
                frame(0, true, a0),
                frame(100, false, a1),
                frame(200, false, a2),
            ],
        });
        const { kids } = segmentChildren(out);
        const trackEntry = children(
            out,
            find(kids, 0x1654ae6b)[0].dataStart,
            find(kids, 0x1654ae6b)[0].end,
        )[0];
        const videoEl = children(
            out,
            trackEntry.dataStart,
            trackEntry.end,
        ).find((n) => n.id === 0xe0)!;
        const alphaMode = children(out, videoEl.dataStart, videoEl.end).find(
            (n) => n.id === ID_ALPHA_MODE,
        );
        expect(alphaMode && uint(out, alphaMode)).toBe(1);

        const cluster = find(kids, ID_CLUSTER)[0];
        const groups = children(out, cluster.dataStart, cluster.end).filter(
            (n) => n.id === ID_BLOCK_GROUP,
        );
        expect(groups).toHaveLength(3);
        const parsed = groups.map((g) => {
            const gk = children(out, g.dataStart, g.end);
            const block = gk.find((n) => n.id === ID_BLOCK)!;
            const ref = gk.find((n) => n.id === ID_REFERENCE_BLOCK);
            const additions = gk.find((n) => n.id === 0x75a1)!;
            const more = children(out, additions.dataStart, additions.end)[0];
            const mk = children(out, more.dataStart, more.end);
            const additional = mk.find((n) => n.id === ID_BLOCK_ADDITIONAL)!;
            return {
                block: blockParts(out, block),
                ref: ref ? ref.dataStart : null,
                refValue: ref ? readSignedValue(out, ref) : null,
                alpha: Array.from(
                    out.subarray(additional.dataStart, additional.end),
                ),
            };
        });

        // Keyframe has no ReferenceBlock; deltas reference the previous frame.
        expect(parsed[0].ref).toBeNull();
        expect(parsed[1].refValue).toBe(-100);
        expect(parsed[2].refValue).toBe(-100);
        expect(parsed.map((p) => p.block.rel)).toEqual([0, 100, 200]);
        expect(parsed.map((p) => p.block.flags)).toEqual([0, 0, 0]);
        expect(parsed.map((p) => p.alpha)).toEqual([
            [0xaa, 0],
            [0xaa, 1],
            [0xaa, 2],
        ]);
        expect(Array.from(parsed[1].block.data)).toEqual([0x10, 100, 0]);
    });

    it("opens a new cluster at a keyframe about every 5 s, with cues", () => {
        const frames = [
            frame(0, true),
            frame(1000, false),
            frame(2000, true),
            frame(6000, true),
            frame(7000, false),
        ];
        const out = muxWebm({
            width: 2,
            height: 2,
            codec: "V_VP8",
            alpha: false,
            durationMs: 7100,
            frames,
        });
        const { segment, kids } = segmentChildren(out);
        const clusters = find(kids, ID_CLUSTER);
        expect(clusters).toHaveLength(2);
        const counts = clusters.map(
            (c) =>
                children(out, c.dataStart, c.end).filter(
                    (n) => n.id === ID_SIMPLE_BLOCK,
                ).length,
        );
        expect(counts).toEqual([3, 2]);

        const cues = find(kids, ID_CUES);
        expect(cues).toHaveLength(1);
        const points = children(out, cues[0].dataStart, cues[0].end);
        expect(points).toHaveLength(2);
        // Each cue's cluster position is relative to the Segment data start.
        const positions = points.map((p) => {
            const track = children(out, p.dataStart, p.end).find(
                (n) => n.id === 0xb7,
            )!;
            const pos = children(out, track.dataStart, track.end).find(
                (n) => n.id === ID_CUE_CLUSTER_POSITION,
            )!;
            return uint(out, pos);
        });
        expect(positions).toEqual(
            clusters.map((c) => c.start - segment.dataStart),
        );
        // The second cluster's block timecodes are relative to its own start.
        const second = children(out, clusters[1].dataStart, clusters[1].end);
        expect(second[0].id).toBe(0xe7);
        expect(uint(out, second[0])).toBe(6000);
        const rels = second
            .filter((n) => n.id === ID_SIMPLE_BLOCK)
            .map((n) => blockParts(out, n).rel);
        expect(rels).toEqual([0, 1000]);
    });

    it("refuses input it cannot represent", () => {
        expect(() =>
            muxWebm({
                width: 2,
                height: 2,
                codec: "V_VP9",
                alpha: false,
                durationMs: 100,
                frames: [frame(0, false)],
            }),
        ).toThrow(/keyframe/);
        expect(() =>
            muxWebm({
                width: 2,
                height: 2,
                codec: "V_VP9",
                alpha: false,
                durationMs: 100,
                frames: [frame(0, true, bytes(1))],
            }),
        ).toThrow(/alpha/);
        expect(() =>
            muxWebm({
                width: 0,
                height: 2,
                codec: "V_VP9",
                alpha: false,
                durationMs: 100,
                frames: [frame(0, true)],
            }),
        ).toThrow(/size/);
    });
});

/** A signed EBML integer element's value (two's complement). */
function readSignedValue(buf: Uint8Array, n: Node): number {
    const len = n.end - n.dataStart;
    let v = 0;
    for (let i = n.dataStart; i < n.end; i++) v = v * 256 + buf[i];
    return v >= 2 ** (8 * len - 1) ? v - 2 ** (8 * len) : v;
}
