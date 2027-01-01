import { describe, expect, it } from "vitest";
import { groupByDay } from "./notificationGroups";

const DAY = 24 * 60 * 60 * 1000;
const dayLabel = (ts: number) => `day ${Math.floor(ts / DAY)}`;

describe("groupByDay", () => {
    it("puts neighbours of the same day under one label, in order", () => {
        const late = { ts: 2 * DAY + 500 };
        const early = { ts: 2 * DAY + 100 };
        const yesterday = { ts: DAY + 900 };

        expect(groupByDay([late, early, yesterday], dayLabel)).toEqual([
            { label: "day 2", items: [late, early] },
            { label: "day 1", items: [yesterday] },
        ]);
    });

    it("returns no groups for an empty list", () => {
        expect(groupByDay([], dayLabel)).toEqual([]);
    });
});
