import { describe, expect, it } from "vitest";
import { demuxWebmVideo, WebmDemuxError } from "./webmDemux";

// Small EBML writer, enough to build WebM files by hand.

const bytes = (...b: number[]) => b;
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

/** An 8-byte size vint. */
function size(n: number): number[] {
    const out = [0x01];
    for (let i = 6; i >= 0; i--) out.push(Math.floor(n / 2 ** (8 * i)) & 0xff);
    return out;
}

/** An element with a known size. */
const el = (id: number[], payload: number[]) => [
    ...id,
    ...size(payload.length),
    ...payload,
];

/** An element with an unknown size (all value bits set). */
const unknownEl = (id: number[], payload: number[]) => [
    ...id,
    0x01,
    0xff,
    0xff,
    0xff,
    0xff,
    0xff,
    0xff,
    0xff,
    ...payload,
];

const uint = (v: number) => {
    const out: number[] = [];
    let n = v;
    do {
        out.unshift(n & 0xff);
        n = Math.floor(n / 256);
    } while (n > 0);
    return out;
};

const int16 = (v: number) => [(v >> 8) & 0xff, v & 0xff];

const EBML = el(
    bytes(0x1a, 0x45, 0xdf, 0xa3),
    el(bytes(0x42, 0x82), ascii("webm")),
);

function videoTrack(opts: {
    codec?: string;
    alpha?: boolean;
    defaultDurationNs?: number;
    encoded?: boolean;
}): number[] {
    const video = el(bytes(0xe0), [
        ...el(bytes(0xb0), uint(64)),
        ...el(bytes(0xba), uint(48)),
        ...(opts.alpha ? el(bytes(0x53, 0xc0), [1]) : []),
    ]);
    return el(bytes(0xae), [
        ...el(bytes(0xd7), [1]),
        ...el(bytes(0x83), [1]),
        ...el(bytes(0x86), ascii(opts.codec ?? "V_VP9")),
        ...(opts.defaultDurationNs
            ? el(bytes(0x23, 0xe3, 0x83), uint(opts.defaultDurationNs))
            : []),
        ...(opts.encoded
            ? el(bytes(0x6d, 0x80), el(bytes(0x50, 0x31), [0]))
            : []),
        ...video,
    ]);
}

function audioTrack(): number[] {
    return el(bytes(0xae), [
        ...el(bytes(0xd7), [2]),
        ...el(bytes(0x83), [2]),
        ...el(bytes(0x86), ascii("A_OPUS")),
    ]);
}

/** A SimpleBlock for track 1 with the given relative time and flags. */
const simpleBlock = (rel: number, key: boolean, data: number[]) =>
    el(bytes(0xa3), [0x81, ...int16(rel), key ? 0x80 : 0x00, ...data]);

const info = (scale?: number) =>
    el(
        bytes(0x15, 0x49, 0xa9, 0x66),
        scale ? el(bytes(0x2a, 0xd7, 0xb1), uint(scale)) : [],
    );

function segment(parts: number[][], unknown = false): number[] {
    const body = parts.flat();
    return unknown
        ? unknownEl(bytes(0x18, 0x53, 0x80, 0x67), body)
        : el(bytes(0x18, 0x53, 0x80, 0x67), body);
}

function cluster(ts: number, blocks: number[][], unknown = false): number[] {
    const body = [...el(bytes(0xe7), uint(ts)), ...blocks.flat()];
    return unknown
        ? unknownEl(bytes(0x1f, 0x43, 0xb6, 0x75), body)
        : el(bytes(0x1f, 0x43, 0xb6, 0x75), body);
}

/** A BlockGroup with a Block, optional ReferenceBlock and an alpha BlockAdditional. */
function blockGroup(opts: {
    rel: number;
    data: number[];
    ref?: boolean;
    alpha?: number[];
    duration?: number;
}): number[] {
    return el(bytes(0xa0), [
        ...el(bytes(0xa1), [0x81, ...int16(opts.rel), 0x00, ...opts.data]),
        ...(opts.duration !== undefined
            ? el(bytes(0x9b), uint(opts.duration))
            : []),
        ...(opts.ref ? el(bytes(0xfb), [0xff]) : []),
        ...(opts.alpha
            ? el(
                  bytes(0x75, 0xa1),
                  el(bytes(0xa6), [
                      ...el(bytes(0xee), [1]),
                      ...el(bytes(0xa5), opts.alpha),
                  ]),
              )
            : []),
    ]);
}

const TRACKS = (...t: number[][]) =>
    el(bytes(0x16, 0x54, 0xae, 0x6b), t.flat());

describe("demuxWebmVideo", () => {
    it("reads timestamps, keyframe flags and default durations from SimpleBlocks", () => {
        const file = new Uint8Array([
            ...EBML,
            ...segment([
                info(1_000_000),
                TRACKS(videoTrack({ defaultDurationNs: 33_000_000 })),
                cluster(0, [
                    simpleBlock(0, true, [1, 2, 3]),
                    simpleBlock(33, false, [4, 5]),
                    simpleBlock(66, true, [6]),
                ]),
            ]),
        ]);
        const v = demuxWebmVideo(file);
        expect(v.codec).toBe("vp9");
        expect(v.width).toBe(64);
        expect(v.height).toBe(48);
        expect(v.alphaMode).toBe(false);
        expect(v.frames.map((f) => f.timestampUs)).toEqual([0, 33000, 66000]);
        expect(v.frames.map((f) => f.key)).toEqual([true, false, true]);
        expect(v.frames.map((f) => f.durationUs)).toEqual([
            33000, 33000, 33000,
        ]);
        expect(Array.from(v.frames[0].data)).toEqual([1, 2, 3]);
        expect(v.frames[0].alpha).toBeUndefined();
    });

    it("reads the alpha BlockAdditional, ReferenceBlock and BlockDuration in a BlockGroup", () => {
        const file = new Uint8Array([
            ...EBML,
            ...segment([
                info(1_000_000),
                TRACKS(videoTrack({ alpha: true })),
                cluster(0, [
                    blockGroup({
                        rel: 0,
                        data: [9, 9],
                        alpha: [7, 7, 7],
                        duration: 100,
                    }),
                    blockGroup({ rel: 100, data: [8], ref: true, alpha: [6] }),
                    // No BlockAdditional: an opaque frame.
                    blockGroup({ rel: 250, data: [5] }),
                ]),
            ]),
        ]);
        const v = demuxWebmVideo(file);
        expect(v.alphaMode).toBe(true);
        expect(v.frames.map((f) => f.timestampUs)).toEqual([0, 100000, 250000]);
        expect(v.frames.map((f) => f.key)).toEqual([true, false, true]);
        expect(v.frames[0].durationUs).toBe(100000);
        expect(v.frames[1].durationUs).toBe(150000);
        expect(Array.from(v.frames[0].alpha ?? [])).toEqual([7, 7, 7]);
        expect(Array.from(v.frames[1].alpha ?? [])).toEqual([6]);
        expect(v.frames[2].alpha).toBeUndefined();
        // Last frame has no duration source: none declared, so it is undefined.
        expect(v.frames[2].durationUs).toBeUndefined();
    });

    it("walks unknown-size Segment and Clusters and applies cluster offsets", () => {
        const file = new Uint8Array([
            ...EBML,
            ...segment(
                [
                    info(1_000_000),
                    TRACKS(videoTrack({ codec: "V_VP8" })),
                    cluster(
                        0,
                        [
                            simpleBlock(0, true, [1]),
                            simpleBlock(10, false, [2]),
                        ],
                        true,
                    ),
                    cluster(100, [simpleBlock(5, true, [3])], true),
                ],
                true,
            ),
        ]);
        const v = demuxWebmVideo(file);
        expect(v.codec).toBe("vp8");
        expect(v.frames.map((f) => f.timestampUs)).toEqual([0, 10000, 105000]);
        expect(v.frames.map((f) => f.key)).toEqual([true, false, true]);
    });

    it("applies TimestampScale and ignores audio blocks", () => {
        // 500 us per tick.
        const audioBlock = el(bytes(0xa3), [0x82, 0, 0, 0x80, 0xaa]);
        const file = new Uint8Array([
            ...EBML,
            ...segment([
                info(500_000),
                TRACKS(videoTrack({}), audioTrack()),
                cluster(0, [
                    simpleBlock(0, true, [1]),
                    audioBlock,
                    simpleBlock(20, true, [2]),
                ]),
            ]),
        ]);
        const v = demuxWebmVideo(file);
        expect(v.frames).toHaveLength(2);
        expect(v.frames.map((f) => f.timestampUs)).toEqual([0, 10000]);
        expect(Array.from(v.frames[1].data)).toEqual([2]);
    });

    it("rejects laced video blocks, compressed tracks, non-VP codecs and streams not starting on a key", () => {
        const laced = new Uint8Array([
            ...EBML,
            ...segment([
                info(1_000_000),
                TRACKS(videoTrack({})),
                cluster(0, [el(bytes(0xa3), [0x81, 0, 0, 0x82, 2, 1, 2, 3])]),
            ]),
        ]);
        expect(() => demuxWebmVideo(laced)).toThrow(WebmDemuxError);

        const av1 = new Uint8Array([
            ...EBML,
            ...segment([
                info(1_000_000),
                TRACKS(videoTrack({ codec: "V_AV1" })),
                cluster(0, [simpleBlock(0, true, [1])]),
            ]),
        ]);
        expect(() => demuxWebmVideo(av1)).toThrow(/VP8 or VP9/);

        const encoded = new Uint8Array([
            ...EBML,
            ...segment([
                info(1_000_000),
                TRACKS(videoTrack({ encoded: true })),
                cluster(0, [simpleBlock(0, true, [1])]),
            ]),
        ]);
        expect(() => demuxWebmVideo(encoded)).toThrow(/encrypted/);

        const noKey = new Uint8Array([
            ...EBML,
            ...segment([
                info(1_000_000),
                TRACKS(videoTrack({})),
                cluster(0, [simpleBlock(0, false, [1])]),
            ]),
        ]);
        expect(() => demuxWebmVideo(noKey)).toThrow(/keyframe/);
    });

    it("rejects bytes that are not WebM", () => {
        expect(() => demuxWebmVideo(new Uint8Array([1, 2, 3, 4, 5]))).toThrow(
            WebmDemuxError,
        );
    });
});

// A real encoder's output, when one is supplied (ZAM_WEBM_SAMPLE=<path>,
// ZAM_WEBM_SAMPLE_ALPHA=1 when it carries alpha). Skipped otherwise.
const sample = process.env.ZAM_WEBM_SAMPLE;
describe.skipIf(!sample)("demuxWebmVideo on an encoder-written file", () => {
    it("finds every frame, and the alpha stream when there is one", async () => {
        const { readFileSync } = await import("node:fs");
        const v = demuxWebmVideo(new Uint8Array(readFileSync(sample!)));
        expect(v.codec).toBe("vp9");
        expect(v.width).toBeGreaterThan(0);
        expect(v.frames.length).toBeGreaterThan(0);
        expect(v.frames[0].key).toBe(true);
        expect(v.frames[0].durationUs).toBeGreaterThan(0);
        const wantAlpha = process.env.ZAM_WEBM_SAMPLE_ALPHA === "1";
        expect(v.alphaMode).toBe(wantAlpha);
        expect(
            v.frames.every((f) => (f.alpha !== undefined) === wantAlpha),
        ).toBe(true);
        for (let i = 1; i < v.frames.length; i++)
            expect(v.frames[i].timestampUs).toBeGreaterThan(
                v.frames[i - 1].timestampUs,
            );
    });
});
