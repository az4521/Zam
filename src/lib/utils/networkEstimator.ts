// How fast each server has been, worked out from transfers the app made anyway.
// Nothing here probes the network. The caller passes the time in, so every rule
// can be tested.

export type TransferDirection = "down" | "up";

/** One finished body. Its `url` may carry a #fragment that tells byte ranges
 *  of one file apart. */
export interface TransferSample {
    bytes: number;
    /** From the start of the request to its first byte. */
    firstByteMs: number;
    /** From the first byte to the last. */
    bodyMs: number;
}

export interface NetworkEstimate {
    /** Bits per second. Null: only the latency is known so far. */
    bps: number | null;
    firstByteMs: number;
    /** 0 to 1: grows over the first three samples, fades with age. */
    confidence: number;
    /** Since the last accepted sample. */
    ageMs: number;
}

/** A faster first byte came from the browser's cache. */
const MIN_FIRST_BYTE_MS = 5;
/** A smaller body says nothing about the rate. */
const MIN_BYTES = 64 * 1024;
const MIN_BODY_MS = 20;
const MIN_BPS = 100_000;
const MAX_BPS = 50_000_000;
const HALF_LIFE_MS = 300_000;
const MAX_AGE_MS = 1_800_000;
const SEEN_MAX = 500;
/** hls.js itself assumes 500 kbps, which opens every video at the blurriest
 *  rendition. */
const HLS_DEFAULT_BPS = 2_000_000;

interface Entry {
    firstByteMs: number;
    /** Two averages of the rate. The lower one counts: a drop shows at once, a
     *  rise has to last. */
    fast: number;
    slow: number;
    /** Samples that carried a rate. */
    count: number;
    at: number;
}

function parseUrl(url: string): URL | null {
    try {
        return new URL(url);
    } catch {
        return null;
    }
}

const isAmount = (n: number) => Number.isFinite(n) && n >= 0;

export class NetworkEstimator {
    private entries = new Map<string, Entry>();
    /** What was loaded before, oldest first. Loaded again it may come from the
     *  cache, even after a slow first byte (an uncached redirect). */
    private seen = new Set<string>();

    record(
        url: string,
        dir: TransferDirection,
        s: TransferSample,
        now: number,
    ): void {
        const u = parseUrl(url);
        if (!u) return;
        if (![s.bytes, s.firstByteMs, s.bodyMs].every(isAmount)) return;
        // Without the query: some servers add a new session id every time.
        const resource = u.origin + u.pathname + u.hash;
        if (this.seen.has(resource)) return;
        this.seen.add(resource);
        if (this.seen.size > SEEN_MAX)
            this.seen.delete(this.seen.values().next().value!);
        if (s.firstByteMs < MIN_FIRST_BYTE_MS) return;

        const key = `${dir} ${u.origin}`;
        let entry = this.entries.get(key);
        if (entry) {
            entry.firstByteMs = entry.firstByteMs * 0.7 + s.firstByteMs * 0.3;
            entry.at = now;
        } else {
            entry = {
                firstByteMs: s.firstByteMs,
                fast: 0,
                slow: 0,
                count: 0,
                at: now,
            };
            this.entries.set(key, entry);
        }

        if (s.bytes < MIN_BYTES) return;
        const measured = (s.bytes * 8000) / Math.max(s.bodyMs, MIN_BODY_MS);
        const rate = Math.min(MAX_BPS, Math.max(MIN_BPS, measured));
        const first = entry.count === 0;
        entry.fast = first ? rate : entry.fast * 0.5 + rate * 0.5;
        entry.slow = first ? rate : entry.slow * 0.8 + rate * 0.2;
        entry.count++;
    }

    /** What is known about the server of `url`, or null. */
    get(
        url: string,
        dir: TransferDirection,
        now: number,
    ): NetworkEstimate | null {
        const origin = parseUrl(url)?.origin;
        const entry = this.entries.get(`${dir} ${origin}`);
        if (!entry) return null;
        const ageMs = now - entry.at;
        if (ageMs > MAX_AGE_MS) return null;
        return {
            bps: entry.count > 0 ? Math.min(entry.fast, entry.slow) : null,
            firstByteMs: entry.firstByteMs,
            confidence:
                Math.min(1, entry.count / 3) * 0.5 ** (ageMs / HALF_LIFE_MS),
            ageMs,
        };
    }

    reset(): void {
        this.entries.clear();
        this.seen.clear();
    }
}

/** The bandwidth a video player should assume before it has measured any. A rate
 *  above the default counts only as far as it is certain: opening too sharp
 *  stalls, opening too blurry does not. */
export function hlsStartBandwidth(e: NetworkEstimate | null): number {
    const bps = e?.bps ?? null;
    if (e === null || bps === null) return HLS_DEFAULT_BPS;
    if (bps <= HLS_DEFAULT_BPS) return bps;
    return HLS_DEFAULT_BPS + (bps - HLS_DEFAULT_BPS) * e.confidence;
}
