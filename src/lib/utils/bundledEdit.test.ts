import { describe, expect, it } from "vitest";
import { MatrixEvent, type MatrixClient } from "matrix-js-sdk";
import { RelationsContainer } from "matrix-js-sdk/lib/models/relations-container";
import { aggregateBundledEdit } from "./bundledEdit";

const ROOM_ID = "!room:example.org";
const SENDER = "@alice:example.org";

// Only what RelationsContainer / Relations touch, backed by real SDK events.
function setup(target: MatrixEvent) {
    const room = {
        roomId: ROOM_ID,
        findEventById: (id: string) => (id === target.getId() ? target : null),
        getPendingEvent: () => null,
    };
    const client = {
        getCrypto: () => undefined,
        getRoom: () => room,
    } as unknown as MatrixClient;
    return new RelationsContainer(client, room as never);
}

function edit(id: string, ts: number, body: string): MatrixEvent {
    return new MatrixEvent({
        event_id: id,
        room_id: ROOM_ID,
        sender: SENDER,
        type: "m.room.message",
        origin_server_ts: ts,
        content: {
            "m.new_content": { msgtype: "m.text", body },
            "m.relates_to": { rel_type: "m.replace", event_id: "$target" },
            msgtype: "m.text",
            body: `* ${body}`,
        },
    });
}

/**
 * The mapper reads unsigned["m.relations"]["m.replace"] (the server's newest
 * edit, MSC3925) and makes it the target's replacement without adding it to
 * the room's Relations. A later, older edit then makes Relations pick nothing
 * and clear the bundled replacement.
 */
function targetWithBundledEdit(): {
    target: MatrixEvent;
    bundled: MatrixEvent;
} {
    const target = new MatrixEvent({
        event_id: "$target",
        room_id: ROOM_ID,
        sender: SENDER,
        type: "m.room.message",
        origin_server_ts: 1000,
        content: { msgtype: "m.text", body: "original" },
        unsigned: {
            "m.relations": {
                "m.replace": {
                    event_id: "$bundled",
                    origin_server_ts: 3000,
                    sender: SENDER,
                    content: {},
                },
            },
        },
    });
    const bundled = edit("$bundled", 3000, "bundled newest");
    target.makeReplaced(bundled);
    return { target, bundled };
}

describe("bundled m.replace edit vs older backfilled edit", () => {
    it("keeps the bundled newest edit when an older edit is aggregated later", async () => {
        const { target } = targetWithBundledEdit();
        const relations = setup(target);
        aggregateBundledEdit(relations, target);
        await relations.aggregateChildEvent(
            edit("$older", 2000, "older"),
            undefined as never,
            target,
        );
        expect(target.getContent().body).toBe("bundled newest");
    });

    it("still prefers a newer live edit over the bundled one", async () => {
        const { target } = targetWithBundledEdit();
        const relations = setup(target);
        aggregateBundledEdit(relations, target);
        await relations.aggregateChildEvent(
            edit("$live", 4000, "live newest"),
            undefined as never,
            target,
        );
        expect(target.getContent().body).toBe("live newest");
    });

    it("puts a newer known edit back when a stale bundle is mapped again", async () => {
        const { target, bundled } = targetWithBundledEdit();
        const relations = setup(target);
        aggregateBundledEdit(relations, target);
        await relations.aggregateChildEvent(
            edit("$live", 4000, "live newest"),
            undefined as never,
            target,
        );
        // What the SDK's mapper does with an old response for a known event.
        target.makeReplaced(bundled);
        expect(target.getContent().body).toBe("bundled newest");
        aggregateBundledEdit(relations, target);
        expect(target.getContent().body).toBe("live newest");
    });
});
