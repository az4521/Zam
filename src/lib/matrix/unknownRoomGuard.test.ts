import { describe, it, expect, vi } from "vitest";
import { ClientEvent, MatrixClient } from "matrix-js-sdk";
import { guardUnknownRooms } from "./unknownRoomGuard";

type Room = { roomId: string };

function rig(state: () => Promise<unknown> = async () => ({})) {
    const rooms = new Map<string, Room>();
    const listeners = new Set<(room: Room) => void>();
    const encrypt = vi.fn(async (..._args: unknown[]) => {});
    const client = {
        getRoom: (id: string) => rooms.get(id) ?? null,
        on: (_: string, cb: (room: Room) => void) => listeners.add(cb),
        off: (_: string, cb: (room: Room) => void) => listeners.delete(cb),
        getStateEvent: vi.fn(state),
        encryptEventIfNeeded: encrypt,
    };
    guardUnknownRooms(client as never, 20);
    const event = (type = "m.room.message") => ({
        getType: () => type,
        getRoomId: () => "!r",
        isEncrypted: () => false,
    });
    const send = client.encryptEventIfNeeded as (
        ...args: unknown[]
    ) => Promise<void>;
    return { rooms, listeners, encrypt, client, event, send };
}

describe("guardUnknownRooms", () => {
    it("wraps a method the SDK still has", () => {
        expect(ClientEvent.Room).toBe("Room");
        expect(
            typeof (
                MatrixClient.prototype as unknown as Record<string, unknown>
            ).encryptEventIfNeeded,
        ).toBe("function");
    });

    it("leaves a send to a known room alone", async () => {
        const r = rig();
        const event = r.event();
        await r.send(event, { roomId: "!r" }, true);
        expect(r.encrypt).toHaveBeenCalledWith(event, { roomId: "!r" }, true);
    });

    it("waits for the room, then encrypts for it", async () => {
        const r = rig();
        const event = r.event();
        const sent = r.send(event, undefined);
        await Promise.resolve();
        expect(r.encrypt).not.toHaveBeenCalled();
        for (const cb of [...r.listeners]) cb({ roomId: "!r" });
        await sent;
        expect(r.encrypt).toHaveBeenCalledWith(event, { roomId: "!r" }, false);
        expect(r.listeners.size).toBe(0);
    });

    it("uses a room that arrived since the send began", async () => {
        const r = rig();
        r.rooms.set("!r", { roomId: "!r" });
        const event = r.event();
        await r.send(event, undefined);
        expect(r.encrypt).toHaveBeenCalledWith(event, { roomId: "!r" }, false);
    });

    it("refuses when the room stays unknown and is encrypted", async () => {
        const r = rig();
        await expect(r.send(r.event(), undefined)).rejects.toThrow();
        expect(r.encrypt).not.toHaveBeenCalled();
    });

    it("refuses when the server cannot say", async () => {
        const r = rig(async () => {
            throw { errcode: "M_FORBIDDEN" };
        });
        await expect(r.send(r.event(), undefined)).rejects.toThrow();
    });

    it("sends when the server says the room is not encrypted", async () => {
        const r = rig(async () => {
            throw { errcode: "M_NOT_FOUND" };
        });
        await expect(r.send(r.event(), undefined)).resolves.toBeUndefined();
    });

    it("does not hold up reactions and redactions", async () => {
        const r = rig();
        await r.send(r.event("m.reaction"), undefined);
        await r.send(r.event("m.room.redaction"), undefined);
        expect(r.encrypt).toHaveBeenCalledTimes(2);
        expect(r.client.getStateEvent).not.toHaveBeenCalled();
    });
});
