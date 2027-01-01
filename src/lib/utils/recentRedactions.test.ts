import { describe, expect, it } from "vitest";
import { MatrixEvent, type Room } from "matrix-js-sdk";
import { RecentRedactions } from "./recentRedactions";

const room = { roomId: "!a:x" } as Room;

const message = (id: string) =>
    new MatrixEvent({
        event_id: id,
        room_id: "!a:x",
        sender: "@a:x",
        type: "m.room.message",
        content: { msgtype: "m.text", body: "secret" },
    });

const redaction = (target: string, inContent = false, roomId = "!a:x") =>
    new MatrixEvent({
        event_id: `$r-${target}`,
        room_id: roomId,
        sender: "@a:x",
        type: "m.room.redaction",
        content: inContent ? { redacts: target } : {},
        ...(inContent ? {} : { redacts: target }),
    });

describe("RecentRedactions", () => {
    it("deletes a copy that is loaded after the deletion", () => {
        const recent = new RecentRedactions();
        expect(recent.remember(redaction("$1"))).toBe("$1");
        const [gone, kept] = [message("$1"), message("$2")];
        expect(recent.apply(room, [gone, kept])).toBe(true);
        expect(gone.isRedacted()).toBe(true);
        expect(gone.getContent().body).toBeUndefined();
        expect(kept.getContent().body).toBe("secret");
        expect(recent.apply(room, [gone, kept])).toBe(false);
    });

    it("reads the target from the content (room version 11)", () => {
        const recent = new RecentRedactions();
        expect(recent.remember(redaction("$1", true))).toBe("$1");
    });

    it("ignores other events and redactions of another room", () => {
        const recent = new RecentRedactions();
        expect(recent.remember(message("$1"))).toBeNull();
        recent.remember(redaction("$1", false, "!b:x"));
        const event = message("$1");
        expect(recent.apply(room, [event])).toBe(false);
        expect(event.isRedacted()).toBe(false);
    });

    it("forgets the oldest past its limit", () => {
        const recent = new RecentRedactions(1);
        recent.remember(redaction("$1"));
        recent.remember(redaction("$2"));
        expect(recent.apply(room, [message("$1")])).toBe(false);
        expect(recent.apply(room, [message("$2")])).toBe(true);
    });
});
