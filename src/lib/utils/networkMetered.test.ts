import { describe, expect, it } from "vitest";
import { isMeteredConnection } from "./networkMetered";

describe("isMeteredConnection", () => {
    it("returns false when navigator or connection is unavailable", () => {
        expect(isMeteredConnection(undefined)).toBe(false);
        expect(isMeteredConnection({})).toBe(false);
    });

    it("returns true when saveData is enabled", () => {
        expect(isMeteredConnection({ connection: { saveData: true } })).toBe(
            true,
        );
    });

    it("returns true when connection type is cellular", () => {
        expect(isMeteredConnection({ connection: { type: "cellular" } })).toBe(
            true,
        );
    });

    it("returns false for wifi or ethernet without saveData", () => {
        expect(
            isMeteredConnection({
                connection: { saveData: false, type: "wifi" },
            }),
        ).toBe(false);
        expect(
            isMeteredConnection({
                connection: { saveData: false, type: "ethernet" },
            }),
        ).toBe(false);
    });
});
