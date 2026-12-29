import { describe, expect, it } from "vitest";
import { chatTargetLists, type ChatTarget } from "./chatTargets";

const chat = (name: string, ts: number, isDirect = false): ChatTarget => ({
    id: `!${name.toLowerCase()}:example.org`,
    name,
    ts,
    isDirect,
});
const names = (list: ChatTarget[]) => list.map((c) => c.name);

describe("chatTargetLists", () => {
    const chats = [
        chat("Archive", 0),
        chat("Bob", 30, true),
        chat("General", 20),
        chat("Alice", 10, true),
        chat("Zebra", 40),
    ];

    it("puts the most recently active chats first", () => {
        expect(names(chatTargetLists(chats, "").all)).toEqual([
            "Zebra",
            "Bob",
            "General",
            "Alice",
            "Archive",
        ]);
    });

    it("splits direct messages from rooms, each by recency", () => {
        const { direct, rooms } = chatTargetLists(chats, " ");
        expect(names(direct)).toEqual(["Bob", "Alice"]);
        expect(names(rooms)).toEqual(["Zebra", "General", "Archive"]);
    });

    it("puts the best name match first, however old it is", () => {
        const list = [chat("Big general", 90), chat("General", 1)];
        expect(names(chatTargetLists(list, "gen").all)).toEqual([
            "General",
            "Big general",
        ]);
    });

    it("finds a room by its id", () => {
        const list = [chat("One", 1), { ...chat("Two", 2), id: "!xYz9:hs" }];
        expect(names(chatTargetLists(list, "!xyz9").all)).toEqual(["Two"]);
    });
});
