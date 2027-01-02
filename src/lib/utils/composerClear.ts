/**
 * What is left of the STORED draft of a room once a send lands?
 *
 * Sent text is not a draft of the room it went to, so the sent part has to go
 * — otherwise a room the user switched away from re-offers a caption it has
 * already posted, and Enter posts it twice.
 *
 * But the stored draft is only ours to change while it still starts with the
 * text we sent. The composer stays editable while a request is in flight (a
 * scheduled message, an edit by `s/old/new/`, the room of a new DM), and leaving
 * the room meanwhile persists whatever the user has typed by then. Dropping that
 * because the request finally resolved destroys a sentence that was never sent,
 * with no undo.
 *
 * Returns:
 * - `null`: leave the stored draft alone. There is no entry, or the entry is
 *   not ours (the user rewrote or edited inside the sent text), or nothing was
 *   sent (`textAtSend` is empty and the draft is not).
 * - `""`: the entry is exactly the text we sent, so the caller deletes it.
 * - otherwise: the text the user typed after the sent prefix, with leading
 *   whitespace and newlines trimmed. The caller stores that as the draft.
 *
 * Matching is verbatim, the same as the visible composer: case, interior
 * characters and trailing whitespace are compared exactly. Only a leading
 * prefix that is byte-identical to the sent text counts. A stored entry that
 * merely differs (for example "yo" against a sent "hi") is the user's edit and
 * stays untouched.
 *
 * A stale entry left behind by a `null` here is harmless: the composer is
 * already visibly clear, so the next room switch runs the draft effect's
 * cleanup with blank text, and setDraft treats a blank draft as "no draft".
 */
export function storedDraftAfterSend(input: {
    storedText: string | null;
    textAtSend: string;
}): string | null {
    const { storedText, textAtSend } = input;
    if (storedText === null) return null;
    if (storedText === textAtSend) return "";
    if (textAtSend === "" || !storedText.startsWith(textAtSend)) return null;
    return storedText.slice(textAtSend.length).replace(/^\s+/, "");
}

/**
 * What should the visible composer hold once a send lands?
 *
 * The "sent" moment can be a request completing, possibly seconds after Send,
 * and the composer stays editable the whole time. Clearing unconditionally at
 * that point destroyed whatever the user had done since, so the result protects
 * work the clear does not own:
 *
 * - **Room:** the composer is shared across rooms (this component stays
 *   mounted), so after a room switch it is showing the NEW room's restored
 *   draft. Anything it holds is not the text we sent, so it is left alone.
 * - **Text:** if the text still starts with what the send captured, the user
 *   may have typed after it while the request was in flight. Only that
 *   sent prefix is removed, and the remainder is kept as the composer's text.
 *   If the text is identical, the composer is simply cleared. If the caption
 *   itself was edited (the sent text is not a prefix any more), the text is
 *   left untouched.
 *
 * Compared verbatim, not trimmed: the send used the raw composer text, and a
 * whitespace-only edit is still an edit. Leading whitespace of the remainder
 * is trimmed so the typed sentence starts cleanly where the caption ended.
 *
 * Note this governs only the VISIBLE composer. The room's stored draft is
 * handled separately by storedDraftAfterSend. Do NOT make either change
 * unconditional — an earlier revision cleared unconditionally, and a caption
 * commit landing after the user typed on destroyed the longer sentence they
 * had already typed or persisted.
 *
 * Returns `null` to leave the composer alone, otherwise the new composer text
 * (`""` for a full clear).
 */
export function composerTextAfterSend(input: {
    currentRoomId: string;
    targetRoomId: string;
    currentText: string;
    textAtSend: string;
}): string | null {
    if (input.currentRoomId !== input.targetRoomId) return null;
    if (input.currentText === input.textAtSend) return "";
    // An empty capture cannot be told apart from "nothing sent", so it must not
    // be treated as a prefix of everything the user types.
    if (
        input.textAtSend === "" ||
        !input.currentText.startsWith(input.textAtSend)
    )
        return null;
    return input.currentText.slice(input.textAtSend.length).replace(/^\s+/, "");
}
