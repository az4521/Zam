import { describe, it, expect } from "vitest";
import {
    rankRoomSuggestions,
    roomTokenLabel,
    type RoomSuggestion,
} from "./roomAutocomplete";

const room = (
    roomId: string,
    name: string,
    extra: Partial<RoomSuggestion> = {},
): RoomSuggestion => ({
    roomId,
    name,
    alias: null,
    path: [],
    inActiveSpace: false,
    ...extra,
});

describe("rankRoomSuggestions", () => {
    const rooms = [
        room("!1", "off-topic"),
        room("!2", "General", { inActiveSpace: false }),
        room("!3", "general-dev", { inActiveSpace: true }),
        room("!4", "the general store"),
        room("!5", "random", { alias: "#genfun:hs" }),
        room("!6", "regenerate"),
    ];

    it("ranks prefix, word start, substring, alias", () => {
        expect(rankRoomSuggestions("gen", rooms).map((r) => r.roomId)).toEqual([
            "!3",
            "!2",
            "!4",
            "!6",
            "!5",
        ]);
    });

    it("lists everything for an empty query, open space first", () => {
        expect(rankRoomSuggestions("", rooms)[0].roomId).toBe("!3");
        expect(rankRoomSuggestions("", rooms)).toHaveLength(6);
    });

    it("caps the list", () => {
        expect(rankRoomSuggestions("", rooms, 2)).toHaveLength(2);
    });
});

describe("roomTokenLabel", () => {
    it("uses the name, without leading #", () => {
        expect(roomTokenLabel(room("!1", "#general"), [])).toBe("general");
    });

    it("uses the alias when another room shares the name", () => {
        const a = room("!1", "general", { alias: "#general:a.tld" });
        const b = room("!2", "General");
        expect(roomTokenLabel(a, [a, b])).toBe("general:a.tld");
        expect(roomTokenLabel(b, [a, b])).toBe("General");
    });

    it("falls back to the alias, then the id, for an unnamed room", () => {
        expect(roomTokenLabel(room("!1", " ", { alias: "#x:hs" }), [])).toBe(
            "x:hs",
        );
        expect(roomTokenLabel(room("!1", ""), [])).toBe("!1");
    });
});
