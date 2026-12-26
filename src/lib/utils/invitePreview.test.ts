import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
    MAX_PREVIEWS,
    MAX_PREVIEWS_PER_SENDER,
    MAX_PREVIEW_CHARS,
    addInvitePreview,
    buildInvitePreview,
    clearInvitePreviews,
    clipPreview,
    invitePreviewFor,
    loadInvitePreviews,
    parseInvitePreview,
    removeInvitePreview,
    storeInvitePreview,
    type InvitePreviews,
} from "./invitePreview";

const from = (sender: string, at = 1, body = "hi") => ({ sender, body, at });

describe("preview content", () => {
    it("flattens whitespace and cuts long text at a whole character", () => {
        expect(clipPreview("  a\n\n b ")).toBe("a b");
        const long = clipPreview("😀".repeat(MAX_PREVIEW_CHARS + 5));
        expect([...long]).toHaveLength(MAX_PREVIEW_CHARS);
        expect(long.endsWith("😀…")).toBe(true);
    });

    it("sends nothing for a message without text", () => {
        expect(buildInvitePreview("!r:x", " \n ")).toBeNull();
    });

    it("round-trips, and limits what a sender can make us keep", () => {
        expect(parseInvitePreview(buildInvitePreview("!r:x", "hey"))).toEqual({
            roomId: "!r:x",
            body: "hey",
        });
        const huge = parseInvitePreview({
            room_id: "!r:x",
            body: "a".repeat(100_000),
        });
        expect(huge?.body.length).toBe(MAX_PREVIEW_CHARS);
    });

    it.each([
        null,
        "x",
        {},
        { room_id: "!r:x" },
        { room_id: "!r:x", body: 1 },
        { room_id: "!r:x", body: "  " },
        { room_id: "r", body: "hi" },
        { room_id: "!" + "r".repeat(300), body: "hi" },
    ])("rejects %j", (content) => {
        expect(parseInvitePreview(content)).toBeNull();
    });
});

describe("invitePreviewFor", () => {
    it("shows a preview only on an invite from its sender", () => {
        const previews = { "!r:x": from("@a:x") };
        expect(invitePreviewFor(previews, "!r:x", "@a:x")).toBe("hi");
        expect(invitePreviewFor(previews, "!r:x", "@b:x")).toBeNull();
        expect(invitePreviewFor(previews, "!r:x", null)).toBeNull();
        expect(invitePreviewFor(previews, "!other:x", "@a:x")).toBeNull();
    });
});

describe("addInvitePreview", () => {
    it("keeps the first preview for a room", () => {
        const first = addInvitePreview({}, "!r:x", from("@a:x"));
        expect(addInvitePreview(first, "!r:x", from("@b:x", 2))).toBe(first);
    });

    it("caps previews per sender without touching other senders", () => {
        let p: InvitePreviews = { "!friend:x": from("@friend:x", 0) };
        for (let i = 1; i <= 20; i++)
            p = addInvitePreview(p, `!${i}:x`, from("@spam:x", i));
        expect(Object.keys(p)).toHaveLength(MAX_PREVIEWS_PER_SENDER + 1);
        expect(p["!friend:x"]).toBeDefined();
        expect(p["!20:x"]).toBeDefined();
    });

    it("caps the total and drops old ones", () => {
        let p: InvitePreviews = {};
        for (let i = 1; i <= MAX_PREVIEWS + 5; i++)
            p = addInvitePreview(p, `!${i}:x`, from(`@${i}:x`, i));
        expect(Object.keys(p)).toHaveLength(MAX_PREVIEWS);
        const later = 100 * 24 * 60 * 60_000;
        expect(
            Object.keys(addInvitePreview(p, "!new:x", from("@n:x", later))),
        ).toEqual(["!new:x"]);
    });
});

describe("storage", () => {
    it("keeps accounts apart, and removes and clears", async () => {
        await Promise.all([
            storeInvitePreview("@me:x", "!1:x", from("@a:x")),
            storeInvitePreview("@me:x", "!2:x", from("@b:x")),
            storeInvitePreview("@alt:x", "!3:x", from("@c:x")),
        ]);
        expect(Object.keys(await loadInvitePreviews("@me:x")).sort()).toEqual([
            "!1:x",
            "!2:x",
        ]);
        expect(Object.keys(await removeInvitePreview("@me:x", "!1:x"))).toEqual(
            ["!2:x"],
        );
        await clearInvitePreviews("@me:x");
        expect(await loadInvitePreviews("@me:x")).toEqual({});
        expect(Object.keys(await loadInvitePreviews("@alt:x"))).toEqual([
            "!3:x",
        ]);
    });
});
