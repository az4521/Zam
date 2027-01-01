import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
    MAX_PREVIEWS,
    MAX_PREVIEWS_PER_SENDER,
    MAX_PREVIEW_CHARS,
    applyInvitePreview,
    buildInvitePreview,
    buildInvitePreviewDeletion,
    clearInvitePreviews,
    clipPreview,
    invitePreviewFor,
    loadInvitePreviews,
    parseInvitePreview,
    removeInvitePreview,
    storeInvitePreview,
    type InvitePreviewUpdate,
    type InvitePreviews,
} from "./invitePreview";

const from = (sender: string, at = 1, body = "hi") => ({ sender, body, at });
const update = (
    roomId: string,
    more: Partial<InvitePreviewUpdate> = {},
): InvitePreviewUpdate => ({
    kind: "new",
    roomId,
    body: "hi",
    eventId: "$1",
    ts: 1,
    ...more,
});

describe("preview content", () => {
    it("flattens whitespace and cuts long text at a whole character", () => {
        expect(clipPreview("  a\n\n b ")).toBe("a b");
        const long = clipPreview("😀".repeat(MAX_PREVIEW_CHARS + 5));
        expect([...long]).toHaveLength(MAX_PREVIEW_CHARS);
        expect(long.endsWith("😀…")).toBe(true);
    });

    it("sends nothing for a message without text", () => {
        expect(buildInvitePreview("!r:x", " \n ", "$1", 5)).toBeNull();
    });

    it("round-trips, and limits what a sender can make us keep", () => {
        expect(
            parseInvitePreview(buildInvitePreview("!r:x", "hey", "$1", 5)),
        ).toEqual(update("!r:x", { body: "hey", ts: 5 }));
        expect(
            parseInvitePreview(buildInvitePreview("!r:x", "hey", "$1", 5, true))
                ?.kind,
        ).toBe("edit");
        expect(
            parseInvitePreview(buildInvitePreviewDeletion("!r:x", "$1", 5)),
        ).toEqual(update("!r:x", { kind: "delete", body: "", ts: 5 }));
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
        { room_id: "!r:x", deleted: true },
        { room_id: "!r:x", body: "hi", edit: true },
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

describe("applyInvitePreview", () => {
    const apply = (
        p: InvitePreviews,
        sender: string,
        u: InvitePreviewUpdate,
        now = 1,
    ) => applyInvitePreview(p, sender, u, now);
    const shown = (p: InvitePreviews) => invitePreviewFor(p, "!r:x", "@a:x");
    const first = apply({}, "@a:x", update("!r:x"));

    it("keeps the first preview for a room", () => {
        for (const sender of ["@a:x", "@b:x"])
            expect(
                apply(first, sender, update("!r:x", { eventId: "$2" })),
            ).toBe(first);
    });

    it("takes a deleted message back, for good", () => {
        const gone = apply(
            first,
            "@a:x",
            update("!r:x", { kind: "delete", body: "" }),
        );
        expect(shown(gone)).toBeNull();
        expect(gone["!r:x"].body).toBe("");
        for (const kind of ["new", "edit"] as const)
            expect(
                shown(apply(gone, "@a:x", update("!r:x", { kind, ts: 9 }))),
            ).toBeNull();
    });

    it("lets a deletion win when it arrives first", () => {
        const early = apply(
            {},
            "@a:x",
            update("!r:x", { kind: "delete", body: "" }),
        );
        expect(shown(apply(early, "@a:x", update("!r:x")))).toBeNull();
        // It was for some other message: the real preview still shows.
        expect(
            shown(apply(early, "@a:x", update("!r:x", { eventId: "$2" }))),
        ).toBe("hi");
    });

    it("follows edits, and ignores one older than what it shows", () => {
        const edited = apply(
            first,
            "@a:x",
            update("!r:x", { kind: "edit", body: "new", ts: 5 }),
        );
        expect(shown(edited)).toBe("new");
        expect(
            apply(
                edited,
                "@a:x",
                update("!r:x", { kind: "edit", body: "old", ts: 4 }),
            ),
        ).toBe(edited);
        expect(apply({}, "@a:x", update("!r:x", { kind: "edit" }))).toEqual({});
    });

    it("ignores changes to other messages or by other senders", () => {
        for (const kind of ["edit", "delete"] as const) {
            const ts = 9;
            expect(apply(first, "@b:x", update("!r:x", { kind, ts }))).toBe(
                first,
            );
            expect(
                apply(
                    first,
                    "@a:x",
                    update("!r:x", { kind, ts, eventId: "$2" }),
                ),
            ).toBe(first);
        }
    });

    it("deletes a 1.70.0 preview, which has no event id", () => {
        const old = { "!r:x": from("@a:x") };
        expect(
            shown(apply(old, "@a:x", update("!r:x", { kind: "delete" }))),
        ).toBeNull();
    });

    it("caps previews per sender without touching other senders", () => {
        let p: InvitePreviews = { "!friend:x": from("@friend:x", 0) };
        for (let i = 1; i <= 20; i++)
            p = apply(p, "@spam:x", update(`!${i}:x`), i);
        expect(Object.keys(p)).toHaveLength(MAX_PREVIEWS_PER_SENDER + 1);
        expect(p["!friend:x"]).toBeDefined();
        expect(p["!20:x"]).toBeDefined();
    });

    it("caps the total and drops old ones", () => {
        let p: InvitePreviews = {};
        for (let i = 1; i <= MAX_PREVIEWS + 5; i++)
            p = apply(p, `@${i}:x`, update(`!${i}:x`), i);
        expect(Object.keys(p)).toHaveLength(MAX_PREVIEWS);
        const later = 100 * 24 * 60 * 60_000;
        expect(Object.keys(apply(p, "@n:x", update("!new:x"), later))).toEqual([
            "!new:x",
        ]);
    });
});

describe("storage", () => {
    it("keeps accounts apart, and removes and clears", async () => {
        await Promise.all([
            storeInvitePreview("@me:x", "@a:x", update("!1:x")),
            storeInvitePreview("@me:x", "@b:x", update("!2:x")),
            storeInvitePreview("@alt:x", "@c:x", update("!3:x")),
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
