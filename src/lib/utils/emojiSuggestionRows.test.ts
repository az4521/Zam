import { describe, it, expect } from "vitest";
import { candidateRowKeys, rowShowsImage } from "./emojiSuggestionRows";
import type { EmojiCandidate } from "./emojiAutocomplete";

const uni = (emoji: string, name: string): EmojiCandidate => ({
    kind: "unicode",
    emoji,
    name,
});
const custom = (
    shortcode: string,
    url: string,
    source?: string,
): EmojiCandidate => ({ kind: "custom", shortcode, url, source });

describe("candidateRowKeys", () => {
    it("keys a candidate the same way across renders", () => {
        const a = [uni("😀", "grinning"), custom("cat", "mxc://a/1", "r1")];
        const b = [uni("😀", "grinning"), custom("cat", "mxc://a/1", "r1")];
        expect(candidateRowKeys(a)).toEqual(candidateRowKeys(b));
    });

    it("keeps a still-present candidate's key when the list around it changes", () => {
        const before = [custom("cat", "mxc://a/1", "r1")];
        const after = [
            uni("😀", "grinning"),
            custom("cat", "mxc://a/1", "r1"),
            custom("cats", "mxc://a/2", "r1"),
        ];
        expect(candidateRowKeys(after)[1]).toBe(candidateRowKeys(before)[0]);
    });

    it("tells apart the same shortcode from two packs", () => {
        const keys = candidateRowKeys([
            custom("party", "mxc://a/1", "packA"),
            custom("party", "mxc://b/9", "packB"),
        ]);
        expect(new Set(keys).size).toBe(2);
    });

    it("disambiguates a repeat of the same image and name", () => {
        const keys = candidateRowKeys([
            custom("x", "mxc://a/1", "p"),
            custom("x", "mxc://a/1", "p"),
            custom("x", "mxc://a/1", "p"),
        ]);
        expect(new Set(keys).size).toBe(3);
        expect(keys[1].endsWith("#2")).toBe(true);
        expect(keys[2].endsWith("#3")).toBe(true);
    });

    it("gives every row a unique key even when a suffix looks like a repeat", () => {
        const keys = candidateRowKeys([
            custom("x", "u", "p"),
            custom("x", "u", "p"),
            uni("a", "a"),
        ]);
        expect(new Set(keys).size).toBe(keys.length);
    });
});

describe("rowShowsImage", () => {
    it("uses the sprite for a fresh row whose sheet is ready", () => {
        expect(rowShowsImage(false, true)).toBe(false);
    });

    it("uses the image while the sheet is not ready", () => {
        expect(rowShowsImage(false, false)).toBe(true);
    });

    it("keeps the image once shown, even when the sheet becomes ready", () => {
        expect(rowShowsImage(true, true)).toBe(true);
    });
});
