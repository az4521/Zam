import { afterEach, describe, expect, it, vi } from "vitest";
import { warmView } from "./viewLoaders";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("warmView", () => {
    it("calls the loader once per call", () => {
        const load = vi.fn(() => Promise.resolve({}));
        warmView(load);
        expect(load).toHaveBeenCalledTimes(1);
        warmView(load);
        expect(load).toHaveBeenCalledTimes(2);
    });

    it.each([{ saveData: true }, { type: "cellular" }])(
        "loads nothing on a metered connection (%o)",
        (connection) => {
            vi.stubGlobal("navigator", { connection });
            const load = vi.fn(() => Promise.resolve({}));
            warmView(load);
            expect(load).not.toHaveBeenCalled();
        },
    );

    it("keeps a failed load silent", async () => {
        const unhandled = vi.fn();
        process.on("unhandledRejection", unhandled);
        try {
            warmView(() => Promise.reject(new Error("offline")));
            // Node reports an unhandled rejection after the microtasks.
            await new Promise((resolve) => setTimeout(resolve, 10));
            expect(unhandled).not.toHaveBeenCalled();
        } finally {
            process.off("unhandledRejection", unhandled);
        }
    });
});
