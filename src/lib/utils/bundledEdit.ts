// Bundled edits (MSC3925): the server sends the newest edit of a message in
// unsigned["m.relations"]["m.replace"], and matrix-js-sdk's event mapper makes
// it the message's replacement. The SDK keeps the message's edits in a
// Relations collection that picks the replacement from the edits it holds,
// and it does not hold the bundled edit. So the first later relation update
// (an older edit arriving, a redaction) recomputes from its own edits, finds
// none that are newer than the bundle's timestamp, and clears the bundled
// replacement. Feeding the bundled edit into the collection keeps it in the
// running for the replacement.
//
// The mapper also applies the bundle when it maps an event the room already
// has, even if the room holds a newer edit: a cached or slow response then puts
// an old edit back. The collection does not re-check, as it knows that edit.

import type { MatrixEvent } from "matrix-js-sdk";

/** The minimal Relations container surface this needs. */
export interface EditRelations {
    aggregateChildEvent(event: MatrixEvent): unknown;
    getChildEventsForEvent(
        eventId: string,
        relationType: string,
        eventType: string,
    ): { getRelations(): MatrixEvent[] } | undefined;
}

/**
 * Add the replacement the mapper applied to `target` (if any) to the room's
 * m.replace relations, so the SDK's last-replacement pick sees it. If those
 * relations already hold a newer edit, put that one back.
 */
export function aggregateBundledEdit(
    relations: EditRelations,
    target: MatrixEvent,
): void {
    const bundled = target.replacingEvent();
    if (!bundled?.getId()) return;
    relations.aggregateChildEvent(bundled);

    const known =
        relations
            .getChildEventsForEvent(
                target.getId()!,
                "m.replace",
                target.getType(),
            )
            ?.getRelations() ?? [];
    let newest = bundled;
    for (const edit of known) {
        if (edit.getSender() !== target.getSender() || edit.isRedacted())
            continue;
        if (edit.getTs() > newest.getTs()) newest = edit;
    }
    if (newest !== bundled) target.makeReplaced(newest);
}
