import { describe, expect, it } from "vitest";
import { roomPlaceLabel } from "./roomPlace";

describe("roomPlaceLabel", () => {
    it("says direct message when two people are in it", () => {
        const label = roomPlaceLabel({
            isDirect: true,
            memberCount: 2,
            spacePath: [],
        });

        expect(label).toBe("Direct message");
    });

    it("counts the members when a direct chat is a group", () => {
        const label = roomPlaceLabel({
            isDirect: true,
            memberCount: 4,
            spacePath: [],
        });

        expect(label).toBe("4 members");
    });

    it("shows the space path when the room is in a sub-space", () => {
        const label = roomPlaceLabel({
            isDirect: false,
            memberCount: 9,
            spacePath: ["Trail Club", "Alps 2027"],
        });

        expect(label).toBe("Trail Club › Alps 2027");
    });

    it("counts the members when the room is in no space", () => {
        const label = roomPlaceLabel({
            isDirect: false,
            memberCount: 1,
            spacePath: [],
        });

        expect(label).toBe("1 member");
    });
});
