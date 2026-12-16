// Live games in the open room (see utils/liveGames). The room's loaded
// timeline is read on demand; a tick says when to read it again. The tick moves
// when the room's timeline changes (coalesced, so a burst of decryptions costs
// one re-read) and once a minute, which ages games out of the activity window
// and keeps the "active X ago" labels current.

import { onRoomTimelineActivity, getRoomGameEvents } from "$lib/matrix/client";
import {
    collectLiveGames,
    matchLiveGames,
    type MatchedLiveGame,
} from "$lib/utils/liveGames";
import type { RoomWidget } from "$lib/utils/widgets";

const REFRESH_MS = 60_000;
const COALESCE_MS = 50;

export const liveGamesState = $state({ tick: 0 });

let bumpQueued = false;
function bumpLiveGamesTick(): void {
    if (bumpQueued) return;
    bumpQueued = true;
    setTimeout(() => {
        bumpQueued = false;
        liveGamesState.tick++;
    }, COALESCE_MS);
}

/**
 * Keeps the live-games tick current for `roomId` while the returned function is
 * not called. Call it from a component effect and return the result as cleanup.
 */
export function watchRoomGames(roomId: string): () => void {
    const unsub = onRoomTimelineActivity(roomId, bumpLiveGamesTick);
    const timer = setInterval(bumpLiveGamesTick, REFRESH_MS);
    return () => {
        unsub();
        clearInterval(timer);
    };
}

/**
 * The live games of `roomId` whose bundle one of `widgets` plays. Reads the
 * tick, so a caller's $derived re-runs when the timeline changes. Only the
 * loaded timeline is read.
 */
export function readLiveGames(
    roomId: string,
    widgets: readonly RoomWidget[],
): MatchedLiveGame[] {
    void liveGamesState.tick;
    if (widgets.length === 0) return [];
    const games = collectLiveGames(getRoomGameEvents(roomId), Date.now());
    return matchLiveGames(games, widgets);
}
