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
    getAllChildEventsForEvent(eventId: string): MatrixEvent[];
}

/**
 * Whether an edit of ours is still on its way. Its timestamp is this device's
 * clock, which cannot be compared with the server's, so it counts as newer
 * than every edit the server has. A failed one ("not_sent") does not.
 */
function isOnItsWay(edit: MatrixEvent): boolean {
    return !!edit.status && edit.status !== "not_sent";
}

/**
 * The edit of `target` to show: the newest one by its sender, and of two with
 * the same time the one that came last. Null when there is none.
 */
export function newestEdit(
    target: MatrixEvent,
    edits: readonly MatrixEvent[],
): MatrixEvent | null {
    let newest: MatrixEvent | null = null;
    for (const edit of edits) {
        if (
            edit.getSender() !== target.getSender() ||
            edit.isRedacted() ||
            edit.status === "cancelled"
        )
            continue;
        if (newest) {
            const onItsWay = isOnItsWay(edit);
            if (onItsWay !== isOnItsWay(newest)) {
                if (!onItsWay) continue;
            } else if (edit.getTs() < newest.getTs()) continue;
        }
        newest = edit;
    }
    return newest;
}

/**
 * The edit `target` should show but does not, or null when it is up to date.
 * The SDK only updates one copy of a message, the one it last put in a
 * timeline; a jump view or a window built ahead of time can hold another.
 */
export function editToApply(
    relations: EditRelations,
    target: MatrixEvent,
): MatrixEvent | null {
    const id = target.getId();
    if (!id || target.isRedacted() || target.isState()) return null;
    const known = relations
        .getAllChildEventsForEvent(id)
        .filter((e) => e.isRelation("m.replace"));
    if (known.length === 0) return null;
    const current = target.replacingEvent();
    const newest = newestEdit(target, current ? [...known, current] : known);
    return !newest || newest.getId() === current?.getId() ? null : newest;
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
    const newer = editToApply(relations, target);
    if (newer) target.makeReplaced(newer);
}
