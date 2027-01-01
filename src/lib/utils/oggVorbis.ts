import { oggCrc } from "../audio/oggOpus";

/**
 * Re-wrap the Vorbis packets of a WebM/Matroska audio track as an Ogg Vorbis
 * stream, so a Vorbis decoder that reads Ogg can play them. Matroska keeps the
 * three Vorbis headers in CodecPrivate with Xiph lacing; Ogg wants them as the
 * first packets. Every packet gets its own page (audio packets are small), with
 * a granule position counted from the packet durations.
 */

/** The three Vorbis headers out of Matroska CodecPrivate (Xiph lacing), or null. */
export function splitXiphHeaders(priv: Uint8Array): Uint8Array[] | null {
    if (priv.length < 3 || priv[0] !== 2) return null;
    let pos = 1;
    const sizes: number[] = [];
    for (let n = 0; n < 2; n++) {
        let size = 0;
        for (;;) {
            if (pos >= priv.length) return null;
            const b = priv[pos++];
            size += b;
            if (b !== 255) break;
        }
        sizes.push(size);
    }
    const total = sizes[0] + sizes[1];
    if (pos + total > priv.length) return null;
    const first = priv.subarray(pos, pos + sizes[0]);
    const second = priv.subarray(pos + sizes[0], pos + total);
    const third = priv.subarray(pos + total);
    if (first.length === 0 || second.length === 0 || third.length === 0)
        return null;
    return [first, second, third];
}

function page(
    flags: number,
    granule: number,
    serial: number,
    sequence: number,
    packet: Uint8Array,
): Uint8Array {
    // One packet: runs of 255 then a final run below 255 (possibly 0).
    const full = Math.floor(packet.length / 255);
    const segCount = full + 1;
    if (segCount > 255) throw new RangeError("Vorbis packet too large");
    const out = new Uint8Array(27 + segCount + packet.length);
    const view = new DataView(out.buffer);
    out.set([0x4f, 0x67, 0x67, 0x53]); // "OggS"
    out[5] = flags;
    view.setUint32(6, granule % 0x100000000, true);
    view.setUint32(10, Math.floor(granule / 0x100000000), true);
    view.setUint32(14, serial >>> 0, true);
    view.setUint32(18, sequence >>> 0, true);
    out[26] = segCount;
    for (let i = 0; i < full; i++) out[27 + i] = 255;
    out[27 + full] = packet.length % 255;
    out.set(packet, 27 + segCount);
    view.setUint32(22, oggCrc(out), true);
    return out;
}

export interface VorbisPacket {
    data: Uint8Array;
    /** Samples this packet contributes, from the file's timestamps. */
    samples: number;
}

/** An Ogg Vorbis file from the headers and audio packets. */
export function muxOggVorbis(
    headers: Uint8Array[],
    packets: VorbisPacket[],
): Uint8Array {
    const serial = 0x7a616d21;
    const pages: Uint8Array[] = [];
    let seq = 0;
    for (let i = 0; i < headers.length; i++)
        pages.push(page(i === 0 ? 0x02 : 0, 0, serial, seq++, headers[i]));
    let granule = 0;
    for (let i = 0; i < packets.length; i++) {
        granule += Math.max(0, packets[i].samples);
        pages.push(
            page(
                i === packets.length - 1 ? 0x04 : 0,
                granule,
                serial,
                seq++,
                packets[i].data,
            ),
        );
    }
    let total = 0;
    for (const p of pages) total += p.length;
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of pages) {
        out.set(p, off);
        off += p.length;
    }
    return out;
}
