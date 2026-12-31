import { describe, expect, it } from "vitest";
import { intrusion } from "./settingsClearance";

const line = { left: 12, top: 100, right: 448, bottom: 144 };

describe("intrusion", () => {
    it("leaves room on the right for a block in the top-right corner", () => {
        const pill = { left: 380, top: 0, right: 433, bottom: 147 };
        expect(intrusion(line, pill)).toEqual({ left: 0, right: 76 });
    });

    it("leaves room on the left for a block on the left", () => {
        const pill = { left: 0, top: 0, right: 60, bottom: 147 };
        expect(intrusion(line, pill)).toEqual({ left: 56, right: 0 });
    });

    it("needs no room from a block beside the line", () => {
        const pill = { left: 452, top: 0, right: 470, bottom: 147 };
        expect(intrusion(line, pill)).toEqual({ left: 0, right: 0 });
    });
});
