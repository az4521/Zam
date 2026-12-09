import { describe, expect, it } from "vitest";
import {
    directRoomMap,
    pillLabelKey,
    resolvePillLabel,
    type PillLookups,
} from "./label";
import {
    parseMessagePermalink,
    parseRoomOrMessageLink,
    shouldPillAnchor,
} from "./links";

const lookups = (over: Partial<PillLookups> = {}): PillLookups => ({
    roomIdForAlias: (a) => (a === "#chat:hs" ? "!chat:hs" : null),
    room: (id) =>
        id === "!chat:hs"
            ? { name: "General Chat", avatarUrl: null }
            : id === "!dm:hs"
              ? { name: "Alice", avatarUrl: "https://hs/room-av" }
              : id === "!unnamed:hs"
                ? { name: "!unnamed:hs", avatarUrl: null }
                : null,
    dmUserId: (id) => (id === "!dm:hs" ? "@alice:hs" : null),
    memberAvatar: () => "https://hs/alice-av",
    spacePath: (id) => (id === "!chat:hs" ? ["Outer", "Inner"] : []),
    ...over,
});

describe("resolvePillLabel", () => {
    it("names a joined room", () => {
        expect(resolvePillLabel("!chat:hs", lookups())).toEqual({
            kind: "room",
            name: "General Chat",
            path: ["Outer", "Inner"],
        });
    });

    it("resolves an alias to its joined room", () => {
        expect(resolvePillLabel("#chat:hs", lookups())).toEqual({
            kind: "room",
            name: "General Chat",
            path: ["Outer", "Inner"],
        });
    });

    it("shows an unknown alias as the alias", () => {
        expect(resolvePillLabel("#other:hs", lookups())).toEqual({
            kind: "room",
            name: "other:hs",
            path: [],
        });
    });

    it("uses the DM partner's avatar, falling back to the room's", () => {
        expect(resolvePillLabel("!dm:hs", lookups())).toEqual({
            kind: "dm",
            name: "Alice",
            avatarUrl: "https://hs/alice-av",
        });
        expect(
            resolvePillLabel("!dm:hs", lookups({ memberAvatar: () => null })),
        ).toMatchObject({ avatarUrl: "https://hs/room-av" });
    });

    it("falls back for rooms not joined or without a name yet", () => {
        expect(resolvePillLabel("!gone:hs", lookups())).toEqual({
            kind: "unknown",
        });
        expect(resolvePillLabel("!unnamed:hs", lookups())).toEqual({
            kind: "unknown",
        });
    });

    it("does not double a leading #", () => {
        const l = lookups({
            room: () => ({ name: "#lobby", avatarUrl: null }),
        });
        expect(resolvePillLabel("!x:hs", l)).toEqual({
            kind: "room",
            name: "lobby",
            path: [],
        });
    });
});

describe("directRoomMap", () => {
    it("inverts m.direct and ignores junk", () => {
        const map = directRoomMap({
            "@a:hs": ["!1:hs", 5],
            "@b:hs": "nope",
        });
        expect([...map]).toEqual([["!1:hs", "@a:hs"]]);
        expect(directRoomMap(null).size).toBe(0);
    });
});

describe("pillLabelKey", () => {
    it("changes when the space path changes", () => {
        expect(pillLabelKey({ kind: "room", name: "a", path: ["S"] })).not.toBe(
            pillLabelKey({ kind: "room", name: "a", path: [] }),
        );
        expect(
            pillLabelKey({ kind: "room", name: "a", path: ["S", "T"] }),
        ).not.toBe(pillLabelKey({ kind: "room", name: "a", path: ["S T"] }));
    });

    it("changes when the avatar changes", () => {
        expect(
            pillLabelKey({ kind: "dm", name: "A", avatarUrl: "x" }),
        ).not.toBe(pillLabelKey({ kind: "dm", name: "A", avatarUrl: null }));
    });
});

describe("links", () => {
    const href = "https://matrix.to/#/!room:hs/$ev?via=hs";

    it("parses matrix.to and matrix: message links", () => {
        expect(parseMessagePermalink(href)).toMatchObject({
            roomOrAlias: "!room:hs",
            eventId: "$ev",
        });
        expect(parseMessagePermalink("matrix:r/chat:hs/e/ev")).toMatchObject({
            roomOrAlias: "#chat:hs",
            eventId: "$ev",
        });
        expect(parseMessagePermalink("https://matrix.to/#/!room:hs")).toBe(
            null,
        );
    });

    it("parses room links without an event, including v12 room ids", () => {
        const v12 =
            "https://matrix.to/#/%214Aj_24jnTkoXvwT_YffWEq_A4sGY6IRYh0enTbtsUdk?via=matrix.crafty.moe";
        expect(parseRoomOrMessageLink(v12)).toEqual({
            roomOrAlias: "!4Aj_24jnTkoXvwT_YffWEq_A4sGY6IRYh0enTbtsUdk",
            href: v12,
        });
        expect(parseRoomOrMessageLink("matrix:r/chat:hs")).toMatchObject({
            roomOrAlias: "#chat:hs",
        });
        expect(parseRoomOrMessageLink("matrix:u/u:hs")).toBe(null);
        expect(shouldPillAnchor(v12, v12)).toBe(true);
    });

    it("pills only raw URLs, not custom labels", () => {
        expect(shouldPillAnchor(href, href)).toBe(true);
        expect(shouldPillAnchor(href, "see here")).toBe(false);
        // A "#room" label on a room link is a room mention: pilled.
        expect(
            shouldPillAnchor(
                "https://matrix.to/#/%21r%3Ahs?via=hs",
                "#general",
            ),
        ).toBe(true);
        expect(shouldPillAnchor("matrix:r/general:hs", "#general")).toBe(true);
        // ...but not on a message link, and not a bare "#".
        expect(shouldPillAnchor(href, "#general")).toBe(false);
        expect(
            shouldPillAnchor("https://matrix.to/#/%21r%3Ahs", "# general"),
        ).toBe(false);
        expect(
            shouldPillAnchor(
                "https://matrix.to/#/@u:hs",
                "https://matrix.to/#/@u:hs",
            ),
        ).toBe(false);
    });
});
