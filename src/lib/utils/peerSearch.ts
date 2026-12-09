/**
 * Wire protocol and pure helpers for searching another verified device's
 * encrypted-room index over Olm-encrypted to-device messages.
 *
 * SDK-free so it can be unit-tested in isolation.
 */
import type { CompactEntry } from "./indexBlock";

export const PEER_SEARCH_QUERY = "moe.crafty.zam.peer_search.query";
export const PEER_SEARCH_ACK = "moe.crafty.zam.peer_search.ack";
export const PEER_SEARCH_RESULT = "moe.crafty.zam.peer_search.result";

export const MAX_PEER_SEARCH_ROOMS = 200;
export const MAX_PEER_SEARCH_QUERY_LEN = 1000;
export const MAX_PEER_SEARCH_HITS = 200;
export const MAX_PEER_SEARCH_HIT_BODY = 2000;
export const MAX_PEER_SEARCH_CHUNKS = 32;
export const MAX_PEER_SEARCH_CHUNK_BYTES = 32_000;

export interface PeerSearchQuery {
    id: string;
    rooms: string[];
    query: string;
    limit?: number;
}

export interface PeerSearchAck {
    id: string;
}

export interface PeerSearchHit {
    r: string;
    h: number;
    t: number;
    s: string;
    m: string;
    b: string;
    v?: 1;
    l?: 1;
}

export interface PeerSearchResultChunk {
    id: string;
    seq: number;
    total: number;
    complete: boolean;
    hits: PeerSearchHit[];
}

const MAX_ID_LEN = 512;

function isInt(v: unknown): v is number {
    return typeof v === "number" && Number.isInteger(v);
}

function nonEmptyString(v: unknown, maxLen = MAX_ID_LEN): v is string {
    return typeof v === "string" && v.length > 0 && v.length <= maxLen;
}

function isHighSurrogate(code: number): boolean {
    return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
    return code >= 0xdc00 && code <= 0xdfff;
}

const utf8Encoder = new TextEncoder();

function jsonByteLength(value: unknown): number {
    return utf8Encoder.encode(JSON.stringify(value)).byteLength;
}

/**
 * Clip a long message body to a `maxChars`-wide window centered around the
 * earliest case-insensitive match of any highlight term (or the start if none).
 * Avoids splitting UTF-16 surrogate pairs and marks clipped ends with "...".
 */
export function clipHitBody(
    body: string,
    highlights: readonly string[],
    maxChars = MAX_PEER_SEARCH_HIT_BODY,
): string {
    if (maxChars <= 0) return "";
    if (body.length <= maxChars) return body;

    const lower = body.toLowerCase();
    let matchStart = -1;
    let matchLen = 0;
    for (const term of highlights) {
        if (!term) continue;
        const idx = lower.indexOf(term.toLowerCase());
        if (idx !== -1 && (matchStart === -1 || idx < matchStart)) {
            matchStart = idx;
            matchLen = term.length;
        }
    }

    let start = 0;
    if (matchStart !== -1) {
        const center = matchStart + Math.floor(matchLen / 2);
        start = Math.max(0, center - Math.floor(maxChars / 2));
    }
    let end = Math.min(body.length, start + maxChars);
    start = Math.max(0, end - maxChars);

    if (
        start > 0 &&
        isLowSurrogate(body.charCodeAt(start)) &&
        isHighSurrogate(body.charCodeAt(start - 1))
    ) {
        start++;
    }
    if (
        end < body.length &&
        isHighSurrogate(body.charCodeAt(end - 1)) &&
        isLowSurrogate(body.charCodeAt(end))
    ) {
        end--;
    }

    const prefix = start > 0 ? "..." : "";
    const suffix = end < body.length ? "..." : "";
    return `${prefix}${body.slice(start, end)}${suffix}`;
}

export function toPeerSearchHit(
    roomId: string,
    entry: CompactEntry,
    highlights: readonly string[] = [],
): PeerSearchHit {
    const hit: PeerSearchHit = {
        r: roomId,
        h: entry.h,
        t: entry.t,
        s: entry.s,
        m: entry.m,
        b: clipHitBody(entry.b, highlights),
    };
    if (entry.v) hit.v = 1;
    if (entry.l) hit.l = 1;
    return hit;
}

export function hitToCompactEntry(hit: PeerSearchHit): CompactEntry {
    const entry: CompactEntry = {
        h: hit.h,
        t: hit.t,
        s: hit.s,
        m: hit.m,
        b: hit.b,
    };
    if (hit.v) entry.v = 1;
    if (hit.l) entry.l = 1;
    return entry;
}

/**
 * Pack search hits into JSON chunks each at most `maxBytes` UTF-8 bytes.
 * Always produces at least 1 chunk so an empty result still confirms the
 * peer answered.
 */
export function packPeerSearchResults(
    id: string,
    hits: readonly PeerSearchHit[],
    complete: boolean,
    maxBytes = MAX_PEER_SEARCH_CHUNK_BYTES,
): PeerSearchResultChunk[] {
    const capped = hits.slice(0, MAX_PEER_SEARCH_HITS);
    if (capped.length === 0) {
        return [{ id, seq: 0, total: 1, complete, hits: [] }];
    }

    const groups: PeerSearchHit[][] = [];
    let current: PeerSearchHit[] = [];

    const fits = (list: PeerSearchHit[]): boolean =>
        jsonByteLength({
            id,
            seq: MAX_PEER_SEARCH_CHUNKS,
            total: MAX_PEER_SEARCH_CHUNKS,
            complete,
            hits: list,
        }) <= maxBytes;

    for (const hit of capped) {
        const candidate = [...current, hit];
        if (fits(candidate)) {
            current = candidate;
            continue;
        }
        if (current.length > 0) {
            groups.push(current);
            if (groups.length >= MAX_PEER_SEARCH_CHUNKS) {
                current = [];
                break;
            }
            current = [];
        }
        if (fits([hit])) {
            current = [hit];
        } else {
            // Trim body if a single large hit exceeds maxBytes on its own.
            let body = hit.b;
            let trimmed: PeerSearchHit = { ...hit, b: body };
            while (body.length > 0 && !fits([trimmed])) {
                const nextLen = Math.floor(body.length / 2);
                body = clipHitBody(body, [], nextLen);
                if (body.length >= trimmed.b.length) {
                    body = trimmed.b.slice(0, nextLen);
                }
                trimmed = { ...hit, b: body };
            }
            if (fits([trimmed])) {
                current = [trimmed];
            }
        }
    }

    if (current.length > 0 && groups.length < MAX_PEER_SEARCH_CHUNKS) {
        groups.push(current);
    }

    if (groups.length === 0) {
        return [{ id, seq: 0, total: 1, complete, hits: [] }];
    }

    const total = groups.length;
    return groups.map((group, seq) => ({
        id,
        seq,
        total,
        complete,
        hits: group,
    }));
}

export function parsePeerSearchQuery(content: unknown): PeerSearchQuery | null {
    if (!content || typeof content !== "object") return null;
    const c = content as Record<string, unknown>;
    if (!nonEmptyString(c.id)) return null;
    if (
        !Array.isArray(c.rooms) ||
        c.rooms.length === 0 ||
        c.rooms.length > MAX_PEER_SEARCH_ROOMS
    ) {
        return null;
    }
    const rooms: string[] = [];
    for (const r of c.rooms) {
        if (!nonEmptyString(r)) return null;
        rooms.push(r);
    }
    if (
        typeof c.query !== "string" ||
        c.query.trim().length === 0 ||
        c.query.length > MAX_PEER_SEARCH_QUERY_LEN
    ) {
        return null;
    }
    const out: PeerSearchQuery = { id: c.id, rooms, query: c.query };
    if (c.limit !== undefined) {
        if (!isInt(c.limit) || c.limit < 1) return null;
        out.limit = Math.min(c.limit, MAX_PEER_SEARCH_HITS);
    }
    return out;
}

export function parsePeerSearchAck(content: unknown): PeerSearchAck | null {
    if (!content || typeof content !== "object") return null;
    const c = content as Record<string, unknown>;
    if (!nonEmptyString(c.id)) return null;
    return { id: c.id };
}

function parsePeerSearchHit(v: unknown): PeerSearchHit | null {
    if (!v || typeof v !== "object") return null;
    const o = v as Record<string, unknown>;
    if (!nonEmptyString(o.r)) return null;
    if (!isInt(o.h) || o.h < 0 || o.h > 0xffffffff) return null;
    if (typeof o.t !== "number" || !Number.isSafeInteger(o.t) || o.t < 0) {
        return null;
    }
    if (!nonEmptyString(o.s)) return null;
    if (!nonEmptyString(o.m)) return null;
    if (typeof o.b !== "string" || o.b.length > MAX_PEER_SEARCH_HIT_BODY + 16) {
        return null;
    }
    if (o.v !== undefined && o.v !== 1) return null;
    if (o.l !== undefined && o.l !== 1) return null;

    const hit: PeerSearchHit = {
        r: o.r,
        h: o.h,
        t: o.t,
        s: o.s,
        m: o.m,
        b: o.b,
    };
    if (o.v === 1) hit.v = 1;
    if (o.l === 1) hit.l = 1;
    return hit;
}

export function parsePeerSearchResult(
    content: unknown,
): PeerSearchResultChunk | null {
    if (!content || typeof content !== "object") return null;
    const c = content as Record<string, unknown>;
    if (!nonEmptyString(c.id)) return null;
    if (!isInt(c.total) || c.total < 1 || c.total > MAX_PEER_SEARCH_CHUNKS) {
        return null;
    }
    if (!isInt(c.seq) || c.seq < 0 || c.seq >= c.total) return null;
    if (typeof c.complete !== "boolean") return null;
    if (!Array.isArray(c.hits) || c.hits.length > MAX_PEER_SEARCH_HITS) {
        return null;
    }
    const hits: PeerSearchHit[] = [];
    for (const rawHit of c.hits) {
        const hit = parsePeerSearchHit(rawHit);
        if (!hit) return null;
        hits.push(hit);
    }
    return {
        id: c.id,
        seq: c.seq,
        total: c.total,
        complete: c.complete,
        hits,
    };
}

/** Dedupe hits by `(room, hash, ts)`, sort newest-first, and cap at `limit`. */
export function mergePeerSearchHits(
    existing: readonly PeerSearchHit[],
    incoming: readonly PeerSearchHit[],
    limit = MAX_PEER_SEARCH_HITS,
): PeerSearchHit[] {
    const byKey = new Map<string, PeerSearchHit>();
    for (const hit of existing) {
        byKey.set(`${hit.r}|${hit.h}|${hit.t}`, hit);
    }
    for (const hit of incoming) {
        const key = `${hit.r}|${hit.h}|${hit.t}`;
        if (!byKey.has(key)) byKey.set(key, hit);
    }
    return [...byKey.values()].sort((a, b) => b.t - a.t).slice(0, limit);
}
