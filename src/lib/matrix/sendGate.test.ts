// The policy-refusal send gate (utils/pendingSendGate) against the real
// matrix-js-sdk Room, so an SDK upgrade that changes how addPendingEvent
// blocks behind failed echoes shows up here.
import { describe, expect, it } from "vitest";
import {
    createClient,
    EventStatus,
    MatrixEvent,
    PendingEventOrdering,
    Room,
} from "matrix-js-sdk";
import { gateLetting } from "$lib/utils/pendingSendGate";
import { isPolicyServerRejection } from "$lib/utils/policyRejection";

const ROOM = "!r:example.org";

function makeRoom(): Room {
    const client = createClient({
        baseUrl: "http://localhost.test",
        userId: "@me:example.org",
    });
    return new Room(ROOM, client, "@me:example.org", {
        pendingEventOrdering: PendingEventOrdering.Detached,
    });
}

let txn = 0;
function echo(): MatrixEvent {
    const id = `t${++txn}`;
    const ev = new MatrixEvent({
        type: "m.room.message",
        room_id: ROOM,
        sender: "@me:example.org",
        event_id: `~${ROOM}:${id}`,
        content: { msgtype: "m.text", body: id },
    });
    ev.setTxnId(id);
    ev.setStatus(EventStatus.SENDING);
    return ev;
}

function add(room: Room, ev: MatrixEvent): void {
    room.addPendingEvent(ev, ev.getTxnId()!);
}

function failWith(ev: MatrixEvent, error: unknown): void {
    ev.error = error as never;
    ev.setStatus(EventStatus.NOT_SENT);
}

const policyRefusal = {
    errcode: "M_FORBIDDEN",
    data: {
        errcode: "M_FORBIDDEN",
        error: "Event was rejected by the room's policy server.",
    },
};

describe("SDK send gate", () => {
    it("without the wrapper, a refused echo blocks the next send", () => {
        const room = makeRoom();
        const refused = echo();
        add(room, refused);
        failWith(refused, policyRefusal);
        const next = echo();
        add(room, next);
        expect(next.status).toBe(EventStatus.NOT_SENT);
    });

    it("with the wrapper, a refused echo no longer blocks", () => {
        const room = makeRoom();
        const wrapped = gateLetting(
            Room.prototype.addPendingEvent as never,
            (e) => isPolicyServerRejection(e.error),
            EventStatus.NOT_SENT,
            EventStatus.CANCELLED,
        ) as unknown as Room["addPendingEvent"];
        const refused = echo();
        add(room, refused);
        failWith(refused, policyRefusal);

        const next = echo();
        wrapped.call(room, next, next.getTxnId()!);
        expect(next.status).toBe(EventStatus.SENDING);
        // The refused echo keeps its failed row (Retry/Delete).
        expect(refused.status).toBe(EventStatus.NOT_SENT);
        expect(room.getPendingEvents()).toContain(refused);

        // An ordinary failure still holds later sends, as before.
        failWith(next, new Error("network"));
        const third = echo();
        wrapped.call(room, third, third.getTxnId()!);
        expect(third.status).toBe(EventStatus.NOT_SENT);
    });
});
