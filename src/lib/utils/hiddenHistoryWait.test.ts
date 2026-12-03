import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HIDDEN_HISTORY_PLACEHOLDER_KEY } from "./hiddenHistory";
import { whenHiddenEditArrives } from "./hiddenHistoryWait";

const PLACEHOLDER = { body: "_", [HIDDEN_HISTORY_PLACEHOLDER_KEY]: true };

describe("whenHiddenEditArrives", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it("fires as soon as the placeholder is replaced by the edit", () => {
        let content: Record<string, unknown> = PLACEHOLDER;
        const then = vi.fn();
        whenHiddenEditArrives({ getContent: () => content }, then);
        vi.advanceTimersByTime(500);
        expect(then).not.toHaveBeenCalled();
        content = { msgtype: "m.text", body: "hello" };
        vi.advanceTimersByTime(250);
        expect(then).toHaveBeenCalledTimes(1);
    });

    it("gives up after the timeout while the placeholder remains", () => {
        const then = vi.fn();
        whenHiddenEditArrives(
            { getContent: () => PLACEHOLDER },
            then,
            3000,
            250,
        );
        vi.advanceTimersByTime(2900);
        expect(then).not.toHaveBeenCalled();
        vi.advanceTimersByTime(500);
        expect(then).toHaveBeenCalledTimes(1);
    });
});
