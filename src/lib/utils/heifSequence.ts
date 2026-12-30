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

/**
 * A sequence may say how often to repeat with a repeating edit list, and then
 * its duration counts every repeat, or is endless. The player loops by itself
 * and needs the length of one round.
 */
function dropRepeats(bytes: Uint8Array, moov: IsoBox, trak: IsoBox): void {
    const edts = findBox(bytes, trak, "edts");
    const elst = edts && findBox(bytes, edts, "elst");
    if (!edts || !elst || elst.body + 4 > elst.end) return;
    if ((bytes[elst.body + 3] & 1) === 0) return;
    const view = viewOf(bytes);
    const media = timing(bytes, findBox(bytes, trak, "mdia", "mdhd"));
    const movie = timing(bytes, findBox(bytes, moov, "mvhd"));
    const track = timing(bytes, findBox(bytes, trak, "tkhd"), true);
    if (!media || !movie || !track) return;
    const mediaScale = view.getUint32(media.scaleAt);
    if (!mediaScale) return;
    const seconds =
        readDuration(view, media.durationAt, media.wide) / mediaScale;
    const duration = Math.round(seconds * view.getUint32(movie.scaleAt));
    writeDuration(view, movie.durationAt, movie.wide, duration);
    writeDuration(view, track.durationAt, track.wide, duration);
    writeFourcc(bytes, edts.start + 4, "free");
}

/**
 * Relabel a HEIF image sequence as an MP4 video, changing `bytes` in place.
 * Box sizes stay as they are, so no offset moves. False, with nothing
 * changed, when `bytes` are not a sequence.
 */
export function heifSequenceToMp4(bytes: Uint8Array): boolean {
    if (!isHeifBytes(bytes)) return false;
    const found = pictureTrack(bytes);
    if (!found) return false;
    const { moov, trak, hdlr } = found;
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
    return true;
}

/** The parts of a downloaded sequence as a playable MP4, or null when they
 *  are something else. */
export async function heifSequenceVideo(
    parts: BlobPart[],
): Promise<Blob | null> {
    const whole = new Blob(parts);
    const head = new Uint8Array(await whole.slice(0, 64).arrayBuffer());
    if (!isHeifBytes(head)) return null;
    const bytes = new Uint8Array(await whole.arrayBuffer());
    return heifSequenceToMp4(bytes)
        ? new Blob([bytes], { type: "video/mp4" })
        : null;
}
