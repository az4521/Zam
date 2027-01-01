import type { WebmAudioTrack } from "./webmDemux";
import {
    CLUSTER_MS,
    ID,
    concat,
    element,
    floatEl,
    strEl,
    uintEl,
} from "./webmMux";

/**
 * An audio-only WebM from the audio track of a WebM with video, so the browser
 * can play the sound natively in an <audio> element while the picture is drawn
 * by the canvas player. Pure bytes in, bytes out (webmAudioMux.test.ts).
 */

const A = {
    Audio: 0xe1,
    SamplingFrequency: 0xb5,
    Channels: 0x9f,
    BitDepth: 0x6264,
    CodecPrivate: 0x63a2,
    CodecDelay: 0x56aa,
    SeekPreRoll: 0x56bb,
} as const;

/** A minimal OpusHead (RFC 7845), for files that carried no CodecPrivate. */
function opusHead(channels: number): Uint8Array {
    const head = new Uint8Array(19);
    head.set([0x4f, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64]); // "OpusHead"
    head[8] = 1;
    head[9] = channels;
    new DataView(head.buffer).setUint16(10, 312, true); // usual 6.5 ms pre-skip
    new DataView(head.buffer).setUint32(12, 48000, true);
    return head;
}

function f32(id: number, value: number): Uint8Array {
    const out = new Uint8Array(8);
    new DataView(out.buffer).setFloat64(0, value, false);
    return element(id, out);
}

export function muxWebmAudio(track: WebmAudioTrack): Uint8Array {
    if (track.packets.length === 0) throw new Error("No audio packets");
    const isOpus = track.codec === "opus";
    const priv =
        track.codecPrivate ?? (isOpus ? opusHead(track.channels) : null);
    if (!priv) throw new Error("Audio track has no CodecPrivate");

    const last = track.packets[track.packets.length - 1];
    const durationMs = Math.round((last.timestampUs + last.durationUs) / 1000);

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
            floatEl(ID.Duration, durationMs),
        ]),
    );
    // Opus pre-skip (from OpusHead) and the 80 ms seek pre-roll WebM requires.
    const preSkip =
        isOpus && priv.length >= 12
            ? new DataView(priv.buffer, priv.byteOffset).getUint16(10, true)
            : 0;
    const audioEl = element(
        A.Audio,
        concat([
            f32(A.SamplingFrequency, isOpus ? 48000 : track.sampleRate),
            uintEl(A.Channels, track.channels),
        ]),
    );
    const trackEntry = [
        uintEl(ID.TrackNumber, 1),
        uintEl(ID.TrackUID, 1),
        uintEl(ID.TrackType, 2),
        uintEl(ID.FlagLacing, 0),
        strEl(ID.CodecID, isOpus ? "A_OPUS" : "A_VORBIS"),
        ...(isOpus
            ? [
                  uintEl(A.CodecDelay, Math.round((preSkip * 1e9) / 48000)),
                  uintEl(A.SeekPreRoll, 80_000_000),
              ]
            : []),
        element(A.CodecPrivate, priv),
        audioEl,
    ];
    const tracks = element(
        ID.Tracks,
        element(ID.TrackEntry, concat(trackEntry)),
    );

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

    let lastMs = 0;
    for (const p of track.packets) {
        // Timecodes are non-decreasing whole milliseconds.
        const ms = Math.max(lastMs, Math.round(p.timestampUs / 1000));
        lastMs = ms;
        let current = open as { time: number; children: Uint8Array[] } | null;
        if (!current || ms - current.time >= CLUSTER_MS) {
            closeCluster();
            cuePoints.push({ time: ms, at: pos });
            current = { time: ms, children: [uintEl(ID.Timestamp, ms)] };
            open = current;
        }
        const head = new Uint8Array(4);
        head[0] = 0x81; // track 1
        new DataView(head.buffer).setInt16(1, ms - current.time, false);
        head[3] = 0x80; // every audio packet is a keyframe
        current.children.push(element(ID.SimpleBlock, concat([head, p.data])));
    }
    closeCluster();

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
    return concat([ebml, element(ID.Segment, concat(body))]);
}
