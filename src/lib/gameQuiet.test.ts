import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startGameQuiet } from "./gameQuiet";
import { forgetGames, noteGame } from "$lib/stores/runningGames";

const quiet = () => document.documentElement.dataset.gameQuiet === "true";

function video(loop: boolean): HTMLVideoElement {
    const v = document.createElement("video");
    v.loop = loop;
    v.muted = true;
    let paused = false;
    Object.defineProperty(v, "paused", { get: () => paused });
    v.pause = vi.fn(() => void (paused = true));
    v.play = vi.fn(async () => void (paused = false));
    document.body.append(v);
    return v;
}

describe("startGameQuiet", () => {
    let focused: boolean;
    let stop: () => void;
    beforeEach(() => {
        vi.useFakeTimers();
        focused = true;
        vi.spyOn(document, "hasFocus").mockImplementation(() => focused);
        stop = startGameQuiet();
    });
    afterEach(() => {
        stop();
        forgetGames(() => true);
        vi.runAllTimers();
        vi.useRealTimers();
        vi.restoreAllMocks();
        document.body.replaceChildren();
    });
    const game = () => noteGame({ presenceId: "g", game: true, presence: {} });

    it("needs both a game and another window in front", () => {
        focused = false;
        window.dispatchEvent(new Event("blur"));
        expect(quiet()).toBe(false);
        game();
        expect(quiet()).toBe(true);
        focused = true;
        window.dispatchEvent(new Event("focus"));
        expect(quiet()).toBe(false);
    });

    it("notices focus lost without an event", () => {
        game();
        expect(quiet()).toBe(false);
        focused = false;
        vi.advanceTimersByTime(2000);
        expect(quiet()).toBe(true);
    });

    it("pauses looping videos only, and starts them again", () => {
        const gif = video(true);
        const film = video(false);
        focused = false;
        game();
        expect(gif.pause).toHaveBeenCalled();
        expect(film.pause).not.toHaveBeenCalled();
        const late = video(true);
        late.dispatchEvent(new Event("play"));
        expect(late.pause).toHaveBeenCalled();
        focused = true;
        window.dispatchEvent(new Event("focus"));
        expect(gif.play).toHaveBeenCalled();
        expect(late.play).toHaveBeenCalled();
        expect(film.play).not.toHaveBeenCalled();
    });
});
