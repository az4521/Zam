import { describe, it, expect } from "vitest";
import { countReactions, type ReactionAnnotation } from "./reactionCounts";

const ann = (over: Partial<ReactionAnnotation>): ReactionAnnotation => ({
    sender: "@a:hs",
    key: "👍",
    id: "$r1",
    status: null,
    isRedacted: false,
    ...over,
});

describe("countReactions — spec dedupe + own-reaction bookkeeping", () => {
    it("counts distinct senders of the same key", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", id: "$1" }),
                ann({ sender: "@b:hs", id: "$2" }),
                ann({ sender: "@c:hs", id: "$3" }),
            ],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 3,
                isMine: false,
                myEventId: null,
                reactorIds: ["@a:hs", "@b:hs", "@c:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("counts a duplicate (same sender + same key) only once", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", id: "$1" }),
                ann({ sender: "@a:hs", id: "$2" }), // federation dupe
                ann({ sender: "@b:hs", id: "$3" }),
            ],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 2,
                isMine: false,
                myEventId: null,
                reactorIds: ["@a:hs", "@b:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("keeps distinct keys from one sender as separate groups", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", key: "👍", id: "$1" }),
                ann({ sender: "@a:hs", key: "🎉", id: "$2" }),
            ],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 1,
                isMine: false,
                myEventId: null,
                reactorIds: ["@a:hs"],
                pending: false,
                pendingEventId: null,
            },
            {
                key: "🎉",
                count: 1,
                isMine: false,
                myEventId: null,
                reactorIds: ["@a:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("marks own reaction and records the confirmed event id", () => {
        const out = countReactions(
            [
                ann({ sender: "@b:hs", id: "$1" }),
                ann({ sender: "@me:hs", id: "$mine", status: null }),
            ],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 2,
                isMine: true,
                myEventId: "$mine",
                reactorIds: ["@b:hs", "@me:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("does not record myEventId for a still-sending own local echo", () => {
        const out = countReactions(
            [ann({ sender: "@me:hs", id: "$echo", status: "sending" })],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 1,
                isMine: true,
                myEventId: null,
                reactorIds: ["@me:hs"],
                pending: true,
                pendingEventId: null,
            },
        ]);
    });

    it("dedupes an own duplicate reaction without losing isMine/myEventId", () => {
        const out = countReactions(
            [
                ann({ sender: "@me:hs", id: "$mine", status: null }),
                ann({ sender: "@me:hs", id: "$dupe", status: null }), // dupe
            ],
            "@me:hs",
        );
        // count is 1 (deduped) but the reaction is still mine, and myEventId
        // reflects the latest confirmed own annotation just as before.
        expect(out).toEqual([
            {
                key: "👍",
                count: 1,
                isMine: true,
                myEventId: "$dupe",
                reactorIds: ["@me:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("skips redacted annotations and empty keys", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", id: "$1", isRedacted: true }),
                ann({ sender: "@b:hs", id: "$2", key: "" }),
                ann({ sender: "@c:hs", id: "$3" }),
            ],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 1,
                isMine: false,
                myEventId: null,
                reactorIds: ["@c:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("collects deduped non-null reactor ids in first-seen order", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", id: "$1" }),
                ann({ sender: "@b:hs", id: "$2" }),
                ann({ sender: "@a:hs", id: "$3" }), // federation dupe of @a
                ann({ sender: null, id: "$4" }), // unknown sender — counted, not listed
            ],
            "@me:hs",
        );
        expect(out).toHaveLength(1);
        expect(out[0].reactorIds).toEqual(["@a:hs", "@b:hs"]);
    });

    it("omits redacted and empty-key annotations from reactorIds", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", id: "$1", isRedacted: true }),
                ann({ sender: "@b:hs", id: "$2", key: "" }),
                ann({ sender: "@c:hs", id: "$3" }),
            ],
            "@me:hs",
        );
        expect(out[0].reactorIds).toEqual(["@c:hs"]);
    });
});

describe("countReactions — hostile or oversized keys", () => {
    it("skips non-string keys instead of throwing", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", id: "$1", key: 5 as unknown as string }),
                ann({
                    sender: "@b:hs",
                    id: "$2",
                    key: {} as unknown as string,
                }),
                ann({
                    sender: "@c:hs",
                    id: "$3",
                    key: null as unknown as string,
                }),
                ann({ sender: "@d:hs", id: "$4" }),
            ],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 1,
                isMine: false,
                myEventId: null,
                reactorIds: ["@d:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("skips keys longer than 256 UTF-16 units", () => {
        const out = countReactions(
            [
                ann({ sender: "@a:hs", key: "x".repeat(257) }),
                ann({ sender: "@b:hs" }),
            ],
            "@me:hs",
        );
        expect(out.map((r) => r.key)).toEqual(["👍"]);
        expect(out[0].reactorIds).toEqual(["@b:hs"]);
    });

    it("keeps a key of exactly 256 UTF-16 units", () => {
        const k = "x".repeat(256);
        const out = countReactions([ann({ key: k })], null);
        expect(out.map((r) => r.key)).toEqual([k]);
    });

    it("accumulates many reactors without losing any", () => {
        const anns = Array.from({ length: 5000 }, (_, i) =>
            ann({ sender: `@u${i}:hs`, id: `$${i}` }),
        );
        const out = countReactions(anns, null);
        expect(out).toHaveLength(1);
        expect(out[0].count).toBe(5000);
        expect(out[0].reactorIds).toHaveLength(5000);
        expect(out[0].reactorIds[4999]).toBe("@u4999:hs");
    });
});

describe("countReactions — local echoes (pending / not_sent)", () => {
    it("marks a group pending while the own reaction is only a local echo", () => {
        const out = countReactions(
            [ann({ sender: "@me:hs", id: "~echo", status: "queued" })],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 1,
                isMine: true,
                myEventId: null,
                reactorIds: ["@me:hs"],
                pending: true,
                pendingEventId: "~echo",
            },
        ]);
    });

    it("keeps a queued or encrypting echo cancellable", () => {
        for (const status of ["encrypting", "queued"]) {
            const out = countReactions(
                [ann({ sender: "@me:hs", id: "~e", status })],
                "@me:hs",
            );
            expect(out[0].pendingEventId).toBe("~e");
        }
    });

    it("does not expose a sending echo as cancellable", () => {
        const out = countReactions(
            [ann({ sender: "@me:hs", id: "~e", status: "sending" })],
            "@me:hs",
        );
        expect(out[0].pending).toBe(true);
        expect(out[0].pendingEventId).toBeNull();
    });

    it("is not pending once the server confirms an own reaction", () => {
        const out = countReactions(
            [
                ann({ sender: "@me:hs", id: "~echo", status: "sending" }),
                ann({ sender: "@me:hs", id: "$confirmed", status: null }),
            ],
            "@me:hs",
        );
        expect(out[0]).toMatchObject({
            isMine: true,
            pending: false,
            pendingEventId: null,
            myEventId: "$confirmed",
            count: 1,
        });
    });

    it("excludes a not_sent own echo entirely", () => {
        const out = countReactions(
            [ann({ sender: "@me:hs", id: "~failed", status: "not_sent" })],
            "@me:hs",
        );
        expect(out).toEqual([]);
    });

    it("a not_sent own echo does not hide a confirmed reaction of another user", () => {
        const out = countReactions(
            [
                ann({ sender: "@me:hs", id: "~failed", status: "not_sent" }),
                ann({ sender: "@b:hs", id: "$2" }),
            ],
            "@me:hs",
        );
        expect(out).toEqual([
            {
                key: "👍",
                count: 1,
                isMine: false,
                myEventId: null,
                reactorIds: ["@b:hs"],
                pending: false,
                pendingEventId: null,
            },
        ]);
    });

    it("a not_sent echo beside a pending one leaves the group pending", () => {
        const out = countReactions(
            [
                ann({ sender: "@me:hs", id: "~failed", status: "not_sent" }),
                ann({ sender: "@me:hs", id: "~retry", status: "queued" }),
            ],
            "@me:hs",
        );
        expect(out[0]).toMatchObject({
            pending: true,
            pendingEventId: "~retry",
            count: 1,
        });
    });
});
