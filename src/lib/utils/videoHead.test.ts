import { describe, expect, it } from "vitest";
import { VIDEO_HEAD_MAX, videoHeadBytes, videoHeadMime } from "./videoHead";

const KB = 1024;

/** A box header: 32-bit size and type, or a 64-bit size when `wide`. */
function header(type: string, size: number, wide = false): Uint8Array {
    const out = new Uint8Array(wide ? 16 : 8);
    const view = new DataView(out.buffer);
    view.setUint32(0, wide ? 1 : size);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    if (wide) view.setBigUint64(8, BigInt(size));
    return out;
}

/** The start of a file: each box in full, except that the last one is only its
 *  header. */
function file(...boxes: [type: string, size: number, wide?: boolean][]) {
    const parts = boxes.map(([type, size, wide], i) => {
        const h = header(type, size, wide);
        if (i === boxes.length - 1) return h;
        const full = new Uint8Array(size);
        full.set(h);
        return full;
    });
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
        out.set(p, at);
        at += p.length;
    }
    return out;
}

describe("videoHeadBytes", () => {
    it("asks for the index and the start of the media after it", () => {
        expect(videoHeadBytes(file(["ftyp", 32], ["moov", 1000]))).toBe(
            1032 + 512 * KB,
        );
    });

    it("gives up when the media comes before the index", () => {
        for (const media of ["mdat", "moof"]) {
            expect(
                videoHeadBytes(file(["ftyp", 32], ["free", 8], [media, 9000])),
            ).toBeNull();
        }
    });

    it("asks for the next box header when it is not held yet", () => {
        const head = file(["ftyp", 32], ["moov", 1000]);
        expect(videoHeadBytes(head.subarray(0, 32))).toBe(48);
        expect(videoHeadBytes(head.subarray(0, 39))).toBe(48);
        expect(videoHeadBytes(new Uint8Array())).toBe(16);
    });

    it("waits for the whole header of a box with a 64-bit size", () => {
        const head = file(["ftyp", 32], ["moov", 5000, true]);
        expect(videoHeadBytes(head.subarray(0, 40))).toBe(48);
        expect(videoHeadBytes(head)).toBe(5032 + 512 * KB);
    });

    it("never asks for more than the maximum", () => {
        const moov = VIDEO_HEAD_MAX - 32 - 100;
        expect(videoHeadBytes(file(["ftyp", 32], ["moov", moov]))).toBe(
            VIDEO_HEAD_MAX,
        );
        expect(
            videoHeadBytes(file(["ftyp", 32], ["moov", 3 * KB * KB])),
        ).toBeNull();
        // The next header would be past the maximum.
        expect(
            videoHeadBytes(file(["ftyp", 32], ["free", 3 * KB * KB])),
        ).toBeNull();
    });

    it("gives up on a box that runs to the end of the file", () => {
        expect(videoHeadBytes(file(["ftyp", 32], ["moov", 0]))).toBeNull();
        expect(videoHeadBytes(file(["ftyp", 32], ["free", 0]))).toBeNull();
    });

    it("takes a fixed start of a WebM file", () => {
        const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0]);
        expect(videoHeadBytes(webm)).toBe(1024 * KB);
        expect(videoHeadMime(webm)).toBe("video/webm");
        expect(videoHeadMime(file(["ftyp", 32]))).toBe("video/mp4");
    });

    it("gives up on what is not a video file", () => {
        const html = new TextEncoder().encode("<!DOCTYPE html><html>");
        expect(videoHeadBytes(html)).toBeNull();
        expect(videoHeadBytes(file(["ftyp", 4]))).toBeNull();
        expect(videoHeadBytes(file(["ftyp", 32], ["moov", 4]))).toBeNull();
        expect(
            videoHeadBytes(file(["ftyp", 32], ["moov", 12, true])),
        ).toBeNull();
    });
});
