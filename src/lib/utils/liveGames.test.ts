import { describe, expect, it } from "vitest";
import {
    placeGameRelation,
    LIVE_GAME_WINDOW_MS,
    collectLiveGames,
    matchLiveGames,
    type GameEventInput,
} from "./liveGames";
import type { RoomWidget } from "./widgets";

const NOW = 1_800_000_000_000;
const MIN = 60_000;
const BUNDLE = "com.zam.four-in-a-row";
const OTHER = "com.zam.chess";
const A = "@a:example.org";
const B = "@b:example.org";
const C = "@c:example.org";

function genesis(
    eventId: string,
    sender: string,
    ts: number,
    bundle = BUNDLE,
): GameEventInput {
    return {
        eventId,
        sender,
        ts,
        content: { kind: "new", "moe.crafty.game": { v: 2, bundle } },
    };
}

function move(
    eventId: string,
    sender: string,
    ts: number,
    gameId: string,
    extra: Record<string, unknown> = {},
    bundle = BUNDLE,
): GameEventInput {
    return {
        eventId,
        sender,
        ts,
        content: {
            kind: "move",
            game: gameId,
            "m.relates_to": { rel_type: "moe.crafty.game", event_id: gameId },
            "moe.crafty.game": { v: 2, bundle, ...extra },
        },
    };
}

describe("collectLiveGames", () => {
    it("lists a game with only its genesis event", () => {
        const games = collectLiveGames([genesis("$g1", A, NOW - MIN)], NOW);
        expect(games).toEqual([
            {
                gameId: "$g1",
                bundle: BUNDLE,
                players: [A],
                lastTs: NOW - MIN,
                startTs: NOW - MIN,
            },
        ]);
    });

    it("collects players, last activity and start from the moves", () => {
        const games = collectLiveGames(
            [
                genesis("$g1", A, NOW - 10 * MIN),
                move("$m1", B, NOW - 8 * MIN, "$g1"),
                move("$m2", A, NOW - 5 * MIN, "$g1"),
                move("$m3", B, NOW - 2 * MIN, "$g1"),
            ],
            NOW,
        );
        expect(games).toHaveLength(1);
        expect(games[0].players).toEqual([A, B]);
        expect(games[0].lastTs).toBe(NOW - 2 * MIN);
        expect(games[0].startTs).toBe(NOW - 10 * MIN);
    });

    it("keeps the genesis sender first even when someone else moved first", () => {
        const games = collectLiveGames(
            [
                genesis("$g1", A, NOW - 10 * MIN),
                move("$m1", C, NOW - 9 * MIN, "$g1"),
                move("$m2", B, NOW - 8 * MIN, "$g1"),
            ],
            NOW,
        );
        expect(games[0].players).toEqual([A, C, B]);
    });

    it("drops a game once any event says it is over", () => {
        const games = collectLiveGames(
            [
                genesis("$g1", A, NOW - 10 * MIN),
                move("$m1", B, NOW - 5 * MIN, "$g1", {
                    over: true,
                    result: { winners: [B], scores: { [A]: 0, [B]: 1 } },
                }),
            ],
            NOW,
        );
        expect(games).toEqual([]);
    });

    it("drops a game whose newest activity is older than the window", () => {
        const games = collectLiveGames(
            [
                genesis("$old", A, NOW - LIVE_GAME_WINDOW_MS - MIN),
                genesis("$new", B, NOW - MIN),
            ],
            NOW,
        );
        expect(games.map((g) => g.gameId)).toEqual(["$new"]);
    });

    it("keeps a game just inside the window", () => {
        const games = collectLiveGames(
            [genesis("$g1", A, NOW - LIVE_GAME_WINDOW_MS + MIN)],
            NOW,
        );
        expect(games.map((g) => g.gameId)).toEqual(["$g1"]);
    });

    it("lists a game whose genesis is missing, id from the relation", () => {
        const games = collectLiveGames(
            [
                move("$m1", B, NOW - 4 * MIN, "$gone"),
                move("$m2", A, NOW - 3 * MIN, "$gone"),
            ],
            NOW,
        );
        expect(games).toEqual([
            {
                gameId: "$gone",
                bundle: BUNDLE,
                players: [B, A],
                lastTs: NOW - 3 * MIN,
                startTs: NOW - 4 * MIN,
            },
        ]);
    });

    it("still drops a game with a missing genesis once it is over", () => {
        const games = collectLiveGames(
            [
                move("$m1", B, NOW - 4 * MIN, "$gone"),
                move("$m2", A, NOW - 3 * MIN, "$gone", { over: true }),
            ],
            NOW,
        );
        expect(games).toEqual([]);
    });

    it("ignores events without a v2 marker", () => {
        const games = collectLiveGames(
            [
                { eventId: "$x", sender: A, ts: NOW, content: { game: "v1" } },
                {
                    eventId: "$y",
                    sender: A,
                    ts: NOW,
                    content: { "moe.crafty.game": { v: 1, bundle: BUNDLE } },
                },
                {
                    eventId: "$z",
                    sender: A,
                    ts: NOW,
                    content: { "moe.crafty.game": { v: 2, bundle: "" } },
                },
                { eventId: "$n", sender: A, ts: NOW, content: null },
            ],
            NOW,
        );
        expect(games).toEqual([]);
    });

    it("ignores a relation that is not a game relation", () => {
        const games = collectLiveGames(
            [
                {
                    eventId: "$r",
                    sender: A,
                    ts: NOW,
                    content: {
                        "moe.crafty.game": { v: 2, bundle: BUNDLE },
                        "m.relates_to": {
                            rel_type: "m.thread",
                            event_id: "$root",
                        },
                    },
                },
            ],
            NOW,
        );
        expect(games).toEqual([]);
    });

    it("lists several bundles, newest activity first", () => {
        const games = collectLiveGames(
            [
                genesis("$ttt", A, NOW - 20 * MIN, OTHER),
                genesis("$four", B, NOW - 15 * MIN),
                move("$m1", A, NOW - MIN, "$ttt", {}, OTHER),
            ],
            NOW,
        );
        expect(games.map((g) => [g.gameId, g.bundle])).toEqual([
            ["$ttt", OTHER],
            ["$four", BUNDLE],
        ]);
    });

    it("counts an event seen twice once", () => {
        const g = genesis("$g1", A, NOW - MIN);
        const games = collectLiveGames([g, g], NOW);
        expect(games[0].players).toEqual([A]);
    });

    it("keeps each game separate when they share a bundle", () => {
        const games = collectLiveGames(
            [
                genesis("$g1", A, NOW - 3 * MIN),
                genesis("$g2", B, NOW - 2 * MIN),
                move("$m1", C, NOW - MIN, "$g1"),
            ],
            NOW,
        );
        expect(games.map((g) => g.gameId)).toEqual(["$g1", "$g2"]);
        expect(games[0].players).toEqual([A, C]);
        expect(games[1].players).toEqual([B]);
    });

    it("honours a custom window", () => {
        const games = collectLiveGames(
            [genesis("$g1", A, NOW - 2 * MIN)],
            NOW,
            { windowMs: MIN },
        );
        expect(games).toEqual([]);
    });
});

describe("matchLiveGames", () => {
    const widget = (id: string, source: string | null): RoomWidget =>
        ({
            id,
            name: id,
            bundle: source
                ? { file: { url: "mxc://x" }, source: { id: source } }
                : null,
        }) as unknown as RoomWidget;

    it("pairs each game with the widget of its bundle", () => {
        const games = collectLiveGames(
            [genesis("$g1", A, NOW), genesis("$t1", B, NOW, OTHER)],
            NOW,
        );
        const matched = matchLiveGames(games, [
            widget("w-four", BUNDLE),
            widget("w-chess", OTHER),
        ]);
        expect(matched.map((m) => [m.game.gameId, m.widget.id])).toEqual([
            ["$g1", "w-four"],
            ["$t1", "w-chess"],
        ]);
    });

    it("leaves out games whose bundle the room does not have", () => {
        const games = collectLiveGames([genesis("$g1", A, NOW)], NOW);
        expect(matchLiveGames(games, [widget("plain", null)])).toEqual([]);
    });
});

describe("placeGameRelation", () => {
    const nowhere = { shouldLiveInRoom: false, shouldLiveInThread: false };
    it("puts a game move with no loaded genesis in the room", () => {
        expect(placeGameRelation(nowhere, "moe.crafty.game")).toEqual({
            shouldLiveInRoom: true,
            shouldLiveInThread: false,
        });
    });
    it("leaves other unplaced relations alone", () => {
        expect(placeGameRelation(nowhere, "m.annotation")).toBe(nowhere);
        expect(placeGameRelation(nowhere, undefined)).toBe(nowhere);
    });
    it("keeps the SDK's placement when it found one", () => {
        const thread = {
            shouldLiveInRoom: false,
            shouldLiveInThread: true,
            threadId: "$root",
        };
        expect(placeGameRelation(thread, "moe.crafty.game")).toBe(thread);
    });
});
