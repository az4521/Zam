import { describe, expect, it } from "vitest";
import {
    emojiToken,
    isValidImageShortcode,
    mergePackEmojis,
    toImageShortcode,
} from "./imageShortcode";

describe("isValidImageShortcode", () => {
    it("allows letters, digits, - and _ up to 100 characters", () => {
        expect(isValidImageShortcode("Cat_wave-2")).toBe(true);
        expect(isValidImageShortcode("a".repeat(100))).toBe(true);
        expect(isValidImageShortcode("a".repeat(101))).toBe(false);
        for (const bad of ["", "a.b", "a+b", "a b", "a:b", "a/b", "é"])
            expect(isValidImageShortcode(bad)).toBe(false);
    });
});

describe("toImageShortcode", () => {
    it("replaces what the grammar refuses", () => {
        expect(toImageShortcode("a.b+c d")).toBe("a_b_c_d");
        expect(toImageShortcode("..hidden!")).toBe("hidden");
        expect(toImageShortcode("ブイ")).toBe("");
        expect(toImageShortcode("x".repeat(150))).toHaveLength(100);
    });
});

describe("mergePackEmojis", () => {
    const e = (shortcode: string, n: string) => ({
        shortcode,
        mxcUrl: `mxc://h/${n}`,
    });
    it("names the pack for a second image with the same shortcode", () => {
        const out = mergePackEmojis([
            { name: "One", source: "A", emojis: [e("cat", "1")] },
            { name: "My Pack!", emojis: [e("cat", "2"), e("dog", "3")] },
            { name: "my pack", emojis: [e("cat", "4")] },
        ]);
        expect(out.map(emojiToken)).toEqual([
            "cat",
            "cat/my_pack",
            "dog",
            "cat/my_pack_2",
        ]);
        expect(out[0].source).toBe("A");
    });
    it("lists the same image under the same name once", () => {
        const packs = [
            { name: "A", emojis: [e("cat", "1")] },
            { name: "B", emojis: [e("cat", "1"), e("kitty", "1")] },
        ];
        expect(mergePackEmojis(packs).map(emojiToken)).toEqual([
            "cat",
            "kitty",
        ]);
    });
});
