import { describe, it, expect } from "vitest";
import { relationsLimit, relationsServerType } from "./widgetRelations";

describe("relationsLimit", () => {
    it("uses 100 when the widget gives no limit", () => {
        expect(relationsLimit(undefined)).toBe(100);
        expect(relationsLimit(0)).toBe(100);
        expect(relationsLimit(30)).toBe(30);
        expect(relationsLimit(1000)).toBe(1000);
    });
});

describe("relationsServerType", () => {
    it("sends no event type in an encrypted room", () => {
        expect(relationsServerType("x", "m.reference", true)).toBeNull();
    });

    it("sends the event type in a plain room", () => {
        expect(relationsServerType("x", "m.reference", false)).toBe("x");
    });

    it("sends no event type without a relation type", () => {
        expect(relationsServerType("x", undefined, false)).toBeNull();
    });
});
