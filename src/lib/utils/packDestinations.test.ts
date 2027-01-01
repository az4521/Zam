import { describe, it, expect } from "vitest";
import {
    offersRoomPack,
    packDestinations,
    type PackLike,
} from "./packDestinations";

function pack(over: Partial<PackLike> & { name: string }): PackLike {
    return { images: [], ...over };
}

describe("packDestinations", () => {
    it("keeps only editable room packs that have a room and a state key", () => {
        const out = packDestinations([
            pack({ name: "ok", roomId: "!a", stateKey: "x", editable: true }),
            pack({ name: "readonly", roomId: "!b", stateKey: "y" }),
            pack({ name: "noroom", stateKey: "z", editable: true }),
            pack({ name: "nokey", roomId: "!c", editable: true }),
        ]);
        expect(out.map((d) => d.name)).toEqual(["ok"]);
    });

    it("accepts an empty state key", () => {
        const out = packDestinations([
            pack({
                name: "default",
                roomId: "!a",
                stateKey: "",
                editable: true,
            }),
        ]);
        expect(out).toHaveLength(1);
        expect(out[0]!.stateKey).toBe("");
        expect(out[0]!.key).toBe("!a|");
    });

    it("dedupes by room and state key, keeping the first", () => {
        const out = packDestinations([
            pack({ name: "first", roomId: "!a", stateKey: "", editable: true }),
            pack({ name: "again", roomId: "!a", stateKey: "", editable: true }),
            pack({
                name: "other key",
                roomId: "!a",
                stateKey: "k",
                editable: true,
            }),
        ]);
        expect(out.map((d) => d.name)).toEqual(["first", "other key"]);
    });

    it("puts the room's own packs before inherited ones", () => {
        const out = packDestinations([
            pack({
                name: "from space",
                roomId: "!s",
                stateKey: "",
                editable: true,
                inherited: true,
                sourceName: "Space",
            }),
            pack({ name: "own", roomId: "!a", stateKey: "", editable: true }),
        ]);
        expect(out.map((d) => d.name)).toEqual(["own", "from space"]);
    });

    it("adds the source name to the label only when names clash", () => {
        const out = packDestinations([
            pack({ name: "Art", roomId: "!a", stateKey: "", editable: true }),
            pack({
                name: "Art",
                roomId: "!s",
                stateKey: "",
                editable: true,
                inherited: true,
                sourceName: "Space",
            }),
            pack({
                name: "Memes",
                roomId: "!s",
                stateKey: "m",
                editable: true,
                inherited: true,
                sourceName: "Space",
            }),
        ]);
        expect(out.map((d) => d.label)).toEqual([
            "Art",
            "Art (Space)",
            "Memes",
        ]);
    });

    it("lists the shortcodes already in the pack as taken names", () => {
        const out = packDestinations([
            pack({
                name: "p",
                roomId: "!a",
                stateKey: "",
                editable: true,
                images: [{ shortcode: "cat" }, { shortcode: "dog" }],
            }),
        ]);
        expect(out[0]!.takenNames).toEqual(["cat", "dog"]);
    });
});

describe("offersRoomPack", () => {
    it("offers a pack that has images", () => {
        expect(offersRoomPack(2, {})).toBe(true);
    });

    it("offers an empty pack that still has pack info", () => {
        expect(offersRoomPack(0, { pack: { display_name: "New" } })).toBe(true);
    });

    it("does not offer a deleted pack (empty content)", () => {
        expect(offersRoomPack(0, {})).toBe(false);
    });

    it("does not offer an empty pack object or missing content", () => {
        expect(offersRoomPack(0, { pack: {} })).toBe(false);
        expect(offersRoomPack(0, undefined)).toBe(false);
        expect(offersRoomPack(0, null)).toBe(false);
    });
});
