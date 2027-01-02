import { describe, expect, it, vi } from "vitest";
import { createEmojiIndexCache } from "./emojiIndexCache";

interface Emoji {
    shortcode: string;
    token?: string;
    url: string;
}
const CAT: Emoji = { shortcode: "cat", url: "1" };

function setup(emojis: Emoji[] = [CAT], maxEntries?: number) {
    const build = vi.fn(
        (_room: object | undefined, _space: string | null) => emojis,
    );
    return { build, cache: createEmojiIndexCache(build, maxEntries) };
}

describe("createEmojiIndexCache", () => {
    it("builds once for the same key", () => {
        const { build, cache } = setup();
        const owner = {};
        const room = {};
        const first = cache.get(owner, room, "!s", 1);
        expect(cache.get(owner, room, "!s", 1)).toBe(first);
        expect(build).toHaveBeenCalledTimes(1);
        expect(build).toHaveBeenCalledWith(room, "!s");
    });

    it("keeps rooms and spaces apart", () => {
        const { build, cache } = setup();
        const owner = {};
        const a = {};
        const b = {};
        const keys = [
            [a, "!s"],
            [b, "!s"],
            [a, null],
            [a, "!t"],
            [undefined, null],
        ] as const;
        for (const [room, space] of keys) cache.get(owner, room, space, 1);
        expect(build).toHaveBeenCalledTimes(5);
        for (const [room, space] of keys) cache.get(owner, room, space, 1);
        expect(build).toHaveBeenCalledTimes(5);
    });

    it("drops everything for a new version or owner", () => {
        const { build, cache } = setup();
        const owner = {};
        const a = {};
        const b = {};
        cache.get(owner, a, null, 1);
        cache.get(owner, b, null, 1);
        cache.get(owner, a, null, 2);
        expect(build).toHaveBeenCalledTimes(3);
        cache.get(owner, b, null, 2);
        expect(build).toHaveBeenCalledTimes(4);
        cache.get({}, b, null, 2);
        expect(build).toHaveBeenCalledTimes(5);
        cache.get(owner, b, null, 2);
        expect(build).toHaveBeenCalledTimes(6);
    });

    it("builds again after clear()", () => {
        const { build, cache } = setup();
        const owner = {};
        cache.get(owner, undefined, null, 1);
        cache.clear();
        cache.get(owner, undefined, null, 1);
        expect(build).toHaveBeenCalledTimes(2);
    });

    it("drops the oldest entry above the limit", () => {
        const { build, cache } = setup();
        const owner = {};
        const rooms = Array.from({ length: 9 }, () => ({}));
        for (const room of rooms) cache.get(owner, room, null, 1);
        expect(build).toHaveBeenCalledTimes(9);
        cache.get(owner, rooms[1], null, 1);
        cache.get(owner, rooms[8], null, 1);
        expect(build).toHaveBeenCalledTimes(9);
        cache.get(owner, rooms[0], null, 1);
        expect(build).toHaveBeenCalledTimes(10);
    });

    it("finds by token, the first one winning", () => {
        const packCat = { shortcode: "cat", token: "cat/pack", url: "2" };
        const list = [CAT, packCat, { shortcode: "cat", url: "3" }];
        const index = setup(list).cache.get({}, undefined, null, 1);
        expect(index.list).toBe(list);
        expect(index.byToken.get("cat")).toBe(CAT);
        expect(index.byToken.get("cat/pack")).toBe(packCat);
        expect(index.byToken.get("dog")).toBeUndefined();
        expect([...index.shortcodes]).toEqual(["cat"]);
    });
});
