/**
 * Live games in a room, read from the loaded timeline. A game widget stores its
 * games as room events and marks each one with a v2 field (see the zam-plugins
 * widgets/GAMES.md spec): `content["moe.crafty.game"] = { v: 2, bundle, over?,
 * result? }`. The genesis event (the one that starts a game) has no relation,
 * and its event id is the game id; later events relate to it with
 * `m.relates_to = { rel_type: "moe.crafty.game", event_id }`.
 *
 * Pure: no SDK or DOM imports, so the rules are unit-testable. The caller
 * passes the events it already has loaded; nothing here touches the network.
 */

import { findLaunchWidget } from "$lib/utils/widgetLaunch";
import type { RoomWidget } from "$lib/utils/widgets";

/** The content key holding the v2 game marker. */
export const GAME_MARKER_KEY = "moe.crafty.game";

/** The relation type that links a game event to its genesis event. */
export const GAME_RELATION_TYPE = "moe.crafty.game";

/** Where the SDK puts an event in the room (Room.eventShouldLiveIn). */
export interface EventPlacement {
    shouldLiveInRoom: boolean;
    shouldLiveInThread: boolean;
    threadId?: string;
}

/**
 * The SDK places a relation whose parent it has not loaded nowhere: not in the
 * room, not in a thread. A game move relates to its genesis event, which is
 * often far back in the room, so our own move's remote echo left the pending
 * list and vanished, and history pages dropped moves the same way. Game moves
 * always belong to the main timeline (games are never started in threads), so
 * they go there; every other placement is the SDK's own.
 */
export function placeGameRelation(
    placement: EventPlacement,
    relType: string | undefined,
): EventPlacement {
    if (placement.shouldLiveInRoom || placement.shouldLiveInThread)
        return placement;
    if (relType !== GAME_RELATION_TYPE) return placement;
    return { shouldLiveInRoom: true, shouldLiveInThread: false };
}

/** A game with no activity for this long is no longer listed as live. */
export const LIVE_GAME_WINDOW_MS = 12 * 60 * 60 * 1000;

/** One loaded room event, as the live-games rules read it. */
export interface GameEventInput {
    eventId: string;
    sender: string;
    /** origin_server_ts, in milliseconds. */
    ts: number;
    /** The decrypted content as the app sees it. */
    content: unknown;
}

/** A game that is not over and was active recently. */
export interface LiveGame {
    /** The genesis event id. */
    gameId: string;
    /** The repo widget id that the game's events name. */
    bundle: string;
    /** Distinct senders, the genesis sender first. */
    players: string[];
    /** Timestamp of the newest event of the game. */
    lastTs: number;
    /** Timestamp of the genesis event, or of the oldest loaded event. */
    startTs: number;
}

export interface CollectLiveGamesOptions {
    /** How long a game may be idle before it is dropped. */
    windowMs?: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

interface ParsedGameEvent {
    eventId: string;
    sender: string;
    ts: number;
    gameId: string;
    bundle: string;
    over: boolean;
    genesis: boolean;
}

/**
 * Reads the v2 marker of one event. Null for anything that is not a v2 game
 * event: no marker, a different version, no bundle, or a relation that is not
 * a game relation.
 */
function parseGameEvent(ev: GameEventInput): ParsedGameEvent | null {
    const content = ev.content;
    if (!isPlainObject(content)) return null;
    const marker = content[GAME_MARKER_KEY];
    if (!isPlainObject(marker) || marker.v !== 2) return null;
    if (typeof marker.bundle !== "string" || marker.bundle === "") return null;

    const base = {
        eventId: ev.eventId,
        sender: ev.sender,
        ts: ev.ts,
        bundle: marker.bundle,
        over: marker.over === true,
    };
    const rel = content["m.relates_to"];
    if (rel === undefined) {
        // The genesis event: it names itself.
        return { ...base, gameId: ev.eventId, genesis: true };
    }
    if (!isPlainObject(rel) || rel.rel_type !== GAME_RELATION_TYPE) return null;
    if (typeof rel.event_id !== "string" || rel.event_id === "") return null;
    return { ...base, gameId: rel.event_id, genesis: false };
}

interface GameGroup {
    bundle: string;
    genesisSender: string | null;
    genesisTs: number | null;
    senders: string[];
    startTs: number;
    lastTs: number;
    over: boolean;
}

/**
 * The live games among `events`, newest activity first. A game is live when no
 * event of it says `over`, and its newest event is within the window before
 * `now`. A game whose genesis event is not loaded is still listed: its id comes
 * from the relation and its bundle from whichever event is first. Events
 * without a v2 marker are ignored, and an event seen twice counts once.
 */
export function collectLiveGames(
    events: readonly GameEventInput[],
    now: number,
    opts: CollectLiveGamesOptions = {},
): LiveGame[] {
    const windowMs = opts.windowMs ?? LIVE_GAME_WINDOW_MS;
    const seen = new Set<string>();
    const parsed: ParsedGameEvent[] = [];
    for (const ev of events) {
        if (seen.has(ev.eventId)) continue;
        seen.add(ev.eventId);
        const game = parseGameEvent(ev);
        if (game) parsed.push(game);
    }
    // Oldest first, so the first sender seen is the first to play.
    parsed.sort(
        (a, b) =>
            a.ts - b.ts ||
            (a.eventId < b.eventId ? -1 : a.eventId > b.eventId ? 1 : 0),
    );

    const groups = new Map<string, GameGroup>();
    for (const ev of parsed) {
        let group = groups.get(ev.gameId);
        if (!group) {
            group = {
                bundle: ev.bundle,
                genesisSender: null,
                genesisTs: null,
                senders: [],
                startTs: ev.ts,
                lastTs: ev.ts,
                over: false,
            };
            groups.set(ev.gameId, group);
        }
        // The genesis event names the bundle; without it, the oldest loaded
        // event's bundle (the group's first) stands.
        if (ev.genesis) {
            group.genesisSender = ev.sender;
            group.genesisTs = ev.ts;
            group.bundle = ev.bundle;
        }
        if (!group.senders.includes(ev.sender)) group.senders.push(ev.sender);
        group.lastTs = Math.max(group.lastTs, ev.ts);
        if (ev.over) group.over = true;
    }

    const live: LiveGame[] = [];
    for (const [gameId, group] of groups) {
        if (group.over) continue;
        if (group.lastTs < now - windowMs) continue;
        const players =
            group.genesisSender === null
                ? group.senders
                : [
                      group.genesisSender,
                      ...group.senders.filter((s) => s !== group.genesisSender),
                  ];
        live.push({
            gameId,
            bundle: group.bundle,
            players,
            lastTs: group.lastTs,
            startTs: group.genesisTs ?? group.startTs,
        });
    }
    live.sort(
        (a, b) =>
            b.lastTs - a.lastTs ||
            (a.gameId < b.gameId ? -1 : a.gameId > b.gameId ? 1 : 0),
    );
    return live;
}

/** A live game with the room widget that plays it. */
export interface MatchedLiveGame {
    game: LiveGame;
    widget: RoomWidget;
}

/**
 * Pairs each live game with the room widget of its bundle (the widget installed
 * from that repo widget id). Games whose bundle the room does not have are left
 * out, since there is nothing to open them with.
 */
export function matchLiveGames(
    games: readonly LiveGame[],
    widgets: readonly RoomWidget[],
): MatchedLiveGame[] {
    const matched: MatchedLiveGame[] = [];
    for (const game of games) {
        const widget = findLaunchWidget(widgets, {
            widgetId: "",
            bundle: game.bundle,
        });
        if (widget) matched.push({ game, widget });
    }
    return matched;
}
