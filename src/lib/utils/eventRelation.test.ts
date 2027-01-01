import { describe, expect, it } from "vitest";
import { MatrixEvent } from "matrix-js-sdk";
import { originalRelation } from "./eventRelation";

const THREAD = { rel_type: "m.thread", event_id: "$root" };

async function decrypted(wire: object, clear: object): Promise<MatrixEvent> {
    const event = new MatrixEvent({
        type: "m.room.encrypted",
        event_id: "$e",
        room_id: "!r:example.org",
        sender: "@a:example.org",
        content: { algorithm: "m.megolm.v1.aes-sha2", ...wire },
    });
    await event.attemptDecryption({
        decryptEvent: async () => ({
            clearEvent: {
                type: "m.room.message",
                content: { msgtype: "m.text", body: "hi", ...clear },
            },
        }),
    } as never);
    expect(event.getType()).toBe("m.room.message");
    return event;
}

describe("originalRelation", () => {
    it("reads a relation only the encrypted wrapper has", async () => {
        const event = await decrypted({ "m.relates_to": THREAD }, {});
        expect(originalRelation(event)).toEqual(THREAD);
    });

    it("reads a relation only the decrypted content has", async () => {
        const event = await decrypted({}, { "m.relates_to": THREAD });
        expect(originalRelation(event)).toEqual(THREAD);
    });

    it("keeps a plain reply, which has no rel_type", async () => {
        const reply = { "m.in_reply_to": { event_id: "$x" } };
        const event = await decrypted(
            { "m.relates_to": reply },
            { "m.relates_to": reply },
        );
        expect(originalRelation(event)).toEqual(reply);
    });

    it("is undefined without one", async () => {
        expect(originalRelation(await decrypted({}, {}))).toBeUndefined();
    });
});
