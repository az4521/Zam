import { describe, expect, it } from "vitest";
import {
    BLUE_PING_KEY,
    countUnreadBluePings,
    isBluePing,
    mentionsUser,
    splitMentionCounts,
    type BluePingCandidate,
} from "./bluePing";

const ME = "@me:hs";
const OTHER = "@other:hs";

function ev(
    id: string,
    opts: {
        sender?: string;
        ts?: number;
        redacted?: boolean;
        content?: unknown;
    } = {},
): BluePingCandidate {
    return {
        id,
        sender: opts.sender ?? OTHER,
        ts: opts.ts ?? 1000,
        redacted: opts.redacted ?? false,
        content: opts.content ?? { body: "hi" },
    };
}

const blue = (userIds: string[] = [ME]) => ({
    body: "ping",
    [BLUE_PING_KEY]: true,
    "m.mentions": { user_ids: userIds },
});

describe("isBluePing", () => {
    it("matches only the top-level key set to true", () => {
        expect(isBluePing({ [BLUE_PING_KEY]: true })).toBe(true);
        expect(isBluePing({ [BLUE_PING_KEY]: "true" })).toBe(false);
        expect(isBluePing({ [BLUE_PING_KEY]: false })).toBe(false);
        expect(isBluePing({ "m.new_content": { [BLUE_PING_KEY]: true } })).toBe(
            false,
        );
        expect(isBluePing(null)).toBe(false);
        expect(isBluePing("text")).toBe(false);
    });
});

describe("mentionsUser", () => {
    it("matches user ids and @room, not other users", () => {
        expect(mentionsUser({ "m.mentions": { user_ids: [ME] } }, ME)).toBe(
            true,
        );
        expect(mentionsUser({ "m.mentions": { room: true } }, ME)).toBe(true);
        expect(mentionsUser({ "m.mentions": { user_ids: [OTHER] } }, ME)).toBe(
            false,
        );
        expect(mentionsUser({}, ME)).toBe(false);
    });
});

describe("countUnreadBluePings", () => {
    it("counts blue pings that mention me after the read marker", () => {
        const events = [
            ev("a", { content: blue() }),
            ev("b", { content: { body: "plain" } }),
            ev("c", { content: blue() }),
            ev("d", { content: blue() }),
        ];
        expect(
            countUnreadBluePings(events, { userId: ME, readUpToId: "b" }),
        ).toBe(2);
        expect(
            countUnreadBluePings(events, { userId: ME, readUpToId: null }),
        ).toBe(3);
    });

    it("skips my own, redacted, edited and non-mentioning pings", () => {
        const events = [
            ev("mine", { sender: ME, content: blue() }),
            ev("gone", { redacted: true, content: blue() }),
            ev("edit", {
                content: {
                    ...blue(),
                    "m.relates_to": { rel_type: "m.replace", event_id: "x" },
                },
            }),
            ev("elsewhere", { content: blue([OTHER]) }),
            ev("ok", { content: blue() }),
        ];
        expect(
            countUnreadBluePings(events, { userId: ME, readUpToId: null }),
        ).toBe(1);
    });

    it("counts @room blue pings", () => {
        const events = [
            ev("r", {
                content: {
                    [BLUE_PING_KEY]: true,
                    "m.mentions": { room: true },
                },
            }),
        ];
        expect(
            countUnreadBluePings(events, { userId: ME, readUpToId: null }),
        ).toBe(1);
    });

    it("falls back to the receipt timestamp when its event is not loaded", () => {
        const events = [
            ev("old", { ts: 100, content: blue() }),
            ev("new", { ts: 300, content: blue() }),
        ];
        expect(
            countUnreadBluePings(events, {
                userId: ME,
                readUpToId: "gone",
                readUpToTs: 200,
            }),
        ).toBe(1);
        // A receipt newer than every loaded event leaves nothing unread.
        expect(
            countUnreadBluePings(events, {
                userId: ME,
                readUpToId: "gone",
                readUpToTs: 999,
            }),
        ).toBe(0);
    });

    it("returns 0 for an empty timeline", () => {
        expect(countUnreadBluePings([], { userId: ME, readUpToId: null })).toBe(
            0,
        );
    });
});

describe("splitMentionCounts", () => {
    it("subtracts blue from the red total", () => {
        expect(splitMentionCounts(5, 2)).toEqual({ red: 3, blue: 2 });
        expect(splitMentionCounts(4, 0)).toEqual({ red: 4, blue: 0 });
    });

    it("shows only blue when every mention is a blue ping", () => {
        expect(splitMentionCounts(3, 3)).toEqual({ red: 0, blue: 3 });
    });

    it("still shows blue when the server highlight is 0", () => {
        expect(splitMentionCounts(0, 2)).toEqual({ red: 0, blue: 2 });
    });

    it("clamps negative and missing inputs to 0", () => {
        expect(splitMentionCounts(-1, -4)).toEqual({ red: 0, blue: 0 });
        expect(splitMentionCounts(0, 0)).toEqual({ red: 0, blue: 0 });
    });
});
