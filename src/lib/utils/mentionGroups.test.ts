import { describe, it, expect } from "vitest";
import {
    MENTION_GROUP_EVENT_TYPE,
    expandGroupMentions,
    findGroupMentions,
    findGroupTokenSpans,
    mergeMentionGroups,
    normalizeHandle,
    parseMentionGroup,
    groupsWithUser,
    isGroupPingOfUser,
    validateHandle,
    type MentionGroup,
} from "./mentionGroups";

const ROOM = "!room:example.org";
const SPACE = "!space:example.org";

function group(
    handle: string,
    users: string[] = ["@a:example.org"],
    sourceRoomId = ROOM,
): MentionGroup {
    return { handle, name: handle, users, sourceRoomId };
}

describe("constants", () => {
    it("uses the moe.crafty state event type", () => {
        expect(MENTION_GROUP_EVENT_TYPE).toBe("moe.crafty.mention_group");
    });
});

describe("normalizeHandle", () => {
    it("trims, lowercases and joins whitespace with dashes", () => {
        expect(normalizeHandle("  Core Team  ")).toBe("core-team");
        expect(normalizeHandle("a \t b")).toBe("a-b");
    });

    it("strips characters outside the handle alphabet", () => {
        expect(normalizeHandle("mods!@#.x")).toBe("modsx");
        expect(normalizeHandle("zoë_1-ok")).toBe("zoë_1-ok");
    });

    it("caps the result at 32 code points", () => {
        expect(normalizeHandle("a".repeat(40))).toHaveLength(32);
    });

    it("can return an empty string", () => {
        expect(normalizeHandle("@@@")).toBe("");
    });
});

describe("validateHandle", () => {
    it("accepts letters, numbers, underscore and dash", () => {
        expect(validateHandle("mods")).toBe("ok");
        expect(validateHandle("dev-ops_2")).toBe("ok");
        expect(validateHandle("zoë")).toBe("ok");
    });

    it("rejects empty, too long and punctuation handles", () => {
        expect(validateHandle("")).toBe("invalid");
        expect(validateHandle("a".repeat(33))).toBe("invalid");
        expect(validateHandle("a".repeat(32))).toBe("ok");
        expect(validateHandle("mods.team")).toBe("invalid");
        expect(validateHandle("mods team")).toBe("invalid");
    });

    it("reserves room, here and everyone, case-insensitively", () => {
        expect(validateHandle("room")).toBe("reserved");
        expect(validateHandle("here")).toBe("reserved");
        expect(validateHandle("Everyone")).toBe("reserved");
    });
});

describe("parseMentionGroup", () => {
    it("reads name and users", () => {
        const g = parseMentionGroup(
            "mods",
            { name: "Mods", users: ["@a:x"] },
            ROOM,
        );
        expect(g).toEqual({
            handle: "mods",
            name: "Mods",
            users: ["@a:x"],
            sourceRoomId: ROOM,
        });
    });

    it("treats a missing or empty users array as an empty group", () => {
        expect(
            parseMentionGroup("mods", { name: "Mods" }, ROOM)?.users,
        ).toEqual([]);
        expect(
            parseMentionGroup("mods", { name: "Mods", users: [] }, ROOM)?.users,
        ).toEqual([]);
    });

    it("rejects content that is not a group", () => {
        expect(parseMentionGroup("mods", {}, ROOM)).toBeNull();
        expect(parseMentionGroup("mods", null, ROOM)).toBeNull();
        expect(parseMentionGroup("mods", "x", ROOM)).toBeNull();
        expect(parseMentionGroup("mods", [], ROOM)).toBeNull();
        expect(parseMentionGroup("mods", { name: "" }, ROOM)).toBeNull();
        expect(parseMentionGroup("mods", { name: 3 }, ROOM)).toBeNull();
    });

    it("rejects invalid and reserved handles", () => {
        expect(parseMentionGroup("", { name: "x" }, ROOM)).toBeNull();
        expect(parseMentionGroup("a.b", { name: "x" }, ROOM)).toBeNull();
        expect(parseMentionGroup("room", { name: "x" }, ROOM)).toBeNull();
    });

    it("keeps only deduplicated, non-junk user IDs", () => {
        const g = parseMentionGroup(
            "mods",
            {
                name: "Mods",
                users: ["@a:x", "@a:x", "bob:x", "@nocolon", 42, null, "@b:y"],
            },
            ROOM,
        );
        expect(g?.users).toEqual(["@a:x", "@b:y"]);
    });
});

describe("mergeMentionGroups", () => {
    it("lets the room layer win over parent spaces", () => {
        const merged = mergeMentionGroups([
            [group("mods", ["@room:x"], ROOM)],
            [group("mods", ["@space:x"], SPACE)],
        ]);
        expect(merged).toHaveLength(1);
        expect(merged[0].users).toEqual(["@room:x"]);
        expect(merged[0].sourceRoomId).toBe(ROOM);
    });

    it("lets nearer ancestors win over farther ones", () => {
        const merged = mergeMentionGroups([
            [],
            [group("staff", ["@near:x"], "!near:x")],
            [group("staff", ["@far:x"], "!far:x")],
        ]);
        expect(merged).toHaveLength(1);
        expect(merged[0].users).toEqual(["@near:x"]);
    });

    it("treats handles case-insensitively when overriding", () => {
        const merged = mergeMentionGroups([
            [group("Mods", ["@room:x"])],
            [group("mods", ["@space:x"], SPACE)],
        ]);
        expect(merged).toHaveLength(1);
        expect(merged[0].users).toEqual(["@room:x"]);
    });

    it("sorts the result by handle", () => {
        const merged = mergeMentionGroups([
            [group("zeta"), group("alpha")],
            [group("mid")],
        ]);
        expect(merged.map((g) => g.handle)).toEqual(["alpha", "mid", "zeta"]);
    });

    it("returns an empty list for no layers", () => {
        expect(mergeMentionGroups([])).toEqual([]);
        expect(mergeMentionGroups([[], []])).toEqual([]);
    });
});

describe("findGroupMentions", () => {
    const groups = [group("mods"), group("staff")];

    it("matches a token followed by punctuation", () => {
        expect(findGroupMentions("hi @mods, look", groups)).toEqual([
            groups[0],
        ]);
        expect(findGroupMentions("@mods!", groups)).toEqual([groups[0]]);
        expect(findGroupMentions("(@mods)", groups)).toEqual([groups[0]]);
    });

    it("matches at the start and end of the text", () => {
        expect(findGroupMentions("@mods", groups)).toEqual([groups[0]]);
        expect(findGroupMentions("ping @staff", groups)).toEqual([groups[1]]);
    });

    it("does not match a longer word", () => {
        expect(findGroupMentions("@modsx", groups)).toEqual([]);
        expect(findGroupMentions("@mods_team", groups)).toEqual([]);
        expect(findGroupMentions("@mods-team", groups)).toEqual([]);
    });

    it("does not match when preceded by a word character, @ or colon", () => {
        expect(findGroupMentions("a@mods", groups)).toEqual([]);
        expect(findGroupMentions("@@mods", groups)).toEqual([]);
        expect(findGroupMentions("x:@mods", groups)).toEqual([]);
    });

    it("does not match a Matrix ID style token", () => {
        expect(findGroupMentions("@mods:server", groups)).toEqual([]);
    });

    it("matches at a sentence end followed by a dot or colon", () => {
        expect(findGroupMentions("ping @mods.", groups)).toEqual([groups[0]]);
        expect(findGroupMentions("ping @mods:", groups)).toEqual([groups[0]]);
        expect(findGroupMentions("ping @mods. then", groups)).toEqual([
            groups[0],
        ]);
    });

    it("does not match a dot or colon that continues the word", () => {
        expect(findGroupMentions("@mods.x", groups)).toEqual([]);
        expect(findGroupMentions("@mods:hs", groups)).toEqual([]);
        expect(findGroupMentions("@mods-lead", groups)).toEqual([]);
    });

    it("does not match after a slash, dot or colon in a URL-like run", () => {
        expect(findGroupMentions("http://x/@mods", groups)).toEqual([]);
        expect(findGroupMentions("x.@mods", groups)).toEqual([]);
    });

    it("matches Unicode handles and rejects them when glued to letters", () => {
        const ru = [group("модеры")];
        expect(findGroupMentions("ping @модеры", ru)).toEqual([ru[0]]);
        expect(findGroupMentions("@МОДЕРЫ, привет", ru)).toEqual([ru[0]]);
        expect(findGroupMentions("@модерыx", ru)).toEqual([]);
        expect(findGroupMentions("aмодеры @модеры", ru)).toEqual([ru[0]]);
        expect(findGroupMentions("a@модеры", ru)).toEqual([]);
    });

    it("is case-insensitive", () => {
        expect(findGroupMentions("@MODS", groups)).toEqual([groups[0]]);
        expect(findGroupMentions("@Mods hi", groups)).toEqual([groups[0]]);
    });

    it("finds a later occurrence after a rejected one", () => {
        expect(findGroupMentions("a@mods and @mods", groups)).toEqual([
            groups[0],
        ]);
    });

    it("returns groups in the order given", () => {
        expect(findGroupMentions("@staff @mods", groups)).toEqual(groups);
    });

    it("returns nothing for text without a mention", () => {
        expect(findGroupMentions("mods staff", groups)).toEqual([]);
        expect(findGroupMentions("", groups)).toEqual([]);
    });
});

describe("expandGroupMentions", () => {
    it("unions members of found groups and dedupes", () => {
        const groups = [
            group("mods", ["@a:x", "@b:x"]),
            group("staff", ["@b:x", "@c:x"]),
        ];
        expect(expandGroupMentions("@mods @staff", groups)).toEqual([
            "@a:x",
            "@b:x",
            "@c:x",
        ]);
    });

    it("includes the sender when they belong to the mentioned group", () => {
        const groups = [group("mods", ["@a:x", "@me:x"])];
        expect(expandGroupMentions("@mods", groups)).toEqual(["@a:x", "@me:x"]);
    });

    it("returns nothing when no group is mentioned", () => {
        expect(expandGroupMentions("hello", [group("mods")])).toEqual([]);
    });
});

describe("findGroupTokenSpans", () => {
    it("returns offsets of the @ and the handle, keeping the typed case", () => {
        expect(findGroupTokenSpans("hi @MODS, go", ["mods"])).toEqual([
            { start: 3, end: 8, handle: "mods" },
        ]);
    });

    it("prefers the longest handle at one position", () => {
        expect(
            findGroupTokenSpans("@mods-lead @mods", ["mods", "mods-lead"]),
        ).toEqual([
            { start: 0, end: 10, handle: "mods-lead" },
            { start: 11, end: 16, handle: "mods" },
        ]);
    });

    it("falls back to a shorter handle when the longer one does not stand alone", () => {
        expect(
            findGroupTokenSpans("@mods-lead", ["mods", "mods-lead"]),
        ).toEqual([{ start: 0, end: 10, handle: "mods-lead" }]);
        expect(findGroupTokenSpans("@mods-lea", ["mods"])).toEqual([]);
    });

    it("applies the same rule to Unicode handles and sentence-end punctuation", () => {
        expect(findGroupTokenSpans("@модеры: и @модеры.", ["модеры"])).toEqual([
            { start: 0, end: 7, handle: "модеры" },
            { start: 11, end: 18, handle: "модеры" },
        ]);
        expect(findGroupTokenSpans("@модеры:hs", ["модеры"])).toEqual([]);
    });

    it("matches a duplicate handle once, under the first spelling", () => {
        expect(findGroupTokenSpans("@Mods", ["Mods", "mods"])).toEqual([
            { start: 0, end: 5, handle: "Mods" },
        ]);
    });

    it("returns nothing without an @ or without handles", () => {
        expect(findGroupTokenSpans("mods", ["mods"])).toEqual([]);
        expect(findGroupTokenSpans("@mods", [])).toEqual([]);
        expect(findGroupTokenSpans("@mods", [""])).toEqual([]);
    });
});

describe("isGroupPingOfUser", () => {
    const ME = "@me:example.org";
    const OTHER = "@other:example.org";
    const mods = group("mods", [ME, OTHER]);
    const staff = group("staff", [OTHER]);

    it("is true for a member of a group the body pings", () => {
        expect(isGroupPingOfUser("@mods hello", [mods, staff], ME)).toBe(true);
    });

    it("is false for a group the user is not in", () => {
        expect(isGroupPingOfUser("@staff hello", [mods, staff], ME)).toBe(
            false,
        );
    });

    it("is false when no group is pinged", () => {
        expect(isGroupPingOfUser("hello mods", [mods], ME)).toBe(false);
    });

    it("counts the user's own message when they are in the group", () => {
        expect(isGroupPingOfUser("@mods hello", [mods], ME)).toBe(true);
    });

    it("needs a standalone token, not a fragment of a longer word", () => {
        expect(isGroupPingOfUser("x@mods hello", [mods], ME)).toBe(false);
        expect(isGroupPingOfUser("@modsters hello", [mods], ME)).toBe(false);
    });

    it("is false without a user id", () => {
        expect(isGroupPingOfUser("@mods hello", [mods], "")).toBe(false);
    });
});

describe("groupsWithUser", () => {
    const ME = "@me:example.org";
    it("returns the groups that list the user, in order", () => {
        const groups = [
            group("mods", [ME]),
            group("staff", ["@other:example.org"]),
            group("admins", ["@other:example.org", ME]),
        ];
        expect(groupsWithUser(groups, ME).map((g) => g.handle)).toEqual([
            "mods",
            "admins",
        ]);
    });

    it("is empty without a user id or a match", () => {
        const groups = [group("mods", [ME])];
        expect(groupsWithUser(groups, "")).toEqual([]);
        expect(groupsWithUser(groups, "@nobody:example.org")).toEqual([]);
    });
});
