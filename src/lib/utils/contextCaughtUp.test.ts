import { describe, expect, it } from "vitest";
import { contextCaughtUp } from "./contextCaughtUp";

const ev = (id: string, ts: number, sender = "@other:x") => ({
    getId: () => id,
    getTs: () => ts,
    getSender: () => sender,
});
const me = "@me:x";

describe("contextCaughtUp", () => {
    it("is true for an empty window", () => {
        expect(contextCaughtUp([], [ev("a", 1)], me)).toBe(true);
    });

    it("is true when only the user's own sends are newer", () => {
        const join = ev("join", 1, me);
        const live = [join, ev("sent", 2, me)];
        expect(contextCaughtUp([join], live, me)).toBe(true);
    });

    it("is false while someone else has said something newer", () => {
        const old = ev("old", 1);
        expect(contextCaughtUp([old], [ev("new", 5)], me)).toBe(false);
    });

    it("ignores older live events the window does not hold", () => {
        expect(contextCaughtUp([ev("b", 2)], [ev("a", 1)], me)).toBe(true);
    });
});
