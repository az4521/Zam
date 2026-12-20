import { describe, expect, it, vi } from "vitest";
import {
    badgePredicate,
    countBadgeMatches,
    mentionBadgeClass,
    mentionsUser,
    shownBadges,
    splitMentionCounts,
    sumBadgeCounts,
    type BadgeCandidate,
    type BadgePredicate,
} from "./mentionBadges";

const ME = "@me:hs";
const OTHER = "@other:hs";
const TAG = "moe.crafty.matrix.blue_ping";

function ev(
    id: string,
    opts: {
        sender?: string;
        ts?: number;
        type?: string;
        redacted?: boolean;
        content?: unknown;
    } = {},
): BadgeCandidate {
    return {
        id,
        sender: opts.sender ?? OTHER,
        ts: opts.ts ?? 1000,
        type: opts.type ?? "m.room.message",
        redacted: opts.redacted ?? false,
        content: opts.content ?? { body: "hi" },
    };
}

const mention = (userIds: string[] = [ME], extra: object = {}) => ({
    body: "ping",
    "m.mentions": { user_ids: userIds },
    ...extra,
});

const tagged = (
    value: unknown = true,
    userIds: string[] = [ME],
): Record<string, unknown> => mention(userIds, { [TAG]: value });

const isTagged: BadgePredicate = badgePredicate(
    (e) => (e.content as Record<string, unknown>)[TAG] === true,
);
const never: BadgePredicate = () => false;
const always: BadgePredicate = () => true;

function count(
    events: BadgeCandidate[],
    predicates: BadgePredicate[] = [isTagged],
    readUpToId: string | null = null,
    readUpToTs?: number | null,
): number[] {
    return countBadgeMatches(
        events,
        { userId: ME, readUpToId, readUpToTs },
        predicates,
    );
}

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
        expect(mentionsUser(null, ME)).toBe(false);
    });
});

describe("badgePredicate", () => {
    it("passes the event fields to match() and coerces to boolean", () => {
        const match = vi.fn(() => 1 as unknown as boolean);
        const p = badgePredicate(match);
        expect(
            p(ev("a", { sender: OTHER, ts: 5, type: "m.room.message" })),
        ).toBe(false);
        expect(match).toHaveBeenCalledWith({
            content: { body: "hi" },
            sender: OTHER,
            ts: 5,
            type: "m.room.message",
        });
    });

    it("treats a throwing match() as no match", () => {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        const p = badgePredicate(() => {
            throw new Error("boom");
        });
        expect(p(ev("a"))).toBe(false);
        spy.mockRestore();
    });
});

describe("countBadgeMatches", () => {
    it("counts matching mentions after the read marker", () => {
        const events = [
            ev("a", { content: tagged() }),
            ev("b", { content: { body: "plain" } }),
            ev("c", { content: tagged() }),
            ev("d", { content: tagged() }),
        ];
        expect(count(events, [isTagged], "b")).toEqual([2]);
        expect(count(events, [isTagged], null)).toEqual([3]);
    });

    it("needs a mention of the user, even when match() accepts", () => {
        const events = [
            ev("no-mention", { content: { body: "x" } }),
            ev("other-user", { content: mention([OTHER], { [TAG]: true }) }),
            ev("mine", { content: tagged() }),
        ];
        expect(count(events, [always])).toEqual([1]);
    });

    it("skips my own, redacted, edited events", () => {
        const events = [
            ev("mine", { sender: ME, content: tagged() }),
            ev("gone", { redacted: true, content: tagged() }),
            ev("edit", {
                content: {
                    ...tagged(),
                    "m.relates_to": { rel_type: "m.replace", event_id: "x" },
                },
            }),
            ev("ok", { content: tagged() }),
        ];
        expect(count(events)).toEqual([1]);
    });

    it("counts @room mentions", () => {
        const events = [
            ev("r", {
                content: { [TAG]: true, "m.mentions": { room: true } },
            }),
        ];
        expect(count(events)).toEqual([1]);
    });

    it("falls back to the receipt timestamp when its event is not loaded", () => {
        const events = [
            ev("old", { ts: 100, content: tagged() }),
            ev("new", { ts: 300, content: tagged() }),
        ];
        expect(count(events, [isTagged], "gone", 200)).toEqual([1]);
        expect(count(events, [isTagged], "gone", 999)).toEqual([0]);
    });

    it("gives an event to the first matching predicate only", () => {
        const events = [
            ev("a", { content: tagged() }),
            ev("b", { content: mention() }),
        ];
        // isTagged claims "a"; "always" would claim both, but only "b" is left.
        expect(count(events, [isTagged, always])).toEqual([1, 1]);
        expect(count(events, [always, isTagged])).toEqual([2, 0]);
        expect(count(events, [never, isTagged, always])).toEqual([0, 1, 1]);
    });

    it("returns zeros for an empty timeline or no badges", () => {
        expect(count([], [isTagged])).toEqual([0]);
        expect(count([ev("a", { content: tagged() })], [])).toEqual([]);
    });
});

describe("splitMentionCounts", () => {
    it("subtracts the badge counts from the red total", () => {
        expect(splitMentionCounts(5, [2])).toEqual({ red: 3, badges: [2] });
        expect(splitMentionCounts(4, [])).toEqual({ red: 4, badges: [] });
        expect(splitMentionCounts(6, [1, 2])).toEqual({
            red: 3,
            badges: [1, 2],
        });
    });

    it("shows only badges when every mention is badged", () => {
        expect(splitMentionCounts(3, [3])).toEqual({ red: 0, badges: [3] });
    });

    it("still shows badges when the server highlight is 0", () => {
        expect(splitMentionCounts(0, [2])).toEqual({ red: 0, badges: [2] });
    });

    it("clamps negative and missing inputs to 0", () => {
        expect(splitMentionCounts(-1, [-4, 0])).toEqual({
            red: 0,
            badges: [0, 0],
        });
        expect(splitMentionCounts(0, [0])).toEqual({ red: 0, badges: [0] });
    });
});

describe("shownBadges", () => {
    it("keeps non-zero badges with their label and colour", () => {
        const specs = [
            { label: "A", color: "accent" as const },
            { label: "B", color: "warning" as const },
            { label: "C", color: "muted" as const },
        ];
        expect(shownBadges([0, 4, 1], specs)).toEqual([
            { index: 1, count: 4, label: "B", color: "warning" },
            { index: 2, count: 1, label: "C", color: "muted" },
        ]);
        expect(shownBadges([], specs)).toEqual([]);
    });
});

describe("mentionBadgeClass", () => {
    it("maps every colour to a class pair", () => {
        expect(mentionBadgeClass("accent")).toContain("bg-zam-accent");
        expect(mentionBadgeClass("success")).toContain("bg-zam-textPositive");
        expect(mentionBadgeClass("warning")).toContain("bg-zam-warning");
        expect(mentionBadgeClass("muted")).toContain("bg-zam-textMuted");
    });
});

describe("sumBadgeCounts", () => {
    it("sums per index and treats missing entries as 0", () => {
        expect(sumBadgeCounts([[1, 2], [3], []], 3)).toEqual([4, 2, 0]);
        expect(sumBadgeCounts([], 2)).toEqual([0, 0]);
    });
});
