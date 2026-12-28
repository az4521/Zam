import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    GAME_GONE_GRACE_MS,
    forgetGames,
    gameRunning,
    noteGame,
    onGameRunningChange,
} from "./runningGames";

const start = (presenceId: string, game = true) =>
    noteGame({ presenceId, game, presence: { name: "x" } });
const stop = (presenceId: string) => noteGame({ presenceId, presence: null });

describe("runningGames", () => {
    let changes: boolean[];
    let off: () => void;
    beforeEach(() => {
        vi.useFakeTimers();
        changes = [];
        off = onGameRunningChange(() => changes.push(gameRunning()));
    });
    afterEach(() => {
        off();
        forgetGames(() => true);
        vi.runAllTimers();
        vi.useRealTimers();
    });

    it("reports a game at once and its end after the grace", () => {
        start("scan-1");
        expect(changes).toEqual([true]);
        stop("scan-1");
        vi.advanceTimersByTime(GAME_GONE_GRACE_MS - 1);
        expect(changes).toEqual([true]);
        vi.advanceTimersByTime(1);
        expect(changes).toEqual([true, false]);
    });

    it("rides out a report moving from the scanner to the game", () => {
        start("scan-1");
        stop("scan-1");
        vi.advanceTimersByTime(1000);
        start("socket-9");
        vi.advanceTimersByTime(GAME_GONE_GRACE_MS * 2);
        expect(changes).toEqual([true]);
    });

    it("ignores apps that aren't games", () => {
        start("editor", false);
        start("media-spotify", false);
        expect(gameRunning()).toBe(false);
    });

    it("drops the games of a source that was switched off", () => {
        start("scan-1");
        start("steam-440");
        forgetGames((id) => id.startsWith("scan-"));
        vi.advanceTimersByTime(GAME_GONE_GRACE_MS);
        expect(gameRunning()).toBe(true);
        forgetGames((id) => id.startsWith("steam-"));
        vi.advanceTimersByTime(GAME_GONE_GRACE_MS);
        expect(gameRunning()).toBe(false);
    });
});
