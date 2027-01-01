// Mention badges: extra counters beside the red mention badge, filled by
// plugins (`zam.rooms.addMentionBadge`). An unread loaded live-timeline event
// that mentions the user and matches a badge's predicate is taken out of the
// red mention count and shown on that badge instead. The first matching badge
// wins. Kept free of SDK and Svelte imports so it is unit-testable.

import type { MentionBadgeColor, MentionBadgeEvent } from "../plugins/types";

export type { MentionBadgeColor, MentionBadgeEvent };

/** A badge as a plugin registered it (the subset the counting reads). */
export interface MentionBadgeLabel {
    label: string;
    color: MentionBadgeColor;
}

/** One loaded event, as the counting reads it. */
export interface BadgeCandidate {
    id: string | null;
    sender: string | null;
    ts: number;
    type: string;
    redacted: boolean;
    /** Decrypted content (getContent). */
    content: unknown;
}

/** The colours a badge may use. */
export const MENTION_BADGE_COLORS: readonly MentionBadgeColor[] = [
    "accent",
    "success",
    "warning",
    "muted",
];

export interface CountBadgesOptions {
    /** The user whose mentions are counted (their own messages are skipped). */
    userId: string;
    /** The user's read receipt event id, or null when it is not loaded. */
    readUpToId: string | null;
    /** The receipt's timestamp, used when readUpToId is not among the events. */
    readUpToTs?: number | null;
}

/** A plugin's predicate, wrapped so it never throws and is strictly boolean. */
export type BadgePredicate = (e: BadgeCandidate) => boolean;

/** Turn a plugin's `match()` into a predicate. A throwing match counts as no
 *  match, so a faulty plugin can never break the room list. */
export function badgePredicate(
    match: (event: MentionBadgeEvent) => unknown,
): BadgePredicate {
    return (e) => {
        try {
            return (
                match({
                    content: e.content,
                    sender: e.sender ?? "",
                    ts: e.ts,
                    type: e.type,
                }) === true
            );
        } catch (err) {
            console.error("[zam] rooms.addMentionBadge match() threw", err);
            return false;
        }
    };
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

/**
 * Index of the first event after the read marker. The marker is the receipt's
 * event when it is loaded; otherwise the first event newer than the receipt's
 * timestamp; otherwise everything counts.
 */
function firstUnreadIndex(
    events: BadgeCandidate[],
    opts: CountBadgesOptions,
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
 * Per-badge counts of the unread mentions among `events` (timeline order). An
 * event is counted for the first predicate that matches it, and only if it is
 * after the read marker, not sent by the user, not redacted, not an edit, and
 * mentions the user (m.mentions user_ids or room). Only the events given are
 * inspected, so this is a best-effort count over loaded history.
 *
 * Returns one count per predicate, in the same order.
 */
export function countBadgeMatches(
    events: BadgeCandidate[],
    opts: CountBadgesOptions,
    predicates: readonly BadgePredicate[],
): number[] {
    const counts = predicates.map(() => 0);
    if (predicates.length === 0) return counts;
    for (let i = firstUnreadIndex(events, opts); i < events.length; i++) {
        const e = events[i];
        if (e.redacted || e.sender === opts.userId) continue;
        const content = e.content;
        // An edit re-states its original; count the original only.
        const rel =
            content && typeof content === "object"
                ? (content as Record<string, unknown>)["m.relates_to"]
                : undefined;
        if (
            rel &&
            typeof rel === "object" &&
            (rel as Record<string, unknown>).rel_type === "m.replace"
        )
            continue;
        if (!mentionsUser(content, opts.userId)) continue;
        const k = predicates.findIndex((p) => p(e));
        if (k >= 0) counts[k]++;
    }
    return counts;
}

/**
 * Split a room's mention total into the red count and the badge counts.
 *
 * `highlight` is the room's total mention count (server highlights, or local
 * loud notifications where the server cannot count). Badge events are part of
 * that total, so red = highlight - sum(badges). If the badges exceed the total
 * (the server highlight is 0 or behind while we have seen them locally), the
 * badges still show and red stays 0.
 */
export function splitMentionCounts(
    highlight: number,
    badges: readonly number[],
): { red: number; badges: number[] } {
    const total = Math.max(0, highlight || 0);
    const clamped = badges.map((n) => Math.max(0, n || 0));
    const sum = clamped.reduce((a, b) => a + b, 0);
    return { red: Math.max(0, total - sum), badges: clamped };
}

/** A badge that has a non-zero count, ready to render. */
export interface ShownBadge extends MentionBadgeLabel {
    /** Index into the registered badge list. */
    index: number;
    count: number;
}

/** The badges with a non-zero count, in registration order. */
export function shownBadges(
    counts: readonly number[],
    specs: readonly MentionBadgeLabel[],
): ShownBadge[] {
    const out: ShownBadge[] = [];
    specs.forEach((s, index) => {
        const count = counts[index] ?? 0;
        if (count > 0)
            out.push({ index, count, label: s.label, color: s.color });
    });
    return out;
}

/** Tailwind classes for a badge's background and text colour. */
export function mentionBadgeClass(color: MentionBadgeColor): string {
    switch (color) {
        case "success":
            return "bg-zam-textPositive text-white";
        case "warning":
            return "bg-zam-warning text-black";
        case "muted":
            return "bg-zam-textMuted text-black";
        case "accent":
        default:
            return "bg-zam-accent text-white";
    }
}

/** Sum several per-badge count lists index by index. Missing entries count 0. */
export function sumBadgeCounts(
    lists: readonly (readonly number[])[],
    width: number,
): number[] {
    const out = Array.from({ length: width }, () => 0);
    for (const list of lists)
        for (let i = 0; i < width; i++) out[i] += Math.max(0, list[i] ?? 0);
    return out;
}
