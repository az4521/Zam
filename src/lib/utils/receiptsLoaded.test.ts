import { describe, expect, it } from "vitest";
import { ReceiptsLoaded } from "./receiptsLoaded";

describe("ReceiptsLoaded", () => {
    it("treats every room as loaded when nothing gates it (classic sync)", () => {
        const r = new ReceiptsLoaded();
        expect(r.isLoaded("!a")).toBe(true);
    });

    it("holds rooms under sliding sync until their receipts step ran", () => {
        const r = new ReceiptsLoaded();
        r.gate();
        expect(r.isLoaded("!a")).toBe(false);
        expect(r.applied(["!a", "!b"])).toEqual(["!a", "!b"]);
        expect(r.isLoaded("!a")).toBe(true);
        expect(r.isLoaded("!c")).toBe(false);
    });

    it("reports only rooms that were not loaded before", () => {
        const r = new ReceiptsLoaded();
        r.gate();
        r.applied(["!a"]);
        expect(r.applied(["!a", "!b"])).toEqual(["!b"]);
    });

    it("keeps loaded rooms across a sync restart", () => {
        const r = new ReceiptsLoaded();
        r.gate();
        r.applied(["!a"]);
        r.gate();
        expect(r.isLoaded("!a")).toBe(true);
    });

    it("forgets loaded rooms on reset", () => {
        const r = new ReceiptsLoaded();
        r.gate();
        r.applied(["!a"]);
        r.reset();
        expect(r.isLoaded("!b")).toBe(true);
        r.gate();
        expect(r.isLoaded("!a")).toBe(false);
    });
});
