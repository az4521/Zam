// Two matrix-js-sdk behaviours that leave a message on its old text after an
// edit, patched here (45.4.0 has both).
//
// 1. An event mapper stops forwarding events ("Replaced", "Decrypted") for
//    everything it maps after the first event the room already knew, and for a
//    message whose bundled edit it already knew. The edit is then applied to
//    the message, but nothing tells the app to draw it again.
// 2. Relations.getLastReplacement compares the time of an edit being sent
//    (this device's clock) with the server's times, so with a clock that is
//    behind, our own new edit loses to the previous one. It also refuses every
//    edit older than the bundled one, even once that one is deleted.

import {
    Direction,
    MatrixEventEvent,
    type IEvent,
    type MatrixClient,
    type MatrixEvent,
    type Room,
} from "matrix-js-sdk";
import { Relations } from "matrix-js-sdk/lib/models/relations";
import {
    aggregateBundledEdit,
    editToApply,
    newestEdit,
} from "$lib/utils/bundledEdit";

let selectionInstalled = false;

/** Pick the edit to show with newestEdit, in every room. Idempotent. */
export function installEditSelection(): void {
    if (selectionInstalled) return;
    selectionInstalled = true;
    const proto = Relations.prototype as unknown as {
        getLastReplacement(
            this: Pick<Relations, "relationType" | "getRelations"> & {
                targetEvent: MatrixEvent | null;
            },
        ): Promise<MatrixEvent | null>;
    };
    // The edits held here have decrypted: the container waits for that.
    proto.getLastReplacement = async function () {
        if (this.relationType !== "m.replace" || !this.targetEvent) return null;
        return newestEdit(this.targetEvent, this.getRelations());
    };
}

interface ReEmits {
    reEmitter: { reEmit(source: MatrixEvent, events: string[]): void };
}

const patchedClients = new WeakSet<MatrixClient>();

/** Edits asked for at once: servers list the last received first. */
const NEWEST_EDITS_LIMIT = 5;

/**
 * Ask the server for the newest edits of `target` and apply the right one.
 * `isCurrent` is checked after each await. Throws when the request fails.
 */
export async function loadNewestEdit(
    client: MatrixClient,
    room: Room,
    target: MatrixEvent,
    isCurrent: () => boolean,
): Promise<void> {
    const id = target.getId();
    if (!id) return;
    // No event type: encrypted edits are m.room.encrypted to the server.
    const { chunk } = await client.fetchRelations(
        room.roomId,
        id,
        "m.replace",
        null,
        { dir: Direction.Backward, limit: NEWEST_EDITS_LIMIT },
    );
    if (!isCurrent()) return;
    const mapper = client.getEventMapper();
    for (const raw of chunk) {
        const edit = mapper(raw);
        // One that can't be read yet is added by the SDK once it can.
        room.relations.aggregateChildEvent(edit);
        await client.decryptEventIfNeeded(edit).catch(() => {});
        if (!isCurrent()) return;
    }
    const newest = editToApply(room.relations, target);
    if (newest) target.makeReplaced(newest);
}

/**
 * Make every mapped event forward its updates, and feed each bundled edit
 * (MSC3925) into its room's m.replace relations, which the SDK leaves out (see
 * utils/bundledEdit.ts). Needs installSharedReEmitter, which makes asking
 * twice for the same forwarding harmless.
 */
export function patchEventMapper(client: MatrixClient): void {
    if (patchedClients.has(client)) return;
    patchedClients.add(client);
    const getMapper = client.getEventMapper.bind(client);
    client.getEventMapper = (options) => {
        const mapper = getMapper(options);
        return (raw: Partial<IEvent>) => {
            const event = mapper(raw);
            const roomId = event.getRoomId();
            const room = roomId ? client.getRoom(roomId) : null;
            if (!options?.preventReEmit) forwardUpdates(client, room, event);
            if (raw.unsigned?.["m.relations"]?.["m.replace"]) {
                const edit = event.replacingEvent();
                // On no timeline, so nothing else is sure to decrypt it.
                if (edit?.shouldAttemptDecryption())
                    void client.decryptEventIfNeeded(edit).catch(() => {});
                if (room) aggregateBundledEdit(room.relations, event);
            }
            return event;
        };
    };
}

/** What the SDK's mapper sets up for an event it has not seen before. */
function forwardUpdates(
    client: MatrixClient,
    room: Room | null,
    event: MatrixEvent,
): void {
    const events: string[] = [
        MatrixEventEvent.Replaced,
        MatrixEventEvent.VisibilityChange,
    ];
    if (event.isEncrypted()) events.push(MatrixEventEvent.Decrypted);
    (client as unknown as ReEmits).reEmitter.reEmit(event, events);
    (room as unknown as ReEmits | null)?.reEmitter.reEmit(event, [
        MatrixEventEvent.BeforeRedaction,
    ]);
}
