import { intendRoom, observeRoomRow } from "$lib/stores/roomPrefetch.svelte";
import { jumpIntent } from "$lib/utils/jumpIntent";

/**
 * Reports a room row's on-screen state to the room prefetch
 * (stores/roomPrefetch.svelte.ts). Use on each channel or DM row.
 */
export function roomPrefetchRow(node: HTMLElement, roomId: string) {
    let release = observeRoomRow(node, roomId);
    return {
        update(next: string) {
            release();
            release = observeRoomRow(node, next);
        },
        destroy() {
            release();
        },
    };
}

/**
 * Loads the room ahead when a mouse or pen rests on the button that opens it,
 * or presses it. Null while the button does not open the room. Not for the
 * whole row: its other controls and a drag must load nothing.
 */
export function roomIntent(node: HTMLElement, roomId: string | null) {
    let current = roomId;
    const intent = jumpIntent(node, (how) => {
        if (current) intendRoom(current, how);
    });
    return {
        update(next: string | null) {
            current = next;
        },
        destroy: intent.destroy,
    };
}
