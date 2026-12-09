/**
 * Pure reaction-counting core, extracted from `getReactions` so the dedupe and
 * own-reaction logic can be unit-tested without an SDK `Room`.
 *
 * Each annotation is the flattened form of an `m.reaction` (`m.annotation`)
 * relation: its sender, the reaction key, the event id, its send `status`
 * (truthy only for an unsent local echo), and whether it has been redacted.
 */
import { isPendingSendStatus } from "./pendingSend";

export interface ReactionAnnotation {
    sender: string | null;
    key: string;
    id: string | null;
    /** MatrixEvent.status — truthy while a local echo is still sending/unsent. */
    status: string | null;
    isRedacted: boolean;
}

/** SDK EventStatus.NOT_SENT. A failed echo is cancelled by the caller. */
const NOT_SENT = "not_sent";
/** Statuses whose echo can still be cancelled before it reaches the server. */
const CANCELLABLE_STATUSES = new Set(["queued", "encrypting"]);

/** Longer keys are never real emoji; they are skipped, not rendered. */
const MAX_REACTION_KEY_LENGTH = 256;

export interface ReactionCount {
    key: string;
    count: number;
    isMine: boolean;
    myEventId: string | null;
    /** Deduped non-null senders for this key, first-seen order. */
    reactorIds: string[];
    /**
     * True while the user's reaction on this key is only a local echo (no
     * server-confirmed own row yet). Shown greyed out.
     */
    pending: boolean;
    /**
     * Local echo id of the user's pending reaction when it can still be
     * cancelled (queued or encrypting). Lets a click undo it instantly.
     */
    pendingEventId: string | null;
}

interface GroupState {
    count: number;
    isMine: boolean;
    myEventId: string | null;
    hasConfirmedOwn: boolean;
    hasPendingOwn: boolean;
    cancellableEventId: string | null;
    reactorIds: string[];
}

/**
 * Tally reactions by key.
 *
 * Matrix spec (v1.19 §"Server-side aggregation of `m.annotation`") requires a
 * client to treat multiple annotations from the *same* sender with the *same*
 * key as a SINGLE reaction — duplicates (e.g. re-sent over federation) MUST NOT
 * inflate the count. We enforce that with a `${sender} ${key}` seen-set: only
 * the first annotation from a given sender for a given key increments `count`.
 *
 * Own local echoes: a still-sending own echo counts and marks the reaction as
 * mine (`pending`). A failed (not_sent) own echo is ignored entirely, because
 * the caller cancels it, so it must neither count nor highlight.
 */
export function countReactions(
    annotations: ReactionAnnotation[],
    ownUserId: string | null,
): ReactionCount[] {
    const groups: Map<string, GroupState> = new Map();
    const seen = new Set<string>();

    for (const e of annotations) {
        if (e.isRedacted) continue;
        // Keys come from remote events: a non-string would throw during render
        // and an oversized one is not an emoji, so both are skipped.
        const key: unknown = e.key;
        if (
            typeof key !== "string" ||
            !key ||
            key.length > MAX_REACTION_KEY_LENGTH
        )
            continue;
        if (e.status === NOT_SENT) continue;
        const dedupeKey = `${e.sender} ${key}`;
        const counted = seen.has(dedupeKey);
        seen.add(dedupeKey);
        let group = groups.get(key);
        if (!group) {
            group = {
                count: 0,
                isMine: false,
                myEventId: null,
                hasConfirmedOwn: false,
                hasPendingOwn: false,
                cancellableEventId: null,
                reactorIds: [],
            };
            groups.set(key, group);
        }
        const isOwn = e.sender === ownUserId;
        if (!counted) {
            group.count += 1;
            if (e.sender) group.reactorIds.push(e.sender);
        }
        group.isMine = group.isMine || isOwn;
        if (isOwn && !e.status) {
            group.myEventId = e.id ?? null;
            group.hasConfirmedOwn = true;
        } else if (isOwn && isPendingSendStatus(e.status)) {
            group.hasPendingOwn = true;
            if (CANCELLABLE_STATUSES.has(e.status as string)) {
                group.cancellableEventId = e.id ?? null;
            }
        }
    }

    return Array.from(groups.entries()).map(([key, g]) => {
        const pending = g.isMine && !g.hasConfirmedOwn && g.hasPendingOwn;
        return {
            key,
            count: g.count,
            isMine: g.isMine,
            myEventId: g.myEventId,
            reactorIds: g.reactorIds,
            pending,
            pendingEventId: pending ? g.cancellableEventId : null,
        };
    });
}
