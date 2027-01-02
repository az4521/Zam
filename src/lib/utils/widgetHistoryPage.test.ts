import { describe, it, expect } from "vitest";
import { historyPageSize } from "./widgetHistoryPage";

describe("historyPageSize", () => {
    it("asks for few events when it checks the top of cached history", () => {
        const req = { cached: true, exact: false, wanted: 50 };
        expect(historyPageSize({ ...req, pages: 0 })).toBe(100);
        expect(historyPageSize({ ...req, pages: 1 })).toBe(1000);
        expect(
            historyPageSize({
                cached: true,
                exact: true,
                wanted: 600,
                pages: 0,
            }),
        ).toBe(100);
    });

    it("asks for what is wanted when every event matches", () => {
        const req = { cached: false, exact: true, pages: 0 };
        expect(historyPageSize({ ...req, wanted: 3 })).toBe(100);
        expect(historyPageSize({ ...req, wanted: 600 })).toBe(600);
        expect(historyPageSize({ ...req, wanted: Infinity })).toBe(1000);
    });

    it("starts at 500 and goes on with 1,000 when matches are mixed with others", () => {
        const req = { cached: false, exact: false, wanted: 3 };
        expect(historyPageSize({ ...req, pages: 0 })).toBe(500);
        expect(historyPageSize({ ...req, pages: 1 })).toBe(1000);
    });
});
