// Pure helpers for multi-selecting messages (the selection action bar's Copy and
// Delete). No DOM and no SDK: callers gather the event facts, these decide the
// text and which events may be removed.
import { mayRedactEvent } from "./redaction";

/** One selected message as the copied text needs it. */
export interface SelectionCopyEntry {
    /** Origin server timestamp in ms (MatrixEvent.getTs()). */
    ts: number;
    /** Display name of the sender, already resolved. */
    sender: string;
    /** The message text (or the filename for a file without a caption). */
    body: string;
}

/** Local HH:MM for a timestamp, zero-padded. */
export function formatSelectionTime(ts: number): string {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
}

/** `[HH:MM] Sender: body` for one message. */
export function formatSelectionLine(entry: SelectionCopyEntry): string {
    return `[${formatSelectionTime(entry.ts)}] ${entry.sender}: ${entry.body}`;
}

/**
 * The copied text for a selection: one line per message, oldest first. Sorts a
 * copy, so the caller's array is left alone; equal timestamps keep their order.
 */
export function formatSelectedMessages(entries: SelectionCopyEntry[]): string {
    return [...entries]
        .sort((a, b) => a.ts - b.ts)
        .map(formatSelectionLine)
        .join("\n");
}

/** A selected event as the delete check needs it. */
export interface SelectionDeleteCandidate {
    eventId: string;
    /** Sent by the current user. */
    isOwn: boolean;
}

/**
 * Split a selection into the events the user may remove and a count of the
 * rest. Uses the same rule as the single-message Delete: own events always,
 * other people's only with the room's redact power.
 */
export function splitDeletable(
    candidates: SelectionDeleteCandidate[],
    myPowerLevel: number,
    redactLevel: number,
): { deletable: string[]; skipped: number } {
    const deletable: string[] = [];
    let skipped = 0;
    for (const c of candidates) {
        if (
            mayRedactEvent({
                isOwnEvent: c.isOwn,
                myPowerLevel,
                redactLevel,
            })
        ) {
            deletable.push(c.eventId);
        } else {
            skipped++;
        }
    }
    return { deletable, skipped };
}

/**
 * Whether a message can be put into selection mode. Only sent events with a
 * real `$` id: a failed or still-local echo has no shareable identity to copy
 * or act on from the selection bar.
 */
export function canSelectMessage(eventId: string, isFailed: boolean): boolean {
    return eventId.startsWith("$") && !isFailed;
}
