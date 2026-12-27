import { describe, expect, it } from "vitest";
import { otherRoomPacks, packsUsed } from "./otherPacks";

const pack = (id: string, ...codes: string[]) => ({
    id,
    emojis: codes.map((shortcode) => ({ shortcode, from: id })),
});
const none = () => false;

describe("otherRoomPacks", () => {
    it("adds packs that are not offered yet", () => {
        const got = otherRoomPacks(
            [pack("a", "x")],
            [pack("a", "x"), pack("b", "fumo")],
            none,
        );
        expect(got.map((p) => p.id)).toEqual(["b"]);
    });
    it("never takes a name an offered or earlier pack has", () => {
        const got = otherRoomPacks(
            [pack("a", "cat")],
            [pack("b", "cat", "dog"), pack("c", "dog", "owl")],
            none,
        );
        expect(got.map((p) => p.emojis.map((e) => e.shortcode))).toEqual([
            ["dog"],
            ["owl"],
        ]);
    });
    it("never takes a standard emoji's name, and drops emptied packs", () => {
        expect(
            otherRoomPacks([], [pack("b", "smile")], (c) => c === "smile"),
        ).toEqual([]);
    });
});

describe("packsUsed", () => {
    const e = (shortcode: string, mxcUrl: string) => ({ shortcode, mxcUrl });
    const packs = [
        { id: "a", emojis: [e("cat", "mxc://x/1")] },
        { id: "b", emojis: [e("dog", "mxc://x/2"), e("owl", "mxc://x/3")] },
    ];
    it("finds each pack once", () => {
        const got = packsUsed(packs, [
            e("dog", "mxc://x/2"),
            e("owl", "mxc://x/3"),
        ]);
        expect(got.map((p) => p.id)).toEqual(["b"]);
    });
    it("ignores another image with the same name", () => {
        expect(packsUsed(packs, [e("cat", "mxc://x/9")])).toEqual([]);
        expect(packsUsed(packs, [])).toEqual([]);
    });
});
