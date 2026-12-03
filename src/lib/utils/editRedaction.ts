/**
 * How much edit history is kept. "full": nothing is redacted after an edit.
 * "latest": earlier versions are redacted after each edit. "hidden": also
 * sends the original as a placeholder first, so it is never visible.
 */
export type EditHistoryMode = "full" | "latest" | "hidden";

export const DEFAULT_EDIT_HISTORY_MODE: EditHistoryMode = "full";

/**
 * Resolve the stored mode. A stored value wins when valid. With nothing
 * stored, a legacy boolean "Hide edit history" that was on maps to "hidden";
 * anything else falls back to the default.
 */
export function parseEditHistoryMode(
    stored: string | null,
    legacyHideEditHistory: string | null,
): EditHistoryMode {
    if (stored === "full" || stored === "latest" || stored === "hidden")
        return stored;
    if (stored === null && legacyHideEditHistory === "true") return "hidden";
    return DEFAULT_EDIT_HISTORY_MODE;
}

/** One m.replace edit considered for redaction. */
export interface EditRedactionCandidate {
    id: string;
    sender: string | null | undefined;
    redacted: boolean;
}

/**
 * Which edits of a message to redact. Only edits sent by the ORIGINAL
 * message's sender count (edits from anyone else are invalid per spec and
 * ignored), and never the edit being kept (`exceptId`) or one already
 * redacted. Order is preserved so redactions run in the order given.
 */
export function editIdsToRedact(
    edits: Iterable<EditRedactionCandidate>,
    originalSender: string,
    exceptId?: string,
): string[] {
    const ids: string[] = [];
    for (const edit of edits) {
        if (edit.id === exceptId) continue;
        if (edit.sender !== originalSender) continue;
        if (edit.redacted) continue;
        ids.push(edit.id);
    }
    return ids;
}
