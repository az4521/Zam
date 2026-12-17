/**
 * Incremental FIPS 180-4 SHA-256 in pure TypeScript.
 *
 * Used by streaming encrypted-attachment verification so ciphertext chunks can
 * be hashed as they arrive in O(1) memory instead of retaining the whole file
 * until finish().
 */

// First 32 bits of the fractional parts of the cube roots of the first 64 primes.
const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export interface Sha256Hasher {
    update(chunk: Uint8Array): void;
    digest(): Uint8Array<ArrayBuffer>;
}

/**
 * Create a streaming SHA-256 hasher with constant memory overhead.
 * Reuses a single 64-byte block buffer and 64-word schedule across updates.
 */
export function createSha256(): Sha256Hasher {
    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const block = new Uint8Array(64);
    const view = new DataView(block.buffer);
    const w = new Uint32Array(64);
    let blockLen = 0;
    let totalBytes = 0;
    let finalized = false;

    function compress(src: Uint8Array, offset: number): void {
        for (let i = 0; i < 16; i++) {
            const j = offset + i * 4;
            w[i] =
                ((src[j] << 24) |
                    (src[j + 1] << 16) |
                    (src[j + 2] << 8) |
                    src[j + 3]) >>>
                0;
        }
        for (let i = 16; i < 64; i++) {
            const s0w = w[i - 15];
            const s0 =
                ((s0w >>> 7) | (s0w << 25)) ^
                ((s0w >>> 18) | (s0w << 14)) ^
                (s0w >>> 3);
            const s1w = w[i - 2];
            const s1 =
                ((s1w >>> 17) | (s1w << 15)) ^
                ((s1w >>> 19) | (s1w << 13)) ^
                (s1w >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }

        let a = h0;
        let b = h1;
        let c = h2;
        let d = h3;
        let e = h4;
        let f = h5;
        let g = h6;
        let h = h7;

        for (let i = 0; i < 64; i++) {
            const S1 =
                ((e >>> 6) | (e << 26)) ^
                ((e >>> 11) | (e << 21)) ^
                ((e >>> 25) | (e << 7));
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
            const S0 =
                ((a >>> 2) | (a << 30)) ^
                ((a >>> 13) | (a << 19)) ^
                ((a >>> 22) | (a << 10));
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;

            h = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }

        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
    }

    return {
        update(chunk: Uint8Array): void {
            if (finalized) {
                throw new Error("SHA-256 hasher already finalized");
            }
            const len = chunk.length;
            if (len === 0) return;
            totalBytes += len;
            let offset = 0;

            if (blockLen > 0) {
                const need = 64 - blockLen;
                if (len < need) {
                    block.set(chunk, blockLen);
                    blockLen += len;
                    return;
                }
                block.set(chunk.subarray(0, need), blockLen);
                compress(block, 0);
                blockLen = 0;
                offset = need;
            }

            while (offset + 64 <= len) {
                compress(chunk, offset);
                offset += 64;
            }

            if (offset < len) {
                block.set(chunk.subarray(offset), 0);
                blockLen = len - offset;
            }
        },

        digest(): Uint8Array<ArrayBuffer> {
            if (finalized) {
                throw new Error("SHA-256 hasher already finalized");
            }
            finalized = true;

            // Pad with 0x80, zeros, and 64-bit big-endian bit length.
            block[blockLen++] = 0x80;
            if (blockLen > 56) {
                block.fill(0, blockLen, 64);
                compress(block, 0);
                blockLen = 0;
            }
            block.fill(0, blockLen, 56);

            // Compute total bit length as (hi32, lo32) without 32-bit overflow.
            const hiBits = Math.floor(totalBytes / 0x20000000) >>> 0;
            const loBits = (totalBytes << 3) >>> 0;
            view.setUint32(56, hiBits, false);
            view.setUint32(60, loBits, false);
            compress(block, 0);

            const out = new Uint8Array(32);
            const outView = new DataView(out.buffer);
            outView.setUint32(0, h0, false);
            outView.setUint32(4, h1, false);
            outView.setUint32(8, h2, false);
            outView.setUint32(12, h3, false);
            outView.setUint32(16, h4, false);
            outView.setUint32(20, h5, false);
            outView.setUint32(24, h6, false);
            outView.setUint32(28, h7, false);
            return out;
        },
    };
}
