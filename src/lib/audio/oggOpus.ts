/**
 * Minimal Ogg Opus muxer (RFC 7845 over the Ogg container of RFC 3533).
 *
 * Writes an OpusHead page (BOS), an OpusTags page (vendor "zam") and audio pages.
 * Granule positions are preSkip plus the cumulative 48 kHz sample count of the
 * packets completed on each page; pages with no completed packet use -1.
 */

export interface OggOpusOptions {
    /** 1 (mono) or 2 (stereo); mapping family 0 only. */
    channels: number;
    /** Pre-skip in 48 kHz samples (OpusHead bytes 10-11). */
    preSkip: number;
    /** Original input sample rate, informational in OpusHead. */
    inputSampleRate: number;
    /** 48 kHz samples per packet, aligned with the packets array. */
    samplesPerPacket: number[];
    /** Stream serial number; random when omitted. */
    serial?: number;
}

const CRC_TABLE: Uint32Array = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let r = (i << 24) >>> 0;
        for (let j = 0; j < 8; j++) {
            r = r & 0x80000000 ? ((r << 1) ^ 0x04c11db7) >>> 0 : (r << 1) >>> 0;
        }
        table[i] = r;
    }
    return table;
})();

/** Ogg CRC-32: polynomial 0x04c11db7, no reflection, init 0, no final xor. */
export function oggCrc(data: Uint8Array): number {
    let crc = 0;
    for (let i = 0; i < data.length; i++) {
        crc = ((crc << 8) ^ CRC_TABLE[((crc >>> 24) ^ data[i]) & 0xff]) >>> 0;
    }
    return crc;
}

const FLAG_CONTINUED = 0x01;
const FLAG_BOS = 0x02;
const FLAG_EOS = 0x04;
const MAX_SEGMENTS = 255;
const PAGE_SAMPLE_LIMIT = 48000;

interface Segment {
    packet: number;
    start: number;
    length: number;
    endsPacket: boolean;
}

function writePage(
    flags: number,
    granule: number,
    serial: number,
    sequence: number,
    segments: Segment[],
    packets: Uint8Array[],
): Uint8Array {
    let dataLength = 0;
    for (const s of segments) dataLength += s.length;
    const headerLength = 27 + segments.length;
    const page = new Uint8Array(headerLength + dataLength);
    const view = new DataView(page.buffer);
    page[0] = 0x4f; // O
    page[1] = 0x67; // g
    page[2] = 0x67; // g
    page[3] = 0x53; // S
    page[4] = 0; // stream structure version
    page[5] = flags;
    // Granule position: 64-bit little endian; -1 is all ones.
    if (granule < 0) {
        view.setUint32(6, 0xffffffff, true);
        view.setUint32(10, 0xffffffff, true);
    } else {
        view.setUint32(6, granule % 0x100000000, true);
        view.setUint32(10, Math.floor(granule / 0x100000000), true);
    }
    view.setUint32(14, serial >>> 0, true);
    view.setUint32(18, sequence >>> 0, true);
    // CRC at 22..25 stays zero while computing.
    page[26] = segments.length;
    for (let i = 0; i < segments.length; i++) page[27 + i] = segments[i].length;
    let offset = headerLength;
    for (const s of segments) {
        page.set(
            packets[s.packet].subarray(s.start, s.start + s.length),
            offset,
        );
        offset += s.length;
    }
    view.setUint32(22, oggCrc(page), true);
    return page;
}

function concat(parts: Uint8Array[]): Uint8Array {
    let total = 0;
    for (const p of parts) total += p.length;
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of parts) {
        out.set(p, off);
        off += p.length;
    }
    return out;
}

function opusHead(opts: OggOpusOptions): Uint8Array {
    const head = new Uint8Array(19);
    const view = new DataView(head.buffer);
    head.set([0x4f, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64]); // "OpusHead"
    head[8] = 1; // version
    head[9] = opts.channels;
    view.setUint16(10, opts.preSkip, true);
    view.setUint32(12, opts.inputSampleRate, true);
    view.setInt16(16, 0, true); // output gain
    head[18] = 0; // channel mapping family
    return head;
}

function opusTags(): Uint8Array {
    const vendor = new TextEncoder().encode("zam");
    const out = new Uint8Array(8 + 4 + vendor.length + 4);
    const view = new DataView(out.buffer);
    out.set([0x4f, 0x70, 0x75, 0x73, 0x54, 0x61, 0x67, 0x73]); // "OpusTags"
    view.setUint32(8, vendor.length, true);
    out.set(vendor, 12);
    view.setUint32(12 + vendor.length, 0, true); // zero user comments
    return out;
}

/** Mux Opus packets into an Ogg Opus stream. */
export function muxOggOpus(
    packets: Uint8Array[],
    opts: OggOpusOptions,
): Uint8Array {
    if (opts.channels !== 1 && opts.channels !== 2) {
        throw new RangeError(
            "Ogg Opus mapping family 0 supports 1 or 2 channels",
        );
    }
    if (opts.samplesPerPacket.length !== packets.length) {
        throw new RangeError("samplesPerPacket must have one entry per packet");
    }
    const serial =
        opts.serial !== undefined
            ? opts.serial >>> 0
            : Math.floor(Math.random() * 0x100000000) >>> 0;

    const pages: Uint8Array[] = [];
    pages.push(headerPage(FLAG_BOS, 0, serial, opusHead(opts)));
    pages.push(headerPage(0, 1, serial, opusTags()));

    // Lacing: each packet is runs of 255 followed by a run below 255 (may be 0).
    const segments: Segment[] = [];
    for (let p = 0; p < packets.length; p++) {
        const len = packets[p].length;
        const full = Math.floor(len / 255);
        for (let k = 0; k < full; k++) {
            segments.push({
                packet: p,
                start: k * 255,
                length: 255,
                endsPacket: false,
            });
        }
        segments.push({
            packet: p,
            start: full * 255,
            length: len % 255,
            endsPacket: true,
        });
    }

    let sequence = 2;
    let cumulative = 0;
    let i = 0;
    if (segments.length === 0) {
        pages.push(
            writePage(FLAG_EOS, opts.preSkip, serial, sequence, [], packets),
        );
    }
    while (i < segments.length) {
        const continued = i > 0 && !segments[i - 1].endsPacket;
        const pageSegments: Segment[] = [];
        let granule = -1;
        let pageSamples = 0;
        while (i < segments.length && pageSegments.length < MAX_SEGMENTS) {
            const seg = segments[i++];
            pageSegments.push(seg);
            if (seg.endsPacket) {
                const samples = opts.samplesPerPacket[seg.packet];
                cumulative += samples;
                pageSamples += samples;
                granule = opts.preSkip + cumulative;
                if (pageSamples >= PAGE_SAMPLE_LIMIT) break;
            }
        }
        const last = i >= segments.length;
        const flags = (continued ? FLAG_CONTINUED : 0) | (last ? FLAG_EOS : 0);
        pages.push(
            writePage(
                flags,
                granule,
                serial,
                sequence++,
                pageSegments,
                packets,
            ),
        );
    }
    return concat(pages);
}

/** A header page holds exactly one short packet (always under 255 bytes). */
function headerPage(
    flags: number,
    sequence: number,
    serial: number,
    packet: Uint8Array,
): Uint8Array {
    const segment: Segment = {
        packet: 0,
        start: 0,
        length: packet.length,
        endsPacket: true,
    };
    return writePage(flags, 0, serial, sequence, [segment], [packet]);
}
