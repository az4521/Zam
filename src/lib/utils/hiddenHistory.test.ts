import { describe, expect, it } from "vitest";
import {
    HIDDEN_HISTORY_INITIAL_EDIT_KEY,
    HIDDEN_HISTORY_PLACEHOLDER_KEY,
    hiddenHistoryInitialEdit,
    hiddenHistoryPlaceholder,
} from "./hiddenHistory";
import { URL_PREVIEWS_UNSTABLE_KEY } from "./urlPreviews";

const EVENT_ID = "$placeholder:example.org";

describe("hiddenHistoryPlaceholder", () => {
    it("replaces a plain text body with the placeholder marker", () => {
        const p = hiddenHistoryPlaceholder({
            msgtype: "m.text",
            body: "secret words",
            "m.mentions": {},
        });
        expect(p).toEqual({
            msgtype: "m.text",
            body: "_",
            "m.mentions": {},
            [HIDDEN_HISTORY_PLACEHOLDER_KEY]: true,
        });
    });

    it("drops formatting from a formatted text message", () => {
        const p = hiddenHistoryPlaceholder({
            msgtype: "m.text",
            body: "**bold** secret",
            format: "org.matrix.custom.html",
            formatted_body: "<strong>bold</strong> secret",
            "m.mentions": {},
        });
        expect(p).not.toHaveProperty("format");
        expect(p).not.toHaveProperty("formatted_body");
        expect(p?.body).toBe("_");
    });

    it("keeps the reply relation", () => {
        const relates = { "m.in_reply_to": { event_id: "$orig" } };
        const p = hiddenHistoryPlaceholder({
            msgtype: "m.text",
            body: "reply",
            "m.relates_to": relates,
            "m.mentions": {},
        });
        expect(p?.["m.relates_to"]).toEqual(relates);
    });

    it("keeps the thread relation", () => {
        const relates = {
            rel_type: "m.thread",
            event_id: "$root",
            is_falling_back: true,
            "m.in_reply_to": { event_id: "$root" },
        };
        const p = hiddenHistoryPlaceholder({
            msgtype: "m.text",
            body: "in thread",
            "m.relates_to": relates,
            "m.mentions": {},
        });
        expect(p?.["m.relates_to"]).toEqual(relates);
    });

    it("keeps the full mentions on the placeholder", () => {
        const mentions = { user_ids: ["@alice:example.org"], room: true };
        const p = hiddenHistoryPlaceholder({
            msgtype: "m.text",
            body: "hi @alice",
            "m.mentions": mentions,
        });
        expect(p?.["m.mentions"]).toEqual(mentions);
    });

    it("drops URL preview hints", () => {
        const p = hiddenHistoryPlaceholder({
            msgtype: "m.text",
            body: "see https://example.org",
            [URL_PREVIEWS_UNSTABLE_KEY]: [
                { matched_url: "https://example.org" },
            ],
            "m.mentions": {},
        });
        expect(p).not.toHaveProperty(URL_PREVIEWS_UNSTABLE_KEY);
    });

    it("strips the caption from captioned media and keeps the file", () => {
        const p = hiddenHistoryPlaceholder({
            msgtype: "m.image",
            body: "a caption",
            filename: "photo.jpg",
            format: "org.matrix.custom.html",
            formatted_body: "<b>a caption</b>",
            url: "mxc://example.org/abc",
            info: { mimetype: "image/jpeg", size: 10 },
            "m.mentions": { user_ids: ["@bob:example.org"] },
        });
        expect(p).toEqual({
            msgtype: "m.image",
            body: "photo.jpg",
            url: "mxc://example.org/abc",
            info: { mimetype: "image/jpeg", size: 10 },
            "m.mentions": { user_ids: ["@bob:example.org"] },
            [HIDDEN_HISTORY_PLACEHOLDER_KEY]: true,
        });
    });

    it("returns null for uncaptioned media, which has nothing to hide", () => {
        expect(
            hiddenHistoryPlaceholder({
                msgtype: "m.file",
                body: "doc.pdf",
                url: "mxc://example.org/doc",
                "m.mentions": {},
            }),
        ).toBeNull();
    });

    it("returns null for a msgtype that is not editable", () => {
        expect(
            hiddenHistoryPlaceholder({
                msgtype: "m.location",
                body: "here",
                "m.mentions": {},
            }),
        ).toBeNull();
    });
});

describe("hiddenHistoryInitialEdit", () => {
    it("replaces the placeholder with the real text as m.replace", () => {
        const e = hiddenHistoryInitialEdit(
            { msgtype: "m.text", body: "real", "m.mentions": {} },
            EVENT_ID,
        );
        expect(e.body).toBe("* real");
        expect(e["m.relates_to"]).toEqual({
            rel_type: "m.replace",
            event_id: EVENT_ID,
        });
        expect(e["m.new_content"]).toEqual({
            msgtype: "m.text",
            body: "real",
            "m.mentions": {},
        });
        expect(e[HIDDEN_HISTORY_INITIAL_EDIT_KEY]).toBe(true);
        expect(e).not.toHaveProperty(HIDDEN_HISTORY_PLACEHOLDER_KEY);
    });

    it("prefixes formatted text and keeps it in the new content", () => {
        const e = hiddenHistoryInitialEdit(
            {
                msgtype: "m.text",
                body: "**x**",
                format: "org.matrix.custom.html",
                formatted_body: "<strong>x</strong>",
                "m.mentions": {},
            },
            EVENT_ID,
        );
        expect(e.formatted_body).toBe("* <strong>x</strong>");
        expect(e.format).toBe("org.matrix.custom.html");
        const nc = e["m.new_content"] as Record<string, unknown>;
        expect(nc.formatted_body).toBe("<strong>x</strong>");
    });

    it("removes the relation from the new content and keeps the reply target on the placeholder only", () => {
        const relates = { "m.in_reply_to": { event_id: "$orig" } };
        const e = hiddenHistoryInitialEdit(
            {
                msgtype: "m.text",
                body: "answer",
                "m.relates_to": relates,
                "m.mentions": {},
            },
            EVENT_ID,
        );
        const nc = e["m.new_content"] as Record<string, unknown>;
        expect(nc).not.toHaveProperty("m.relates_to");
        expect(e["m.relates_to"]).toEqual({
            rel_type: "m.replace",
            event_id: EVENT_ID,
        });
    });

    it("keeps thread relations off the new content", () => {
        const e = hiddenHistoryInitialEdit(
            {
                msgtype: "m.text",
                body: "thread text",
                "m.relates_to": {
                    rel_type: "m.thread",
                    event_id: "$root",
                },
                "m.mentions": {},
            },
            EVENT_ID,
        );
        const nc = e["m.new_content"] as Record<string, unknown>;
        expect(nc).not.toHaveProperty("m.relates_to");
    });

    it("leaves top-level mentions empty and keeps them in the new content", () => {
        const mentions = { user_ids: ["@alice:example.org"] };
        const e = hiddenHistoryInitialEdit(
            { msgtype: "m.text", body: "hi @alice", "m.mentions": mentions },
            EVENT_ID,
        );
        expect(e["m.mentions"]).toEqual({});
        const nc = e["m.new_content"] as Record<string, unknown>;
        expect(nc["m.mentions"]).toEqual(mentions);
    });

    it("carries the real caption and attachment for media", () => {
        const e = hiddenHistoryInitialEdit(
            {
                msgtype: "m.image",
                body: "a caption",
                filename: "photo.jpg",
                url: "mxc://example.org/abc",
                info: { mimetype: "image/jpeg" },
                "m.mentions": {},
            },
            EVENT_ID,
        );
        expect(e.body).toBe("* a caption");
        expect(e.url).toBe("mxc://example.org/abc");
        expect(e.info).toEqual({ mimetype: "image/jpeg" });
        const nc = e["m.new_content"] as Record<string, unknown>;
        expect(nc.body).toBe("a caption");
        expect(nc.filename).toBe("photo.jpg");
    });

    it("does not add a preview hint to the placeholder edit that the real content lacks", () => {
        const e = hiddenHistoryInitialEdit(
            { msgtype: "m.text", body: "plain", "m.mentions": {} },
            EVENT_ID,
        );
        expect(e).not.toHaveProperty(URL_PREVIEWS_UNSTABLE_KEY);
    });
});
