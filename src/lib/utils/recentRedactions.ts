// Deletions seen this session, for message copies the SDK does not know.
//
// The SDK deletes the copy in the room's own timelines. A jump view and a
// window built ahead of time have their own timeline set, and a fetched reply
// target has none, so a deletion never reached those: the message stayed on
// screen. Remembering deletions also covers a page that was requested before
// the deletion and arrives after it.

import type { MatrixEvent, Room } from "matrix-js-sdk";

/** The id of the event a redaction deletes (room v11 has it in the content). */
export function redactionTarget(event: MatrixEvent): string | null {
    if (!event.isRedaction()) return null;
    const id = event.event.redacts ?? event.getWireContent()?.redacts;
    return typeof id === "string" && id ? id : null;
}

export class RecentRedactions {
    #byTarget = new Map<string, MatrixEvent>();

    constructor(private readonly max = 2000) {}

    /** Remember a redaction from sync; its target's id, or null if it is none. */
    remember(event: MatrixEvent): string | null {
        const target = redactionTarget(event);
        if (!target) return null;
        this.#byTarget.delete(target);
        this.#byTarget.set(target, event);
        if (this.#byTarget.size > this.max)
            this.#byTarget.delete(this.#byTarget.keys().next().value!);
        return target;
    }

    /** Delete the content of those `events` that were deleted. Whether any was. */
    apply(room: Room, events: readonly MatrixEvent[]): boolean {
        if (this.#byTarget.size === 0) return false;
        let changed = false;
        for (const event of events) {
            const redaction = this.#byTarget.get(event.getId() ?? "");
            if (
                !redaction ||
                event.isRedacted() ||
                redaction.getRoomId() !== room.roomId
            )
                continue;
            event.makeRedacted(redaction, room);
            changed = true;
        }
        return changed;
    }

    clear(): void {
        this.#byTarget.clear();
    }
}
