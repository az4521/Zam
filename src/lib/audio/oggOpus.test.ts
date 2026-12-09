import { describe, it, expect } from "vitest";
import { muxOggOpus, oggCrc } from "./oggOpus";

interface ParsedPage {
    flags: number;
    granule: number;
    serial: number;
    sequence: number;
    segments: number[];
    data: Uint8Array;
    crcOk: boolean;
}

function parsePages(bytes: Uint8Array): ParsedPage[] {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const pages: ParsedPage[] = [];
    let pos = 0;
    while (pos < bytes.length) {
        expect(String.fromCharCode(...bytes.subarray(pos, pos + 4))).toBe(
            "OggS",
        );
        const flags = bytes[pos + 5];
        const lo = view.getUint32(pos + 6, true);
        const hi = view.getUint32(pos + 10, true);
        const granule =
            lo === 0xffffffff && hi === 0xffffffff ? -1 : hi * 0x100000000 + lo;
        const serial = view.getUint32(pos + 14, true);
        const sequence = view.getUint32(pos + 18, true);
        const storedCrc = view.getUint32(pos + 22, true);
        const count = bytes[pos + 26];
        const segments = Array.from(bytes.subarray(pos + 27, pos + 27 + count));
        const dataLength = segments.reduce((a, b) => a + b, 0);
        const total = 27 + count + dataLength;
        const page = bytes.slice(pos, pos + total);
        page[22] = page[23] = page[24] = page[25] = 0;
        const crcOk = oggCrc(page) === storedCrc;
        pages.push({
            flags,
            granule,
            serial,
            sequence,
            segments,
            data: bytes.subarray(pos + 27 + count, pos + total),
            crcOk,
        });
        pos += total;
    }
    return pages;
}

function ascii(bytes: Uint8Array): string {
    return String.fromCharCode(...bytes);
}

/** Bitwise reference implementation of the Ogg CRC for cross-checking. */
function referenceCrc(data: Uint8Array): number {
    let crc = 0;
    for (const byte of data) {
        crc ^= byte << 24;
        for (let k = 0; k < 8; k++) {
            crc =
                crc & 0x80000000
                    ? ((crc << 1) ^ 0x04c11db7) >>> 0
                    : (crc << 1) >>> 0;
        }
    }
    return crc >>> 0;
}

describe("oggCrc", () => {
    it("matches the single-byte table value", () => {
        expect(oggCrc(Uint8Array.from([1]))).toBe(0x04c11db7);
    });

    it("is zero for empty input", () => {
        expect(oggCrc(new Uint8Array(0))).toBe(0);
    });

    it("matches a bitwise reference implementation", () => {
        const data = new Uint8Array(257);
        for (let i = 0; i < data.length; i++) data[i] = (i * 37 + 11) & 0xff;
        expect(oggCrc(data)).toBe(referenceCrc(data));
        expect(oggCrc(Uint8Array.from([0x4f, 0x67, 0x67, 0x53]))).toBe(
            referenceCrc(Uint8Array.from([0x4f, 0x67, 0x67, 0x53])),
        );
    });
});

describe("muxOggOpus", () => {
    const opts = (samplesPerPacket: number[]) => ({
        channels: 1,
        preSkip: 312,
        inputSampleRate: 48000,
        samplesPerPacket,
        serial: 0x12345678,
    });

    it("writes OpusHead as a BOS page followed by OpusTags", () => {
        const out = muxOggOpus([new Uint8Array(40)], opts([960]));
        const pages = parsePages(out);
        expect(pages[0].flags & 0x02).toBe(0x02);
        expect(ascii(pages[0].data.subarray(0, 8))).toBe("OpusHead");
        expect(pages[0].data[8]).toBe(1);
        expect(pages[0].data[9]).toBe(1);
        expect(pages[0].data[10] | (pages[0].data[11] << 8)).toBe(312);
        expect(pages[0].granule).toBe(0);
        expect(pages[1].flags & 0x02).toBe(0);
        expect(ascii(pages[1].data.subarray(0, 8))).toBe("OpusTags");
        expect(ascii(pages[1].data.subarray(12, 15))).toBe("zam");
    });

    it("keeps page sequence numbers and the serial", () => {
        const pages = parsePages(
            muxOggOpus(
                [new Uint8Array(40), new Uint8Array(40)],
                opts([960, 960]),
            ),
        );
        pages.forEach((p, i) => {
            expect(p.sequence).toBe(i);
            expect(p.serial).toBe(0x12345678);
            expect(p.crcOk).toBe(true);
        });
    });

    it("laces a 600-byte packet as 255, 255, 90", () => {
        const pages = parsePages(
            muxOggOpus([new Uint8Array(600)], opts([960])),
        );
        const audio = pages[2];
        expect(audio.segments).toEqual([255, 255, 90]);
        expect(audio.data.length).toBe(600);
    });

    it("sets EOS only on the last page and granule = preSkip + samples", () => {
        const pages = parsePages(
            muxOggOpus(
                [new Uint8Array(40), new Uint8Array(40)],
                opts([960, 480]),
            ),
        );
        const last = pages[pages.length - 1];
        expect(last.flags & 0x04).toBe(0x04);
        expect(last.granule).toBe(312 + 960 + 480);
        pages.slice(0, -1).forEach((p) => expect(p.flags & 0x04).toBe(0));
    });

    it("uses -1 granule for a page where no packet completes and flags continuation", () => {
        const big = new Uint8Array(70000); // 275 segments: spans two pages
        const pages = parsePages(muxOggOpus([big], opts([960])));
        const first = pages[2];
        const second = pages[3];
        expect(first.segments.length).toBe(255);
        expect(first.granule).toBe(-1);
        expect(second.flags & 0x01).toBe(0x01);
        expect(second.flags & 0x04).toBe(0x04);
        expect(second.granule).toBe(312 + 960);
        expect(second.segments.length).toBe(20);
    });

    it("splits audio into pages of about one second with monotonic granules", () => {
        const packets = Array.from({ length: 300 }, () => new Uint8Array(60));
        const pages = parsePages(
            muxOggOpus(packets, opts(packets.map(() => 960))),
        );
        const audio = pages.slice(2);
        expect(audio.length).toBeGreaterThan(1);
        for (let i = 1; i < audio.length; i++) {
            expect(audio[i].granule).toBeGreaterThan(audio[i - 1].granule);
        }
        expect(audio[audio.length - 1].granule).toBe(312 + 300 * 960);
    });

    it("rejects unsupported channel counts", () => {
        expect(() =>
            muxOggOpus([new Uint8Array(4)], { ...opts([960]), channels: 6 }),
        ).toThrow(RangeError);
    });
});
