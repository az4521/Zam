import { describe, expect, it } from "vitest";
import {
    MAX_QUOTE_LENGTH,
    quotedText,
    replyLine,
    replyTargetId,
} from "./replyQuote";

const reply = (rel: object) => ({ body: "x", "m.relates_to": rel });

describe("replyTargetId", () => {
    it("finds a reply, in a thread too", () => {
        const to = { "m.in_reply_to": { event_id: "$a" } };
        expect(replyTargetId(reply(to))).toBe("$a");
        expect(
            replyTargetId(
                reply({ ...to, rel_type: "m.thread", event_id: "$root" }),
            ),
        ).toBe("$a");
    });

    it("ignores a thread's fallback and anything malformed", () => {
        expect(
            replyTargetId(
                reply({
                    rel_type: "m.thread",
                    is_falling_back: true,
                    "m.in_reply_to": { event_id: "$a" },
                }),
            ),
        ).toBeNull();
        for (const c of [
            null,
            {},
            reply({ "m.in_reply_to": null }),
            reply({ "m.in_reply_to": { event_id: 3 } }),
        ])
            expect(replyTargetId(c)).toBeNull();
    });
});

describe("quotedText", () => {
    const text = (body: string) =>
        quotedText("m.room.message", { msgtype: "m.text", body });

    it("puts the text on one line, without its own quote", () => {
        expect(text("> <@a:b> old\n\nnew\n  text")).toBe("new text");
    });

    it("shortens long text without cutting an emoji in half", () => {
        const long = text("😀".repeat(200));
        expect([...long]).toHaveLength(MAX_QUOTE_LENGTH + 1);
        expect(long.endsWith("😀…")).toBe(true);
    });

    it("names media, or shows its caption", () => {
        const image = { msgtype: "m.image", body: "a.png" };
        expect(quotedText("m.room.message", image)).toBe("Image");
        expect(
            quotedText("m.room.message", {
                ...image,
                body: "look",
                filename: "a.png",
            }),
        ).toBe("look");
        expect(quotedText("m.sticker", { body: "cat" })).toBe("Sticker");
    });

    it("is empty for what can't be read", () => {
        expect(quotedText("m.room.encrypted", { body: "x" })).toBe("");
        expect(quotedText("m.room.message", {})).toBe("");
        expect(
            quotedText("m.room.message", {
                body: "_",
                "moe.crafty.hidden_history": true,
            }),
        ).toBe("");
        expect(replyLine("Bob", "")).toBe("↩ Bob");
    });
});
