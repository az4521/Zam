import { describe, expect, it } from "vitest";
import { quickActionModes } from "./quickActions";

describe("quickActionModes", () => {
    it("offers everything on Home", () => {
        expect(quickActionModes({ canAddToSpace: false })).toEqual([
            "create-dm",
            "create-room",
            "create-space",
            "join-room",
        ]);
    });

    it("offers a room and a sub-space in a space we can add to", () => {
        expect(
            quickActionModes({ spaceId: "!s:x", canAddToSpace: true }),
        ).toEqual(["create-room", "create-space"]);
    });

    it("offers nothing in a space we can't add to", () => {
        expect(
            quickActionModes({ spaceId: "!s:x", canAddToSpace: false }),
        ).toEqual([]);
    });

    it("offers only ways to get a new space in the space bar", () => {
        expect(
            quickActionModes({ canAddToSpace: false, compact: true }),
        ).toEqual(["create-space", "join-room"]);
    });
});
