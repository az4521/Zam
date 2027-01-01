import { describe, expect, it } from "vitest";
import {
    SOFT_IGNORE_RULE_PREFIX,
    isUserSoftIgnored,
    parseSoftIgnore,
    planSoftIgnoreRules,
    softIgnoreRules,
    softIgnoredRoomIds,
    withSoftIgnoreEnabled,
    withUserIgnored,
    withoutIgnoredRoom,
    withoutIgnoredServer,
} from "./softIgnore";

const ignored = (content: unknown, userId: string) =>
    isUserSoftIgnored(parseSoftIgnore(content), userId);

describe("reading the config", () => {
    const content = {
        users: {
            "@bad:x": "ignore",
            "@old:x": "deny",
            "@ok:evil:8448": "allow",
        },
        servers: { "evil:8448": "ignore" },
    };

    it("ignores listed users and servers, minus allowed users", () => {
        expect(ignored(content, "@bad:x")).toBe(true);
        expect(ignored(content, "@old:x")).toBe(true);
        expect(ignored(content, "@any:evil:8448")).toBe(true);
        expect(ignored(content, "@ok:evil:8448")).toBe(false);
        expect(ignored(content, "@any:evil")).toBe(false);
        expect(ignored(content, "@friend:x")).toBe(false);
    });

    it("does nothing when switched off", () => {
        const off = { ...content, enabled: false };
        expect(ignored(off, "@bad:x")).toBe(false);
        expect(softIgnoreRules(parseSoftIgnore(off))).toEqual([]);
        expect(
            softIgnoredRoomIds(
                parseSoftIgnore({ ...off, rooms: { "!r": "ignore" } }),
                {},
                null,
            ).size,
        ).toBe(0);
    });

    it.each([
        undefined,
        null,
        "x",
        [],
        { users: [] },
        { users: { "@a:x": 1 } },
    ])("reads %j as ignoring nobody", (bad) => {
        expect(ignored(bad, "@a:x")).toBe(false);
    });
});

describe("editing the config", () => {
    it("ignores and un-ignores, keeping what it doesn't know", () => {
        const start = { future: 1, users: { "@b:x": "allow" } };
        const on = withUserIgnored(start, "@a:x", true);
        expect(on).toEqual({
            future: 1,
            enabled: true,
            users: { "@b:x": "allow", "@a:x": "ignore" },
        });
        expect(withUserIgnored(on, "@a:x", false)).toEqual({
            ...start,
            enabled: true,
        });
    });

    it("switches the list back on when someone is added", () => {
        const on = withUserIgnored({ enabled: false }, "@a:x", true);
        expect(ignored(on, "@a:x")).toBe(true);
    });

    it("makes an exception for someone on an ignored server", () => {
        const next = withUserIgnored(
            { servers: { x: "ignore" } },
            "@a:x",
            false,
        );
        expect(ignored(next, "@a:x")).toBe(false);
        expect(ignored(next, "@b:x")).toBe(true);
    });

    it("drops rooms and servers, and toggles", () => {
        const c = { rooms: { "!r": "ignore" }, servers: { x: "ignore" } };
        expect(withoutIgnoredRoom(c, "!r").rooms).toEqual({});
        expect(withoutIgnoredServer(c, "x").servers).toEqual({});
        expect(withSoftIgnoreEnabled(c, false)).toEqual({
            ...c,
            enabled: false,
        });
    });
});

describe("softIgnoredRoomIds", () => {
    const users = { "@bad:x": "ignore" };

    it("hides ignored rooms and DMs with ignored people only", () => {
        const hidden = softIgnoredRoomIds(
            parseSoftIgnore({ users, rooms: { "!r": "ignore" } }),
            { "@bad:x": ["!dm", "!group"], "@friend:x": ["!group", "!f"] },
            "@me:x",
        );
        expect([...hidden].sort()).toEqual(["!dm", "!r"]);
    });

    it("keeps an allowed DM, and one listed under the user's own id", () => {
        const config = parseSoftIgnore({
            users,
            servers: { x: "ignore" },
            rooms: { "!dm": "allow" },
        });
        const direct = { "@bad:x": ["!dm"], "@me:x": ["!notes"] };
        expect(softIgnoredRoomIds(config, direct, "@me:x").size).toBe(0);
    });

    it("survives malformed m.direct", () => {
        const config = parseSoftIgnore({ users });
        expect(softIgnoredRoomIds(config, { "@bad:x": 3 }, null).size).toBe(0);
        expect(softIgnoredRoomIds(config, null, null).size).toBe(0);
    });
});

describe("push rules", () => {
    it("covers users and servers, with ids safe to put in a path", () => {
        expect(
            softIgnoreRules(
                parseSoftIgnore({
                    users: { "@a/b:x": "ignore" },
                    servers: { evil: "ignore" },
                }),
            ),
        ).toEqual([
            {
                ruleId: SOFT_IGNORE_RULE_PREFIX + "%40a%2Fb%3Ax",
                pattern: "@a/b:x",
            },
            { ruleId: SOFT_IGNORE_RULE_PREFIX + "evil", pattern: "*:evil" },
        ]);
    });

    it("leaves out a server that has an allowed user", () => {
        const config = parseSoftIgnore({
            users: { "@ok:evil": "allow" },
            servers: { evil: "ignore" },
        });
        expect(softIgnoreRules(config)).toEqual([]);
    });

    it("adds what is missing and removes only its own leftovers", () => {
        const id = (s: string) => SOFT_IGNORE_RULE_PREFIX + s;
        const plan = planSoftIgnoreRules(
            [".m.rule.master", "!room:x", id("gone"), id("%40a%3Ax")],
            parseSoftIgnore({
                users: { "@a:x": "ignore", "@b:x": "ignore" },
            }),
        );
        expect(plan.add.map((r) => r.pattern)).toEqual(["@b:x"]);
        expect(plan.remove).toEqual([id("gone")]);
    });
});
