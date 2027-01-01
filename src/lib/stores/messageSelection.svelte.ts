// Multi-select mode for a room's timeline: which messages are picked, and in
// which room. Off (roomId null) by default. Entered from a message's actions
// menu, left by Cancel, Escape/back, a room switch, or selecting nothing.
//
// Reads are cheap on purpose: MessageItem asks `has(eventId)` per row, and a
// SvelteSet tracks each key on its own, so picking one message re-renders only
// that row, not the whole timeline.
import { SvelteSet } from "svelte/reactivity";

class MessageSelection {
    /** The room the selection belongs to; null when selection mode is off. */
    roomId = $state<string | null>(null);
    private readonly ids = new SvelteSet<string>();

    /** Selection mode is on (in some room). */
    get active(): boolean {
        return this.roomId !== null;
    }

    /** How many messages are picked. */
    get count(): number {
        return this.ids.size;
    }

    /** Whether this message is picked. */
    has(eventId: string): boolean {
        return this.ids.has(eventId);
    }

    /** The picked event ids, in no particular order. */
    list(): string[] {
        return [...this.ids];
    }

    /** Start selection mode in `roomId` with `eventId` picked. */
    enter(roomId: string, eventId: string): void {
        if (this.roomId !== roomId) this.ids.clear();
        this.roomId = roomId;
        this.ids.add(eventId);
    }

    /**
     * Flip one message's pick. Starts selection mode when it is off or in
     * another room, and leaves it when the last pick is removed.
     */
    toggle(roomId: string, eventId: string): void {
        if (this.roomId !== roomId) {
            this.enter(roomId, eventId);
            return;
        }
        if (this.ids.has(eventId)) this.ids.delete(eventId);
        else this.ids.add(eventId);
        if (this.ids.size === 0) this.clear();
    }

    /** Leave selection mode and drop every pick. */
    clear(): void {
        this.ids.clear();
        this.roomId = null;
    }

    /** Leave selection mode when it belongs to a room other than `roomId`. */
    leaveIfNotIn(roomId: string): void {
        if (this.roomId !== null && this.roomId !== roomId) this.clear();
    }
}

export const messageSelection = new MessageSelection();
