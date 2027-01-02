import { describe, expect, it, vi } from "vitest";
import {
    createPrefetchGate,
    holdPrefetchWhile,
    prefetchGate,
} from "./prefetchGate";

describe("prefetchGate holds", () => {
    it("stays held until every hold is released", () => {
        const gate = createPrefetchGate();
        const first = gate.hold(0);
        const second = gate.hold(0);
        first(10);
        expect(gate.held(10)).toBe(true);
        second(20);
        expect(gate.held(20)).toBe(false);
        expect(gate.waitMs(20)).toBe(0);
    });

    it("counts a hold released twice once", () => {
        const gate = createPrefetchGate();
        const first = gate.hold(0);
        gate.hold(0);
        first(10);
        first(10);
        expect(gate.held(10)).toBe(true);
    });

    it("drops a hold that is never released after 15 s", () => {
        const gate = createPrefetchGate();
        gate.hold(0);
        expect(gate.held(14_999)).toBe(true);
        expect(gate.waitMs(5_000)).toBe(10_000);
        expect(gate.held(15_000)).toBe(false);
        expect(gate.waitMs(15_000)).toBe(0);
    });

    it("waits for the newest hold", () => {
        const gate = createPrefetchGate();
        gate.hold(0);
        gate.hold(4_000);
        expect(gate.waitMs(5_000)).toBe(14_000);
    });
});

describe("prefetchGate rate limit", () => {
    it("pauses for as long as the server asked", () => {
        const gate = createPrefetchGate();
        gate.rateLimited(20_000, 0);
        expect(gate.waitMs(5_000)).toBe(15_000);
        expect(gate.limitedMs(5_000)).toBe(15_000);
        expect(gate.waitMs(20_000)).toBe(0);
    });

    it.each([
        ["no value", undefined, 30_000],
        ["1 ms", 1, 5_000],
        ["an hour", 3_600_000, 300_000],
    ])("bounds the pause: %s", (_name, asked, pause) => {
        const gate = createPrefetchGate();
        gate.rateLimited(asked, 0);
        expect(gate.waitMs(0)).toBe(pause);
    });

    it("is not cut short by a shorter pause", () => {
        const gate = createPrefetchGate();
        gate.rateLimited(60_000, 0);
        gate.rateLimited(5_000, 1_000);
        expect(gate.waitMs(1_000)).toBe(59_000);
    });

    it("is apart from the holds", () => {
        const gate = createPrefetchGate();
        const release = gate.hold(0);
        expect(gate.limitedMs(0)).toBe(0);
        gate.rateLimited(5_000, 0);
        expect(gate.waitMs(0)).toBe(15_000);
        release(1_000);
        expect(gate.held(1_000)).toBe(false);
        expect(gate.waitMs(1_000)).toBe(4_000);
    });
});

describe("prefetchGate onOpen", () => {
    it("fires once, on the last release", () => {
        const gate = createPrefetchGate();
        const opened = vi.fn();
        gate.onOpen(opened);
        const first = gate.hold(0);
        const second = gate.hold(0);
        first(10);
        expect(opened).not.toHaveBeenCalled();
        second(20);
        second(20);
        expect(opened).toHaveBeenCalledTimes(1);
    });

    it("does not wait for an older hold that ran out", () => {
        const gate = createPrefetchGate();
        const opened = vi.fn();
        gate.onOpen(opened);
        gate.hold(0);
        const release = gate.hold(14_000);
        release(16_000);
        expect(opened).toHaveBeenCalledTimes(1);
    });

    it("stops after its unsubscribe", () => {
        const gate = createPrefetchGate();
        const opened = vi.fn();
        gate.onOpen(opened)();
        gate.hold(0)(10);
        expect(opened).not.toHaveBeenCalled();
    });
});

it.each([
    ["done", () => Promise.resolve("page"), "page"],
    ["failed", () => Promise.reject("offline"), "offline"],
])(
    "holdPrefetchWhile lets go once the work is %s",
    async (_name, work, result) => {
        const held = holdPrefetchWhile(work());
        expect(prefetchGate.held(Date.now())).toBe(true);
        expect(await held.catch((err) => err)).toBe(result);
        expect(prefetchGate.held(Date.now())).toBe(false);
    },
);

it("reset drops holds and pauses, and their late release does nothing", () => {
    const gate = createPrefetchGate();
    const opened = vi.fn();
    gate.onOpen(opened);
    const old = gate.hold(0);
    gate.rateLimited(60_000, 0);
    gate.reset();
    expect(gate.waitMs(0)).toBe(0);
    const release = gate.hold(0);
    old(10);
    expect(gate.held(10)).toBe(true);
    expect(opened).not.toHaveBeenCalled();
    release(20);
    expect(opened).toHaveBeenCalledTimes(1);
});
