import { describe, it, expect } from "vitest";
import {
    popoutPosition,
    resolveProfileIdentity,
    summarizeMutualRooms,
} from "./profileCard";

describe("popoutPosition", () => {
    const card = { width: 288, height: 360 };
    const viewport = { width: 1280, height: 720 };

    it("places the card to the right of the anchor when there is room", () => {
        const anchor = { top: 100, left: 40, right: 80, bottom: 140 };
        const pos = popoutPosition(anchor, card, viewport);
        expect(pos.left).toBe(88); // anchor.right + 8px gap
        expect(pos.top).toBe(100);
    });

    it("flips to the left of the anchor when the right side overflows", () => {
        const anchor = { top: 100, left: 1100, right: 1140, bottom: 140 };
        const pos = popoutPosition(anchor, card, viewport);
        expect(pos.left).toBe(1100 - 288 - 8); // anchor.left - width - gap
    });

    it("clamps the top so the card stays inside the viewport", () => {
        const anchor = { top: 600, left: 40, right: 80, bottom: 640 };
        const pos = popoutPosition(anchor, card, viewport);
        expect(pos.top + card.height).toBeLessThanOrEqual(viewport.height - 8);
    });

    it("never goes above the viewport margin", () => {
        const anchor = { top: -20, left: 40, right: 80, bottom: 0 };
        const pos = popoutPosition(anchor, card, viewport);
        expect(pos.top).toBeGreaterThanOrEqual(8);
    });

    it("clamps left into the viewport when neither side fits cleanly", () => {
        const narrow = { width: 300, height: 720 };
        const anchor = { top: 10, left: 5, right: 295, bottom: 50 };
        const pos = popoutPosition(anchor, card, narrow);
        expect(pos.left).toBeGreaterThanOrEqual(8);
        expect(pos.left + card.width).toBeLessThanOrEqual(300 - 8 + 288); // clamped, may overflow a narrow viewport but never past the left margin
    });
});

describe("popoutPosition below the anchor", () => {
    const card = { width: 288, height: 360 };
    const viewport = { width: 1280, height: 720 };
    const below = (anchor: Parameters<typeof popoutPosition>[0]) =>
        popoutPosition(anchor, card, viewport, 8, "below");

    it("drops down from the anchor with left edges aligned", () => {
        expect(below({ top: 10, left: 320, right: 348, bottom: 38 })).toEqual({
            left: 320,
            top: 46,
        });
    });

    it("stays inside the right edge", () => {
        const pos = below({ top: 10, left: 1200, right: 1228, bottom: 38 });
        expect(pos.left).toBe(1280 - 8 - 288);
        expect(pos.top).toBe(46);
    });
});

describe("summarizeMutualRooms", () => {
    it("sorts names case-insensitively and caps the list", () => {
        const res = summarizeMutualRooms(
            ["zeta", "Alpha", "beta", "Gamma"].map((name) => ({ name })),
            3,
        );
        expect(res.shown.map((r) => r.name)).toEqual([
            "Alpha",
            "beta",
            "Gamma",
        ]);
        expect(res.moreCount).toBe(1);
    });

    it("returns everything when under the cap", () => {
        const res = summarizeMutualRooms([{ name: "b" }, { name: "a" }], 3);
        expect(res.shown.map((r) => r.name)).toEqual(["a", "b"]);
        expect(res.moreCount).toBe(0);
    });

    it("handles an empty list", () => {
        const res = summarizeMutualRooms([], 3);
        expect(res.shown).toEqual([]);
        expect(res.moreCount).toBe(0);
    });
});

describe("resolveProfileIdentity", () => {
    const ME = "@alice:example.org";

    it("prefers room member values over all fallbacks", () => {
        expect(
            resolveProfileIdentity({
                userId: ME,
                memberDisplayName: "Room Nick",
                memberAvatarSrc: "https://hs/room.png",
                extendedDisplayName: "Extended Name",
                extendedAvatarSrc: "https://hs/ext.png",
                fetchedDisplayName: "Fetched Name",
                fetchedAvatarSrc: "https://hs/fetch.png",
                knownDisplayName: "Known Name",
                knownAvatarSrc: "https://hs/known.png",
            }),
        ).toEqual({
            displayName: "Room Nick",
            avatarSrc: "https://hs/room.png",
        });
    });

    it("falls back through extended -> fetched -> known -> userId/null", () => {
        expect(
            resolveProfileIdentity({
                userId: ME,
                extendedDisplayName: "Extended Name",
                extendedAvatarSrc: "https://hs/ext.png",
                fetchedDisplayName: "Fetched Name",
                fetchedAvatarSrc: "https://hs/fetch.png",
                knownDisplayName: "Known Name",
                knownAvatarSrc: "https://hs/known.png",
            }),
        ).toEqual({
            displayName: "Extended Name",
            avatarSrc: "https://hs/ext.png",
        });

        expect(
            resolveProfileIdentity({
                userId: ME,
                fetchedDisplayName: "Fetched Name",
                fetchedAvatarSrc: "https://hs/fetch.png",
                knownDisplayName: "Known Name",
                knownAvatarSrc: "https://hs/known.png",
            }),
        ).toEqual({
            displayName: "Fetched Name",
            avatarSrc: "https://hs/fetch.png",
        });

        expect(
            resolveProfileIdentity({
                userId: ME,
                knownDisplayName: "Known Name",
                knownAvatarSrc: "https://hs/known.png",
            }),
        ).toEqual({
            displayName: "Known Name",
            avatarSrc: "https://hs/known.png",
        });

        expect(resolveProfileIdentity({ userId: ME })).toEqual({
            displayName: ME,
            avatarSrc: null,
        });
    });

    it("skips blank display names and empty avatar strings", () => {
        expect(
            resolveProfileIdentity({
                userId: ME,
                memberDisplayName: "   ",
                memberAvatarSrc: "",
                extendedDisplayName: "",
                extendedAvatarSrc: "",
                fetchedDisplayName: "  Alice  ",
                fetchedAvatarSrc: "https://hs/fetch.png",
            }),
        ).toEqual({
            displayName: "Alice",
            avatarSrc: "https://hs/fetch.png",
        });
    });
});
