// What asks for the user's attention anywhere in the account: mentions and
// other loud notifications, unread DMs, and unanswered invites. The phone's
// menu button and the app icon badge follow it.
import { getShownUnreadInfo } from "$lib/matrix/client";
import { mentionCount } from "$lib/utils/mentionCounts";
import { getLoudCount, getLoudNotificationCount } from "./notifications.svelte";
import { roomsState } from "./rooms.svelte";

/** Unread DM messages that no loud notification stands for yet. */
function uncountedDmMessages(): number {
    void roomsState.unreadTick;
    let n = 0;
    for (const room of roomsState.directRooms) {
        const loud = getLoudCount(room.roomId);
        n += mentionCount(getShownUnreadInfo(room).highlight, loud) - loud;
    }
    return n;
}

/** Loud notifications plus unread DMs. */
export function attentionCount(): number {
    return getLoudNotificationCount() + uncountedDmMessages();
}

/** Whether the room list holds something the user should look at. */
export function hasAttention(): boolean {
    return roomsState.invitedRooms.length > 0 || attentionCount() > 0;
}
