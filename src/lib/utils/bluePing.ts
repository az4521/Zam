// Blue pings: a second kind of mention for messages that widgets and other
// clients tag with a top-level `moe.crafty.matrix.blue_ping: true`. Such a
// message still carries normal `m.mentions`, so every client pings for it, but
// Zam counts it on its own blue badge instead of the red mention badge.
// Kept free of SDK imports so it is unit-testable.

export const BLUE_PING_KEY = "moe.crafty.matrix.blue_ping";

/** Whether a message's (decrypted) content is a blue ping. */
export function isBluePing(content: unknown): boolean {
    if (!content || typeof content !== "object") return false;
    return (content as Record<string, unknown>)[BLUE_PING_KEY] === true;
}

/** Whether the content's m.mentions pings this user (by user id or @room). */
export function mentionsUser(content: unknown, userId: string): boolean {
    if (!content || typeof content !== "object") return false;
    const mentions = (content as Record<string, unknown>)["m.mentions"];
    if (!mentions || typeof mentions !== "object") return false;
    const m = mentions as Record<string, unknown>;
    if (m.room === true) return true;
    return Array.isArray(m.user_ids) && m.user_ids.includes(userId);
}

/** The fields of a timeline event the blue ping count reads. */
export interface BluePingCandidate {
    id: string | null;
    sender: string | null;
    ts: number;
    redacted: boolean;
    /** Decrypted content (getContent). */
    content: unknown;
}

export interface CountBluePingsOptions {
    /** The user whose blue pings are counted (their own messages are skipped). */
    userId: string;
    /** The user's read receipt event id, or null when it is not loaded. */
    readUpToId: string | null;
    /** The receipt's timestamp, used when readUpToId is not among the events. */
    readUpToTs?: number | null;
}

/**
 * Index of the first event after the read marker. The marker is the receipt's
 * event when it is loaded; otherwise the first event newer than the receipt's
 * timestamp; otherwise everything counts.
 */
function firstUnreadIndex(
    events: BluePingCandidate[],
    opts: CountBluePingsOptions,
): number {
    if (opts.readUpToId) {
        const at = events.findIndex((e) => e.id === opts.readUpToId);
        if (at >= 0) return at + 1;
    }
    if (typeof opts.readUpToTs === "number") {
        const ts = opts.readUpToTs;
        const at = events.findIndex((e) => e.ts > ts);
        return at >= 0 ? at : events.length;
    }
    return 0;
}

/**
 * Blue pings among `events` (timeline order) that are unread for `opts.userId`:
 * after the read marker, not sent by the user, not redacted, not edits, and
 * mentioning the user (m.mentions user_ids or room). Only the events given are
 * inspected, so this is a best-effort count over loaded history.
 */
export function countUnreadBluePings(
    events: BluePingCandidate[],
    opts: CountBluePingsOptions,
): number {
    let count = 0;
    for (let i = firstUnreadIndex(events, opts); i < events.length; i++) {
        const e = events[i];
        if (e.redacted || e.sender === opts.userId) continue;
        const content = e.content;
        if (!isBluePing(content)) continue;
        // An edit re-states its original; count the original only.
        const rel = (content as Record<string, unknown>)["m.relates_to"];
        if (
            rel &&
            typeof rel === "object" &&
            (rel as Record<string, unknown>).rel_type === "m.replace"
        )
            continue;
        if (!mentionsUser(content, opts.userId)) continue;
        count++;
    }
    return count;
}

/**
 * Split a room's mention total into red and blue badge counts.
 *
 * `highlight` is the room's total mention count (server highlights, or local
 * loud notifications where the server cannot count). Blue pings are part of
 * that total, so red = highlight - blue. If blue exceeds the total (the server
 * highlight is 0 or behind while we have seen blue pings locally), the blue
 * count still shows and the red count stays 0, so the total becomes the blue
 * count. A room with only blue pings shows only the blue badge.
 */
export function splitMentionCounts(
    highlight: number,
    blue: number,
): { red: number; blue: number } {
    const total = Math.max(0, highlight || 0);
    const b = Math.max(0, blue || 0);
    return { red: Math.max(0, total - b), blue: b };
}
