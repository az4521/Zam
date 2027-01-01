import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemberRequestQueue } from "./memberRequestQueue";

describe("MemberRequestQueue", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("loads each member once per batch, grouped by room", () => {
        const load = vi.fn();
        const queue = new MemberRequestQueue(load);
        const a = {};
        const b = {};
        queue.request(a, "@one:x");
        queue.request(a, "@one:x");
        queue.request(b, "@one:x");
        queue.request(a, "@two:x");
        expect(load).not.toHaveBeenCalled();
        vi.runAllTimers();
        expect(load.mock.calls).toEqual([
            [a, ["@one:x", "@two:x"]],
            [b, ["@one:x"]],
        ]);
    });

    it("splits a long list instead of dropping the rest", () => {
        const load = vi.fn();
        const queue = new MemberRequestQueue(load, 50, 2);
        const room = {};
        for (const id of ["@a:x", "@b:x", "@c:x"]) queue.request(room, id);
        vi.runAllTimers();
        expect(load.mock.calls).toEqual([
            [room, ["@a:x", "@b:x"]],
            [room, ["@c:x"]],
        ]);
    });

    it("drops waiting requests on clear and works again afterwards", () => {
        const load = vi.fn();
        const queue = new MemberRequestQueue(load);
        const room = {};
        queue.request(room, "@old:x");
        queue.clear();
        vi.runAllTimers();
        expect(load).not.toHaveBeenCalled();
        queue.request(room, "@new:x");
        vi.runAllTimers();
        expect(load).toHaveBeenCalledExactlyOnceWith(room, ["@new:x"]);
    });
});
