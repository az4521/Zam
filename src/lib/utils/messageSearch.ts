export interface SnippetSegment {
    text: string;
    highlight: boolean;
}

/** Escape a string for literal use inside a RegExp. */
function escapeRegExp(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Split a plain-text message body into segments, marking the substrings that
 * match any of the server's highlight terms (case-insensitively). Bodies
 * longer than `maxLength` are clipped to a window around the first match
 * (or the start, if nothing matches), with "…" marking the cut ends.
 *
 * The output is plain text meant to be rendered segment-by-segment — the
 * body must never go through {@html}.
 */
export function buildSnippetSegments(
    body: string,
    highlights: string[],
    maxLength = 200,
): SnippetSegment[] {
    if (!body) return [];

    const terms = highlights.filter((t) => t.length > 0);
    const pattern = terms.length
        ? new RegExp(terms.map(escapeRegExp).join("|"), "gi")
        : null;

    // Clip long bodies to a window centred on the first match.
    let clipped = body;
    let clippedStart = false;
    let clippedEnd = false;
    if (body.length > maxLength) {
        const firstMatch = pattern ? pattern.exec(body) : null;
        const matchStart = firstMatch?.index ?? 0;
        let start = Math.max(0, matchStart - Math.floor(maxLength / 2));
        const end = Math.min(body.length, start + maxLength);
        start = Math.max(0, end - maxLength);
        clipped = body.slice(start, end);
        clippedStart = start > 0;
        clippedEnd = end < body.length;
    }

    const segments: SnippetSegment[] = [];
    if (clippedStart) segments.push({ text: "…", highlight: false });
    if (!pattern) {
        segments.push({ text: clipped, highlight: false });
    } else {
        pattern.lastIndex = 0;
        let cursor = 0;
        for (const match of clipped.matchAll(pattern)) {
            if (match.index > cursor) {
                segments.push({
                    text: clipped.slice(cursor, match.index),
                    highlight: false,
                });
            }
            segments.push({ text: match[0], highlight: true });
            cursor = match.index + match[0].length;
        }
        if (cursor < clipped.length) {
            segments.push({ text: clipped.slice(cursor), highlight: false });
        }
    }
    if (clippedEnd) segments.push({ text: "…", highlight: false });
    return segments;
}

/**
 * True when an error from the search endpoint means the homeserver does not
 * implement /search at all (spec: M_UNRECOGNIZED) — callers hide the feature
 * instead of surfacing an error.
 */
export function isSearchUnsupportedError(err: unknown): boolean {
    return (
        typeof err === "object" &&
        err !== null &&
        (err as { errcode?: unknown }).errcode === "M_UNRECOGNIZED"
    );
}

/** Case- and accent-insensitive form for matching. */
export function normalizeForSearch(s: string): string {
    return s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
}

/** True when a plain-text body contains an http(s) URL. */
export function hasPlainLink(body: string): boolean {
    return /https?:\/\/\S+/i.test(body);
}

/** True when an HTML formatted_body contains an `<a href="http(s)://...">` link. */
export function hasHtmlLink(formattedBody: unknown): boolean {
    return (
        typeof formattedBody === "string" &&
        /\bhref\s*=\s*["']https?:\/\/[^"'\s>]+["']/i.test(formattedBody)
    );
}

/**
 * Parse a `YYYY`, `YYYY-MM`, or `YYYY-MM-DD` date string into local midnight
 * epoch ms, rejecting invalid calendar dates like `2026-02-31`.
 */
export function parseDateBound(raw: string): number | null {
    const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(raw.trim());
    if (!m) return null;
    const year = Number(m[1]);
    const month = m[2] !== undefined ? Number(m[2]) : 1;
    const day = m[3] !== undefined ? Number(m[3]) : 1;
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const dt = new Date(year, month - 1, day, 0, 0, 0, 0);
    if (
        dt.getFullYear() !== year ||
        dt.getMonth() !== month - 1 ||
        dt.getDate() !== day
    ) {
        return null;
    }
    return dt.getTime();
}

export type HasFilter = "image" | "video" | "file" | "audio" | "voice" | "link";

const HAS_VALUES: readonly HasFilter[] = [
    "image",
    "video",
    "file",
    "audio",
    "voice",
    "link",
];

export interface ParsedSearchQuery {
    /** Free-text search term with operators stripped, trimmed. */
    term: string;
    /** Positive unquoted free-text tokens. */
    words: string[];
    /** Quoted exact phrases (positive, unquoted text). */
    phrases: string[];
    /** Negated words or quoted phrases (`-word`, `-"phrase"`). */
    exclude: string[];
    /** Raw values from `from:` operators (deduped, order preserved). May be a
     *  full mxid or a partial — partials are matched client-side only. */
    senders: string[];
    /** `has:` content kinds (deduped, order preserved). */
    has: HasFilter[];
    /** Room filters from `in:` operators (deduped, order preserved). */
    rooms: string[];
    /** Inclusive lower timestamp bound from `after:` (tightest max if repeated). */
    afterTs?: number;
    /** Exclusive upper timestamp bound from `before:` (tightest min if repeated). */
    beforeTs?: number;
}

/** True for a fully-qualified `@localpart:server` mxid (safe to send as a
 *  server-side `senders` filter; partials would never match server-side). */
export function isFullMxid(s: string): boolean {
    return /^@[^:\s]+:[^:\s]+$/.test(s);
}

function pushUnique(list: string[], value: string): void {
    if (!list.includes(value)) list.push(value);
}

/**
 * Scan raw search input into positive words/phrases, exclusions (`-word`,
 * `-"phrase"`), and `from:`, `has:`, `before:`, `after:`, `in:` operators.
 * Uses a character scanner (no regex lookbehind for iOS/older WebView safety).
 */
export function parseSearchQuery(input: string): ParsedSearchQuery {
    const words: string[] = [];
    const phrases: string[] = [];
    const exclude: string[] = [];
    const senders: string[] = [];
    const has: HasFilter[] = [];
    const rooms: string[] = [];
    let afterTs: number | undefined;
    let beforeTs: number | undefined;

    let i = 0;
    const len = input.length;
    while (i < len) {
        while (i < len && /\s/.test(input[i])) i++;
        if (i >= len) break;

        // Negated quoted phrase: -"some phrase"
        if (input[i] === "-" && input[i + 1] === '"') {
            i += 2;
            const start = i;
            while (i < len && input[i] !== '"') i++;
            const phrase = input.slice(start, i).trim();
            if (i < len && input[i] === '"') i++;
            if (phrase) pushUnique(exclude, phrase);
            continue;
        }

        // Positive quoted phrase: "some phrase"
        if (input[i] === '"') {
            i++;
            const start = i;
            while (i < len && input[i] !== '"') i++;
            const phrase = input.slice(start, i).trim();
            if (i < len && input[i] === '"') i++;
            if (phrase) pushUnique(phrases, phrase);
            continue;
        }

        // Unquoted whitespace-delimited token.
        const start = i;
        while (i < len && !/\s/.test(input[i])) i++;
        const token = input.slice(start, i);

        // Negated single term: -word (keep a bare "-" as free text).
        if (token.startsWith("-") && token.length > 1) {
            pushUnique(exclude, token.slice(1));
            continue;
        }

        const m = /^(from|has|before|after|in):(.*)$/i.exec(token);
        if (!m) {
            words.push(token);
            continue;
        }
        const key = m[1].toLowerCase();
        const value = m[2];
        if (key === "from") {
            if (value) pushUnique(senders, value);
            continue;
        }
        if (key === "in") {
            if (value) pushUnique(rooms, value);
            continue;
        }
        if (key === "has") {
            if (!value) continue;
            const v = value.toLowerCase() as HasFilter;
            if (HAS_VALUES.includes(v)) {
                if (!has.includes(v)) has.push(v);
            } else {
                // Keep unrecognized has: values (e.g. has:sticker) as free text.
                words.push(token);
            }
            continue;
        }
        // before: / after:
        if (!value) continue;
        const bound = parseDateBound(value);
        if (bound === null) {
            words.push(token);
            continue;
        }
        if (key === "after") {
            afterTs = afterTs === undefined ? bound : Math.max(afterTs, bound);
        } else {
            beforeTs =
                beforeTs === undefined ? bound : Math.min(beforeTs, bound);
        }
    }

    const parsed: ParsedSearchQuery = {
        term: [...words, ...phrases].join(" ").trim(),
        words,
        phrases,
        exclude,
        senders,
        has,
        rooms,
    };
    if (afterTs !== undefined) parsed.afterTs = afterTs;
    if (beforeTs !== undefined) parsed.beforeTs = beforeTs;
    return parsed;
}

/** True when a parsed query has no text, exclusions, or filter operators. */
export function isQueryEmpty(parsed: ParsedSearchQuery): boolean {
    return (
        parsed.term === "" &&
        parsed.words.length === 0 &&
        parsed.phrases.length === 0 &&
        parsed.exclude.length === 0 &&
        parsed.senders.length === 0 &&
        parsed.has.length === 0 &&
        parsed.rooms.length === 0 &&
        parsed.afterTs === undefined &&
        parsed.beforeTs === undefined
    );
}

/** Positive terms to highlight in search snippets (phrases + free words). */
export function searchHighlightTerms(parsed: ParsedSearchQuery): string[] {
    const out: string[] = [];
    for (const p of parsed.phrases) pushUnique(out, p);
    for (const w of parsed.words) pushUnique(out, w);
    return out;
}

export interface ServerSearchFilter {
    rooms?: string[];
    senders?: string[];
    contains_url?: boolean;
}

/** Map a parsed query to the subset the homeserver `/search` filter can honor:
 *  rooms (when scoped; omitted for global search), full-mxid senders, and
 *  `contains_url` for voice messages. Everything else is refined client-side. */
export function buildServerSearchFilter(
    roomScope: string | string[] | null,
    parsed: ParsedSearchQuery,
): ServerSearchFilter {
    const filter: ServerSearchFilter = {};
    if (typeof roomScope === "string") {
        filter.rooms = [roomScope];
    } else if (Array.isArray(roomScope) && roomScope.length > 0) {
        filter.rooms = roomScope;
    }
    const fullSenders = parsed.senders.filter(isFullMxid);
    if (fullSenders.length) filter.senders = fullSenders;
    if (parsed.has.includes("voice")) filter.contains_url = true;
    return filter;
}

export interface SearchEventMeta {
    sender: string;
    msgtype: string;
    body: string;
    isVoice: boolean;
    /** msgtypes of a gallery's items (MSC4274); empty or absent otherwise. */
    itemtypes?: string[];
    /** Event timestamp in ms since epoch (used for before:/after: refinement). */
    ts?: number;
    /** True when the message had an HTML `<a href="http...">` link. */
    hasLink?: boolean;
}

function hasMatch(h: HasFilter, meta: SearchEventMeta): boolean {
    const inGallery = (msgtype: string) =>
        meta.itemtypes?.includes(msgtype) ?? false;
    switch (h) {
        case "image":
            return meta.msgtype === "m.image" || inGallery("m.image");
        case "video":
            return meta.msgtype === "m.video" || inGallery("m.video");
        case "file":
            return meta.msgtype === "m.file" || inGallery("m.file");
        case "audio":
            return (
                (meta.msgtype === "m.audio" || inGallery("m.audio")) &&
                !meta.isVoice
            );
        case "voice":
            return meta.isVoice;
        case "link":
            return !!meta.hasLink || hasPlainLink(meta.body);
    }
}

/** Client-side refinement: does this event satisfy every operator group?
 *  Values within an operator are OR'd; operators are AND'd. */
export function matchesParsedQuery(
    meta: SearchEventMeta,
    parsed: ParsedSearchQuery,
): boolean {
    if (meta.ts !== undefined) {
        if (parsed.afterTs !== undefined && meta.ts < parsed.afterTs) {
            return false;
        }
        if (parsed.beforeTs !== undefined && meta.ts >= parsed.beforeTs) {
            return false;
        }
    }
    const sendersOk =
        parsed.senders.length === 0 ||
        parsed.senders.some((s) =>
            isFullMxid(s)
                ? meta.sender === s
                : meta.sender.toLowerCase().includes(s.toLowerCase()),
        );
    if (!sendersOk) return false;
    const hasOk =
        parsed.has.length === 0 || parsed.has.some((h) => hasMatch(h, meta));
    if (!hasOk) return false;
    if (parsed.phrases.length > 0 || parsed.exclude.length > 0) {
        const norm = normalizeForSearch(meta.body);
        for (const p of parsed.phrases) {
            if (!norm.includes(normalizeForSearch(p))) return false;
        }
        for (const ex of parsed.exclude) {
            if (norm.includes(normalizeForSearch(ex))) return false;
        }
    }
    return true;
}

/** Whether the query has operators the server can't fully honor, so the
 *  returned page must be filtered client-side (has: precision, links, partial
 *  senders, phrases, exclusions, date bounds). */
export function parsedQueryNeedsClientRefine(
    parsed: ParsedSearchQuery,
): boolean {
    if (parsed.has.length > 0) return true;
    if (parsed.phrases.length > 0 || parsed.exclude.length > 0) return true;
    if (parsed.afterTs !== undefined || parsed.beforeTs !== undefined) {
        return true;
    }
    return parsed.senders.some((s) => !isFullMxid(s));
}

/** One search hit, as foldEditHits reads it. */
export interface SearchHitInput {
    id: string;
    roomId: string;
    content: Record<string, unknown>;
    /** `m.relates_to`, read from wherever the event carries it (an encrypted
     *  edit keeps it outside the ciphertext). */
    relatesTo?: { rel_type?: unknown; event_id?: unknown } | null;
}

/** A hit as the results list shows it. */
export interface FoldedSearchHit {
    /** Index of the hit this row came from. */
    index: number;
    /** The message to jump to: the edited message, for an edit. */
    jumpId: string;
    /** The text to show: an edit's new text, without the "* " fallback. */
    body: string;
}

/**
 * Edits are separate events, so search returns them as hits of their own:
 * "* new text", whose id the timeline never draws a row for, so a jump to it
 * went nowhere. Each edit stands in for the message it changed instead, with
 * its new text, and a message appears once however many of its versions
 * matched: the first hit for it in the given order (newest first) wins.
 * Hits without a string body are dropped.
 */
export function foldEditHits(hits: SearchHitInput[]): FoldedSearchHit[] {
    const out: FoldedSearchHit[] = [];
    const seen = new Set<string>();
    hits.forEach((hit, index) => {
        let jumpId = hit.id;
        let body = hit.content.body;
        const rel = hit.relatesTo;
        if (
            rel?.rel_type === "m.replace" &&
            typeof rel.event_id === "string" &&
            rel.event_id
        ) {
            jumpId = rel.event_id;
            const next = hit.content["m.new_content"] as
                Record<string, unknown> | undefined;
            body =
                typeof next?.body === "string"
                    ? next.body
                    : typeof body === "string"
                      ? body.replace(/^\* /, "")
                      : body;
        }
        if (typeof body !== "string") return;
        const key = `${hit.roomId}|${jumpId}`;
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ index, jumpId, body });
    });
    return out;
}
