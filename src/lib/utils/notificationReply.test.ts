import { describe, expect, it } from "vitest";
import {
    buildNotificationReplyContent,
    threadRootOf,
} from "./notificationReply";

describe("buildNotificationReplyContent", () => {
    it("replies to the notified message and pings its author", () => {
        expect(
            buildNotificationReplyContent({
                text: "holy cow it works",
                replyTo: { eventId: "$a", senderId: "@bob:x" },
                ownUserId: "@me:x",
                ping: true,
            }),
        ).toEqual({
            msgtype: "m.text",
            body: "holy cow it works",
            "m.relates_to": { "m.in_reply_to": { event_id: "$a" } },
            "m.mentions": { user_ids: ["@bob:x"] },
        });
    });

    it("does not ping when the default is off or the author is you", () => {
        const off = buildNotificationReplyContent({
            text: "hi",
            replyTo: { eventId: "$a", senderId: "@bob:x" },
            ownUserId: "@me:x",
            ping: false,
        });
        expect(off["m.mentions"]).toEqual({});
        const self = buildNotificationReplyContent({
            text: "hi",
            replyTo: { eventId: "$a", senderId: "@me:x" },
            ownUserId: "@me:x",
            ping: true,
        });
        expect(self["m.mentions"]).toEqual({});
    });

    it("keeps a reply to a thread message in its thread", () => {
        const c = buildNotificationReplyContent({
            text: "hi",
            formattedText: "<b>hi</b>",
            replyTo: {
                eventId: "$a",
                senderId: "@bob:x",
                relatesTo: { rel_type: "m.thread", event_id: "$root" },
            },
            ownUserId: "@me:x",
            ping: true,
        });
        expect(c["m.relates_to"]).toEqual({
            rel_type: "m.thread",
            event_id: "$root",
            is_falling_back: false,
            "m.in_reply_to": { event_id: "$a" },
        });
        expect(c.format).toBe("org.matrix.custom.html");
        expect(c.formatted_body).toBe("<b>hi</b>");
    });

    it("an edit or plain reply relation is not a thread", () => {
        expect(threadRootOf({ rel_type: "m.replace", event_id: "$x" })).toBe(
            null,
        );
        expect(threadRootOf({ "m.in_reply_to": { event_id: "$x" } })).toBe(
            null,
        );
        expect(threadRootOf(null)).toBe(null);
    });

    it("without a target sends a plain message", () => {
        expect(
            buildNotificationReplyContent({ text: "hi", ping: true }),
        ).toEqual({ msgtype: "m.text", body: "hi", "m.mentions": {} });
    });
});
