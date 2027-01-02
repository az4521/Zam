import { intendRoom, observeRoomRow } from "$lib/stores/roomPrefetch.svelte";
import { jumpIntent } from "$lib/utils/jumpIntent";

/**
 * Tells the room prefetch (stores/roomPrefetch.svelte.ts) when a room row is on
 * screen, and when a mouse or pen rests on it or presses it. Use on each
 * channel or DM row.
 */
export function roomPrefetchRow(node: HTMLElement, roomId: string) {
    let current = roomId;
    let release = observeRoomRow(node, roomId);
    const intent = jumpIntent(node, (how) => intendRoom(current, how));
    return {
        update(next: string) {
            current = next;
            release();
            release = observeRoomRow(node, next);
        },
        destroy() {
            intent.destroy();
            release();
        },
    };
}
