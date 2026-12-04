/**
 * Per-block trigram Bloom filter over normalized message bodies.
 *
 * Queries with at least one 3-code-unit trigram test all 3 bit positions per
 * trigram; if any bit is 0, the block cannot contain a match and its order-8
 * PPMd body payload can be skipped completely. Queries shorter than 3 chars
 * (e.g. 1-2 char terms or 2-char CJK) produce 0 trigrams and conservatively
 * return true so there are zero false negatives.
 */
import { normalizeForSearch, type ParsedSearchQuery } from "./messageSearch";

const MIN_BLOOM_BYTES = 512;
const MAX_BLOOM_BYTES = 8192;

/**
 * Choose the smallest power-of-two byte size in [512, 8192] that fits at least
 * `Math.ceil(rawBodyChars / 16)` bytes (~0.5 bits per character).
 */
export function bloomByteSize(rawBodyChars: number): number {
    const target = Math.max(MIN_BLOOM_BYTES, Math.ceil(rawBodyChars / 16));
    let size = MIN_BLOOM_BYTES;
    while (size < target && size < MAX_BLOOM_BYTES) {
        size *= 2;
    }
    return size;
}

/** Two independent 32-bit hashes for a 3-code-unit trigram (c0, c1, c2). */
function trigramHashes(c0: number, c1: number, c2: number): [number, number] {
    let h1 = 0x811c9dc5;
    h1 ^= c0;
    h1 = Math.imul(h1, 0x01000193);
    h1 ^= c1;
    h1 = Math.imul(h1, 0x01000193);
    h1 ^= c2;
    h1 = Math.imul(h1, 0x01000193);

    let h2 = (c0 | (c1 << 16)) ^ Math.imul(c2 + 0x9e3779b9, 0x85ebca6b);
    h2 ^= h2 >>> 15;
    h2 = Math.imul(h2, 0xc2b2ae35);
    h2 ^= h2 >>> 13;
    return [h1 >>> 0, (h2 | 1) >>> 0];
}

function addNormalizedText(
    bloom: Uint8Array,
    mask: number,
    norm: string,
): void {
    for (let i = 0; i + 2 < norm.length; i++) {
        const [h1, h2] = trigramHashes(
            norm.charCodeAt(i),
            norm.charCodeAt(i + 1),
            norm.charCodeAt(i + 2),
        );
        for (let k = 0; k < 3; k++) {
            const bit = (h1 + Math.imul(k, h2)) & mask;
            bloom[bit >>> 3] |= 1 << (bit & 7);
        }
    }
}

/** Build a Bloom filter for a block's entries (normalized via `normalizeForSearch`). */
export function buildBlockBloom(entries: readonly { b: string }[]): Uint8Array {
    let totalChars = 0;
    const normalized: string[] = new Array(entries.length);
    for (let i = 0; i < entries.length; i++) {
        const norm = normalizeForSearch(entries[i].b);
        normalized[i] = norm;
        totalChars += norm.length;
    }
    const bytes = new Uint8Array(bloomByteSize(totalChars));
    const mask = (bytes.length << 3) - 1;
    for (let i = 0; i < normalized.length; i++) {
        addNormalizedText(bytes, mask, normalized[i]);
    }
    return bytes;
}

/**
 * Extract `[h1, h2]` pairs for every positive trigram in `parsed.words` and
 * `parsed.phrases`. Sub-3-char words/phrases contribute 0 trigrams.
 */
export function queryTrigramHashes(
    parsed: Pick<ParsedSearchQuery, "words" | "phrases">,
): Uint32Array {
    const terms: string[] = [];
    for (const w of parsed.words) {
        for (const part of normalizeForSearch(w).split(/\s+/)) {
            if (part.length >= 3) terms.push(part);
        }
    }
    for (const p of parsed.phrases) {
        const norm = normalizeForSearch(p);
        if (norm.length >= 3) terms.push(norm);
    }
    let count = 0;
    for (const t of terms) count += t.length - 2;
    if (count === 0) return new Uint32Array(0);
    const out = new Uint32Array(count * 2);
    let pos = 0;
    for (const t of terms) {
        for (let i = 0; i + 2 < t.length; i++) {
            const [h1, h2] = trigramHashes(
                t.charCodeAt(i),
                t.charCodeAt(i + 1),
                t.charCodeAt(i + 2),
            );
            out[pos++] = h1;
            out[pos++] = h2;
        }
    }
    return out;
}

/**
 * True when `bloom` may contain a match for `parsed`, or when pruning cannot
 * safely rule out the block (empty/non-power-of-two filter or < 3-char query).
 */
export function bloomMayMatch(
    bloom: Uint8Array,
    parsed: Pick<ParsedSearchQuery, "words" | "phrases">,
): boolean {
    const len = bloom.length;
    if (len === 0 || (len & (len - 1)) !== 0) return true;
    const trigrams = queryTrigramHashes(parsed);
    if (trigrams.length === 0) return true;
    const mask = (len << 3) - 1;
    for (let i = 0; i < trigrams.length; i += 2) {
        const h1 = trigrams[i];
        const h2 = trigrams[i + 1];
        for (let k = 0; k < 3; k++) {
            const bit = (h1 + Math.imul(k, h2)) & mask;
            if ((bloom[bit >>> 3] & (1 << (bit & 7))) === 0) return false;
        }
    }
    return true;
}
