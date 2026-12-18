/**
 * Which rooms have their read receipts in memory yet, so the timeline does not
 * draw readers before it knows where they are.
 *
 * Without receipts, readPositions puts every reader on their own newest
 * message, which looks like a stale position. That happens twice at boot:
 * while the timeline shows the saved room-list snapshot (it keeps events, not
 * receipts), and under sliding sync between a room arriving and the receipts
 * extension running, which the SDK does only after every room in the response.
 * Classic /sync applies a room's receipts with its timeline, so nothing is
 * gated there.
 */
export class ReceiptsLoaded {
    private gated = false;
    private rooms = new Set<string>();

    /**
     * Sliding sync is running: rooms wait for their receipts step. Rooms
     * already loaded stay loaded, since a sync restart on the same client
     * keeps their receipts.
     */
    gate(): void {
        this.gated = true;
    }

    /** A response's receipts step ran for these rooms. Returns those new to it. */
    applied(roomIds: Iterable<string>): string[] {
        const added: string[] = [];
        for (const id of roomIds) {
            if (this.rooms.has(id)) continue;
            this.rooms.add(id);
            added.push(id);
        }
        return added;
    }

    isLoaded(roomId: string): boolean {
        return !this.gated || this.rooms.has(roomId);
    }

    /** A new session: nothing is gated until sliding sync says so. */
    reset(): void {
        this.gated = false;
        this.rooms.clear();
    }
}
