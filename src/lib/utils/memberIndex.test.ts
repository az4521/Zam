import { describe, expect, it } from "vitest";
import { createMemberIndex } from "./memberIndex";

interface Member {
    userId: string;
    rawDisplayName?: string;
}
const alice: Member = { userId: "@Alice:hs", rawDisplayName: "Al B" };
const bob: Member = { userId: "@bob:hs" };

describe("createMemberIndex names", () => {
    it("matches part of a user id or a whole display name", () => {
        const index = createMemberIndex([alice, bob]);
        expect(index.names("ali")).toBe(true);
        expect(index.names("ALICE:hs")).toBe(true);
        expect(index.names("al b")).toBe(true);
        expect(index.names("zed")).toBe(false);
        expect(createMemberIndex([bob]).names("al")).toBe(false);
    });

    it("matches an empty name only when there are members", () => {
        expect(createMemberIndex([alice, bob]).names("")).toBe(true);
        expect(createMemberIndex([]).names("")).toBe(false);
    });

    it("does not match across two ids", () => {
        expect(createMemberIndex([alice, bob]).names("hs@bob")).toBe(false);
    });

    it("answers like a scan over every member", () => {
        const syllables = [
            "al",
            "Bo",
            "ce",
            "D",
            "é",
            "ß",
            "İ",
            "99",
            "-",
            "_",
        ];
        // A fixed sequence, so that a failure can be repeated.
        let seed = 7;
        const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
        const word = (max: number) =>
            Array.from(
                { length: 1 + next(max) },
                () => syllables[next(syllables.length)],
            ).join("");
        const members: Member[] = Array.from({ length: 60 }, () => ({
            userId: `@${word(4)}:hs`,
            rawDisplayName: [undefined, "", word(2), `${word(1)} ${word(1)}`][
                next(4)
            ],
        }));
        const index = createMemberIndex(members);
        const seen = new Set<boolean>();
        for (let i = 0; i < 200; i++) {
            const name = word(3);
            const expected = members.some(
                (m) =>
                    m.userId.toLowerCase().includes(name.toLowerCase()) ||
                    (m.rawDisplayName ?? "").toLowerCase() ===
                        name.toLowerCase(),
            );
            seen.add(expected);
            expect(index.names(name), name).toBe(expected);
        }
        expect(seen.size).toBe(2);
    });
});

describe("createMemberIndex search", () => {
    it("returns the first matches in member order", () => {
        const index = createMemberIndex([alice, bob]);
        expect(index.search("b", 1, null)).toEqual([alice]);
        expect(index.search("B", 8, null)).toEqual([alice, bob]);
        expect(index.search("", 8, null)).toEqual([alice, bob]);
        expect(index.search("zed", 8, null)).toEqual([]);
        expect(index.search("b", 0, null)).toEqual([]);
    });

    it("skips the excepted user without using up the limit", () => {
        const index = createMemberIndex([alice, bob]);
        expect(index.search("b", 1, "@Alice:hs")).toEqual([bob]);
    });
});
