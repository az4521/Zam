import { describe, it, expect } from "vitest";
import { shouldMarkRoomReadAfterThread } from "./threadReadMark";

describe("shouldMarkRoomReadAfterThread", () => {
    it("marks when the main timeline and every other thread are read", () => {
        expect(
            shouldMarkRoomReadAfterThread({
                mainRead: true,
                otherThreadsRead: [true, true],
            }),
        ).toBe(true);
    });

    it("marks when there are no other threads and the main timeline is read", () => {
        expect(
            shouldMarkRoomReadAfterThread({
                mainRead: true,
                otherThreadsRead: [],
            }),
        ).toBe(true);
    });

    it("does not mark when the main timeline is unread", () => {
        expect(
            shouldMarkRoomReadAfterThread({
                mainRead: false,
                otherThreadsRead: [],
            }),
        ).toBe(false);
    });

    it("does not mark when any other thread is unread", () => {
        expect(
            shouldMarkRoomReadAfterThread({
                mainRead: true,
                otherThreadsRead: [true, false, true],
            }),
        ).toBe(false);
    });

    it("does not mark when both the main timeline and a thread are unread", () => {
        expect(
            shouldMarkRoomReadAfterThread({
                mainRead: false,
                otherThreadsRead: [false],
            }),
        ).toBe(false);
    });
});
