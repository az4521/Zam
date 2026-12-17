import { describe, it, expect } from "vitest";
import { webcrypto } from "node:crypto";
import { createSha256 } from "./sha256";

function toHex(bytes: Uint8Array): string {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function webcryptoSha256(data: Uint8Array): Promise<string> {
    const buf = await webcrypto.subtle.digest(
        "SHA-256",
        data as Uint8Array<ArrayBuffer>,
    );
    return toHex(new Uint8Array(buf));
}

describe("createSha256", () => {
    it("matches NIST vectors for empty string and 'abc'", () => {
        const empty = createSha256();
        expect(toHex(empty.digest())).toBe(
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        );

        const abc = createSha256();
        abc.update(new TextEncoder().encode("abc"));
        expect(toHex(abc.digest())).toBe(
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
        );
    });

    it("matches webcrypto across boundary lengths and varied chunk splits", async () => {
        const lengths = [1, 7, 55, 56, 63, 64, 65, 119, 120, 128, 200_000];
        const splits = [1, 3, 17, 64, 1000, 65536];

        for (const len of lengths) {
            const payload = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                payload[i] = (i * 31 + 17) & 0xff;
            }
            const expected = await webcryptoSha256(payload);

            // One-shot update
            const single = createSha256();
            single.update(payload);
            expect(toHex(single.digest())).toBe(expected);

            // Chunked updates (skip slow 1-byte split on 200 KiB)
            for (const step of splits) {
                if (len > 10_000 && step < 64) continue;
                const h = createSha256();
                for (let at = 0; at < payload.length; at += step) {
                    h.update(payload.subarray(at, at + step));
                }
                expect(toHex(h.digest())).toBe(expected);
            }
        }
    });

    it("does not mutate input chunks and rejects reuse after digest()", () => {
        const chunk = new Uint8Array([1, 2, 3, 4]);
        const snapshot = chunk.slice();
        const h = createSha256();
        h.update(chunk);
        h.update(new Uint8Array(0));
        h.digest();
        expect(chunk).toEqual(snapshot);
        expect(() => h.update(chunk)).toThrow();
        expect(() => h.digest()).toThrow();
    });
});
