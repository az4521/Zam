/**
 * HEIF image sequences (.heics, .avcs) as video. A sequence is an MP4 in all
 * but name: the same tables and samples, with the track's handler set to
 * `pict` instead of `vide`. No browser but Safari shows one, yet every browser
 * plays the same bytes once they are labelled as a video, so nothing has to be
 * re-encoded.
 */

import { isHeifBytes } from "./heif";
import {
    boxesIn,
    findBox,
    fourcc,
    viewOf,
    writeFourcc,
    type IsoBox,
} from "./isoBoxes";

/** The track holding the pictures: the first `pict` one. Others are
 *  thumbnails, or alpha (`auxv`). */
export function pictureTrack(bytes: Uint8Array): {
    moov: IsoBox;
    trak: IsoBox;
    hdlr: IsoBox;
} | null {
    const moov = findBox(bytes, { body: 0, end: bytes.length }, "moov");
    if (!moov) return null;
    for (const trak of boxesIn(bytes, moov.body, moov.end)) {
        if (trak.type !== "trak") continue;
        const hdlr = findBox(bytes, trak, "mdia", "hdlr");
        // Version and flags, a reserved word, then the handler type.
        if (
            hdlr &&
            hdlr.body + 12 <= hdlr.end &&
            fourcc(bytes, hdlr.body + 8) === "pict"
        )
            return { moov, trak, hdlr };
    }
    return null;
}

/** Where a movie, track or media header keeps its timescale and duration. */
function timing(bytes: Uint8Array, box: IsoBox | null, track = false) {
    if (!box || box.body + 4 > box.end) return null;
    const wide = bytes[box.body] === 1;
    const scaleAt = box.body + (wide ? 20 : 12);
    // A track header has its id and a reserved word there instead.
    const durationAt = scaleAt + (track ? 8 : 4);
    if (durationAt + (wide ? 8 : 4) > box.end) return null;
    return { wide, scaleAt, durationAt };
}

function readDuration(view: DataView, at: number, wide: boolean): number {
    return wide
        ? view.getUint32(at) * 2 ** 32 + view.getUint32(at + 4)
        : view.getUint32(at);
}

function writeDuration(
    view: DataView,
    at: number,
    wide: boolean,
    value: number,
): void {
    if (wide) {
        view.setUint32(at, Math.floor(value / 2 ** 32));
        view.setUint32(at + 4, value % 2 ** 32);
    } else view.setUint32(at, Math.min(value, 0xffffffff));
}

/** The edit list of a sequence that is to be repeated, or null. */
function repeatingEdits(bytes: Uint8Array, trak: IsoBox): IsoBox | null {
    const elst = findBox(bytes, trak, "edts", "elst");
    if (!elst || elst.body + 4 > elst.end) return null;
    return (bytes[elst.body + 3] & 1) === 1 ? elst : null;
}

/** How long the edit list is, in the movie's timescale. */
function editsDuration(bytes: Uint8Array, elst: IsoBox): number {
    if (elst.body + 8 > elst.end) return 0;
    const view = viewOf(bytes);
    const wide = bytes[elst.body] === 1;
    const size = wide ? 20 : 12;
    const count = view.getUint32(elst.body + 4);
    let total = 0;
    for (let i = 0, at = elst.body + 8; i < count; i++, at += size) {
        if (at + size > elst.end) break;
        total += readDuration(view, at, wide);
    }
    return total;
}

/**
 * How many times a sequence is meant to play. Without a repeating edit list it
 * plays once. With one, the track's duration covers all the rounds, and all
 * ones stands for no end.
 */
function sequencePlays(bytes: Uint8Array, moov: IsoBox, trak: IsoBox): number {
    const elst = repeatingEdits(bytes, trak);
    if (!elst) return 1;
    const view = viewOf(bytes);
    const track = timing(bytes, findBox(bytes, trak, "tkhd"), true);
    if (!track) return Infinity;
    const total = readDuration(view, track.durationAt, track.wide);
    const endless = track.wide ? 2 ** 64 : 0xffffffff;
    if (total === 0 || total >= endless) return Infinity;
    const round =
        editsDuration(bytes, elst) || roundDuration(bytes, moov, trak);
    return round ? Math.max(1, Math.round(total / round)) : Infinity;
}

/** The length of the pictures themselves, in the movie's timescale. */
function roundDuration(
    bytes: Uint8Array,
    moov: IsoBox,
    trak: IsoBox,
): number | null {
    const view = viewOf(bytes);
    const media = timing(bytes, findBox(bytes, trak, "mdia", "mdhd"));
    const movie = timing(bytes, findBox(bytes, moov, "mvhd"));
    const mediaScale = media && view.getUint32(media.scaleAt);
    if (!media || !movie || !mediaScale) return null;
    const seconds =
        readDuration(view, media.durationAt, media.wide) / mediaScale;
    return Math.round(seconds * view.getUint32(movie.scaleAt));
}

/**
 * With a repeating edit list, the duration counts every repeat, or is endless.
 * The player repeats by itself and needs the length of one round.
 */
function dropRepeats(bytes: Uint8Array, moov: IsoBox, trak: IsoBox): void {
    const edts = findBox(bytes, trak, "edts");
    if (!edts || !repeatingEdits(bytes, trak)) return;
    const view = viewOf(bytes);
    const movie = timing(bytes, findBox(bytes, moov, "mvhd"));
    const track = timing(bytes, findBox(bytes, trak, "tkhd"), true);
    const duration = roundDuration(bytes, moov, trak);
    if (!movie || !track || duration === null) return;
    writeDuration(view, movie.durationAt, movie.wide, duration);
    writeDuration(view, track.durationAt, track.wide, duration);
    writeFourcc(bytes, edts.start + 4, "free");
}

/**
 * Relabel a HEIF image sequence as an MP4 video, changing `bytes` in place.
 * Box sizes stay as they are, so no offset moves. Returns how many times to
 * play it (Infinity: loop), or 0, with nothing changed, when `bytes` are not a
 * sequence.
 */
export function heifSequenceToMp4(bytes: Uint8Array): number {
    if (!isHeifBytes(bytes)) return 0;
    const found = pictureTrack(bytes);
    if (!found) return 0;
    const { moov, trak, hdlr } = found;
    const plays = sequencePlays(bytes, moov, trak);
    dropRepeats(bytes, moov, trak);
    writeFourcc(bytes, hdlr.body + 8, "vide");
    const tkhd = findBox(bytes, trak, "tkhd");
    if (tkhd && tkhd.body + 4 <= tkhd.end) bytes[tkhd.body + 3] |= 1; // enabled
    for (const box of boxesIn(bytes, 0, bytes.length)) {
        if (box.type === "ftyp") {
            writeFourcc(bytes, box.body, "isom");
            for (let at = box.body + 8; at + 4 <= box.end; at += 4)
                writeFourcc(bytes, at, "mp42");
        } else if (box.type === "meta") {
            // The still images of a file that has both.
            writeFourcc(bytes, box.start + 4, "free");
        }
    }
    return plays;
}

/** The parts of a downloaded sequence as a playable MP4 and how many times to
 *  play it, or null when they are something else. */
export async function heifSequenceVideo(
    parts: BlobPart[],
): Promise<{ video: Blob; plays: number } | null> {
    const whole = new Blob(parts);
    const head = new Uint8Array(await whole.slice(0, 64).arrayBuffer());
    if (!isHeifBytes(head)) return null;
    const bytes = new Uint8Array(await whole.arrayBuffer());
    const plays = heifSequenceToMp4(bytes);
    return plays
        ? { video: new Blob([bytes], { type: "video/mp4" }), plays }
        : null;
}
