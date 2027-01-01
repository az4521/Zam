import type { MatrixEvent } from "matrix-js-sdk";

/**
 * An event's relation as it was first sent. For an encrypted event it can be
 * on the wrapper (where the SDK reads it), inside the ciphertext, or both,
 * depending on the sender, so both are read. Never the edited content, which
 * loses it.
 */
export function originalRelation(event: MatrixEvent) {
    return event.getRelation() ?? event.getOriginalContent()?.["m.relates_to"];
}
