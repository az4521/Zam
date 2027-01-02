import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { settleWithin } from "./settleWithin";

describe("settleWithin", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it("gives the value and leaves no timer", async () => {
        const got = await settleWithin(Promise.resolve("window"), 2500);
        expect(got).toEqual({ status: "ready", value: "window" });
        expect(vi.getTimerCount()).toBe(0);
    });

    it("counts null and a rejection as failed", async () => {
        expect(await settleWithin(Promise.resolve(null), 2500)).toEqual({
            status: "failed",
        });
        expect(
            await settleWithin(Promise.reject(new Error("offline")), 2500),
        ).toEqual({ status: "failed" });
        expect(vi.getTimerCount()).toBe(0);
    });

    it("gives up at the limit, not before", async () => {
        let got: unknown = null;
        void settleWithin(new Promise<string>(() => {}), 2500).then(
            (r) => (got = r),
        );
        await vi.advanceTimersByTimeAsync(2499);
        expect(got).toBeNull();
        await vi.advanceTimersByTimeAsync(1);
        expect(got).toEqual({ status: "timeout" });
    });

    it("swallows a rejection after the limit", async () => {
        const unhandled = vi.fn();
        process.on("unhandledRejection", unhandled);
        try {
            let fail = (_: Error) => {};
            const late = new Promise<string>((_, reject) => (fail = reject));
            const settled = settleWithin(late, 2500);
            await vi.advanceTimersByTimeAsync(2500);
            expect(await settled).toEqual({ status: "timeout" });
            fail(new Error("too late"));
            vi.useRealTimers();
            await new Promise((r) => setTimeout(r, 10));
            expect(unhandled).not.toHaveBeenCalled();
        } finally {
            process.off("unhandledRejection", unhandled);
        }
    });
});
