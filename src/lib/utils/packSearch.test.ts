import { describe, expect, it } from "vitest";
import { packNameMatcher } from "./packSearch";

const find = (query: string, ...names: string[]) =>
    names.filter(packNameMatcher(query));

describe("packNameMatcher", () => {
    it("finds the text anywhere in the name, whatever the case", () => {
        expect(find("cat", "PartyCat", "cat_jam", "dog")).toEqual([
            "PartyCat",
            "cat_jam",
        ]);
    });

    it("takes the name with its colons", () => {
        expect(find(":sad:", "sad", "happy")).toEqual(["sad"]);
    });

    it("treats spaces, dashes and underscores as the same", () => {
        const names = ["party_dog", "party-dog", "partydog"];
        for (const query of ["party dog", "party-dog", "party_dog"])
            expect(find(query, ...names)).toEqual(["party_dog", "party-dog"]);
    });

    it("keeps matching while the next word is still to be typed", () => {
        expect(find("dog ", "party_dog")).toEqual(["party_dog"]);
        expect(find("party_", "party_dog")).toEqual(["party_dog"]);
    });

    it("matches everything when there is nothing to look for", () => {
        for (const query of ["", "  ", ":", "_"])
            expect(find(query, "sad", "party_dog")).toHaveLength(2);
    });
});
