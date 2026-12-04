import { describe, it, expect } from "vitest";
import {
    activeSearchToken,
    dateSuggestions,
    filterMemberSuggestions,
    filterRoomSuggestions,
    hasValueSuggestions,
    operatorSuggestions,
    applySuggestion,
} from "./searchAutocomplete";

describe("activeSearchToken", () => {
    it("returns null for empty input", () => {
        expect(activeSearchToken("", 0)).toBeNull();
    });
    it("returns null when caret is in whitespace between tokens", () => {
        expect(activeSearchToken("a h", 2)).not.toBeNull(); // caret at 'h'
        expect(activeSearchToken("a  h", 2)).toBeNull(); // caret between the spaces
    });
    it("classifies a from: token with its range", () => {
        const t = activeSearchToken("hi from:bo", 10);
        expect(t).toEqual({ kind: "from", query: "bo", start: 3, end: 10 });
    });
    it("classifies a has: token", () => {
        const t = activeSearchToken("has:im", 6);
        expect(t).toMatchObject({ kind: "has", query: "im", start: 0, end: 6 });
    });
    it("suggests operators for a bare prefix of from/has", () => {
        expect(activeSearchToken("fr", 2)).toMatchObject({
            kind: "operator",
            query: "fr",
        });
        expect(activeSearchToken("ha", 2)).toMatchObject({
            kind: "operator",
            query: "ha",
        });
    });
    it("returns null for a non-operator word", () => {
        expect(activeSearchToken("hello", 5)).toBeNull();
    });
    it("classifies before:, after:, and in: tokens and prefixes", () => {
        expect(activeSearchToken("before:2026", 11)).toMatchObject({
            kind: "before",
            query: "2026",
        });
        expect(activeSearchToken("after:2025-", 11)).toMatchObject({
            kind: "after",
            query: "2025-",
        });
        expect(activeSearchToken("in:gen", 6)).toMatchObject({
            kind: "in",
            query: "gen",
        });
        expect(activeSearchToken("bef", 3)).toMatchObject({
            kind: "operator",
            query: "bef",
        });
    });
    it("returns null for a URL token", () => {
        expect(activeSearchToken("https://x.io", 12)).toBeNull();
    });
});

describe("dateSuggestions / filterRoomSuggestions", () => {
    it("returns formatted YYYY-MM-DD presets filtered by query", () => {
        const ref = new Date(2026, 4, 15); // 2026-05-15
        expect(dateSuggestions("", ref)[0]).toEqual({
            preset: "today",
            label: "today",
            value: "2026-05-15",
        });
        expect(dateSuggestions("yest", ref)).toEqual([
            { preset: "yesterday", label: "yesterday", value: "2026-05-14" },
        ]);
    });
    it("filters rooms by id, name, or alias", () => {
        const rooms = [
            { roomId: "!1:x", name: "General", alias: "#gen:x" },
            { roomId: "!2:x", name: "Random", alias: null },
        ];
        expect(
            filterRoomSuggestions(rooms, "gen").map((r) => r.roomId),
        ).toEqual(["!1:x"]);
        expect(filterRoomSuggestions(rooms, "!2").map((r) => r.roomId)).toEqual(
            ["!2:x"],
        );
    });
});

describe("filterMemberSuggestions", () => {
    const members = [
        { userId: "@bob:x", displayName: "Bob" },
        { userId: "@alice:x", displayName: "Alice" },
        { userId: "@bobby:x", displayName: "Bobby" },
    ];
    it("matches by userId or display name", () => {
        expect(
            filterMemberSuggestions(members, "bob").map((m) => m.userId),
        ).toEqual(["@bob:x", "@bobby:x"]);
    });
    it("empty query returns all up to limit", () => {
        expect(filterMemberSuggestions(members, "", 2)).toHaveLength(2);
    });
});

describe("hasValueSuggestions", () => {
    it("prefix-filters the has values", () => {
        expect(hasValueSuggestions("i")).toEqual(["image"]);
        expect(hasValueSuggestions("")).toEqual([
            "image",
            "video",
            "file",
            "audio",
            "voice",
            "link",
        ]);
    });
});

describe("operatorSuggestions", () => {
    it("prefix-filters operators", () => {
        expect(operatorSuggestions("f")).toEqual(["from:"]);
        expect(operatorSuggestions("h")).toEqual(["has:"]);
        expect(operatorSuggestions("")).toEqual([
            "from:",
            "has:",
            "before:",
            "after:",
            "in:",
        ]);
    });
});

describe("applySuggestion", () => {
    it("replaces the token range and appends a trailing space", () => {
        const token = activeSearchToken("hi from:bo", 10)!;
        const r = applySuggestion("hi from:bo", token, "from:@bob:x");
        expect(r.text).toBe("hi from:@bob:x ");
        expect(r.caret).toBe(r.text.length);
    });
    it("replaces a mid-string token without touching the tail", () => {
        const token = activeSearchToken("has:im lunch", 6)!;
        const r = applySuggestion("has:im lunch", token, "has:image");
        expect(r.text).toBe("has:image  lunch");
        expect(r.caret).toBe("has:image ".length);
    });
    it("omits the trailing space when spaceAfter is false (operator completion)", () => {
        const token = activeSearchToken("fr", 2)!;
        const r = applySuggestion("fr", token, "from:", false);
        expect(r.text).toBe("from:");
        expect(r.caret).toBe("from:".length);
    });
});
