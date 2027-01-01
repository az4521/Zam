import { describe, expect, it } from "vitest";
import { MAX_RAIL_DMS, dmAttentionCount, railUnreadDms } from "./dmAttention";

describe("dmAttentionCount", () => {
    it("counts every unread message of a DM", () => {
        const info = { unread: true, highlight: 0, total: 4 };
        expect(dmAttentionCount(info, "default")).toBe(4);
        expect(dmAttentionCount(info, "all")).toBe(4);
    });
    it("is at least one when the server gave no count", () => {
        expect(
            dmAttentionCount({ unread: true, highlight: 0 }, "default"),
        ).toBe(1);
    });
    it("is nothing once read", () => {
        expect(
            dmAttentionCount(
                { unread: false, highlight: 0, total: 3 },
                "default",
            ),
        ).toBe(0);
    });
    it("leaves a muted or mentions-only DM alone", () => {
        const info = { unread: true, highlight: 1, total: 9 };
        expect(dmAttentionCount(info, "mute")).toBe(1);
        expect(dmAttentionCount({ ...info, highlight: 0 }, "mentions")).toBe(0);
    });
});

describe("railUnreadDms", () => {
    const dm = (id: string, count: number, ts: number) => ({ id, count, ts });
    it("shows unread DMs newest first, without those already there", () => {
        const got = railUnreadDms(
            [
                dm("a", 1, 1),
                dm("b", 2, 3),
                dm("read", 0, 9),
                dm("pinned", 1, 8),
            ],
            new Set(["pinned"]),
        );
        expect(got.map((d) => d.id)).toEqual(["b", "a"]);
    });
    it("is capped", () => {
        const many = Array.from({ length: 9 }, (_, i) => dm(`r${i}`, 1, i));
        expect(railUnreadDms(many, new Set())).toHaveLength(MAX_RAIL_DMS);
    });
});
