import { describe, expect, it } from "vitest";
import {
    addHiddenStickerSender,
    filterHiddenStickers,
    parseHiddenStickerSenders,
    removeHiddenStickerSender,
    serializeHiddenStickerSenders,
} from "./hiddenStickerSenders";

describe("parseHiddenStickerSenders", () => {
    it("reads an empty list for missing or malformed storage", () => {
        expect(parseHiddenStickerSenders(null)).toEqual([]);
        expect(parseHiddenStickerSenders("")).toEqual([]);
        expect(parseHiddenStickerSenders("not json")).toEqual([]);
        expect(parseHiddenStickerSenders('{"a":1}')).toEqual([]);
    });

    it("keeps only unique Matrix user id strings", () => {
        expect(
            parseHiddenStickerSenders(
                JSON.stringify(["@a:x", 3, null, "nope", "@a:x", "@b:x"]),
            ),
        ).toEqual(["@a:x", "@b:x"]);
    });
});

describe("serialize / parse round trip", () => {
    it("round trips and dedupes", () => {
        const raw = serializeHiddenStickerSenders(["@a:x", "@a:x", "@b:x"]);
        expect(parseHiddenStickerSenders(raw)).toEqual(["@a:x", "@b:x"]);
    });
});

describe("add / remove", () => {
    it("adds without duplicating and does not mutate the input", () => {
        const before = ["@a:x"];
        const after = addHiddenStickerSender(before, "@b:x");
        expect(after).toEqual(["@a:x", "@b:x"]);
        expect(before).toEqual(["@a:x"]);
        expect(addHiddenStickerSender(after, "@a:x")).toEqual(["@a:x", "@b:x"]);
    });

    it("ignores an empty user id", () => {
        expect(addHiddenStickerSender([], "")).toEqual([]);
    });

    it("removes the user and leaves others", () => {
        expect(removeHiddenStickerSender(["@a:x", "@b:x"], "@a:x")).toEqual([
            "@b:x",
        ]);
        expect(removeHiddenStickerSender(["@a:x"], "@zz:x")).toEqual(["@a:x"]);
    });
});

describe("filterHiddenStickers", () => {
    const items = [
        { eventId: "$1", sender: "@a:x" },
        { eventId: "$2", sender: "@b:x" },
        { eventId: "$3", sender: "@a:x" },
    ];

    it("returns everything when nobody is hidden", () => {
        expect(filterHiddenStickers(items, new Set())).toEqual(items);
    });

    it("drops every sticker from a hidden sender, in order", () => {
        expect(filterHiddenStickers(items, new Set(["@a:x"]))).toEqual([
            { eventId: "$2", sender: "@b:x" },
        ]);
    });
});
