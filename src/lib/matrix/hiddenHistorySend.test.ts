import { describe, expect, it } from "vitest";
import {
    sendMaybeHidden,
    waitForInitialEdit,
} from "$lib/matrix/hiddenHistorySend";

const ROOM = "!room:example.org";

/** A fake SDK client whose initial edit only lands when `release` is called. */
function fakeClient() {
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
        release = resolve;
    });
    const client = {
        makeTxnId: () => "T1",
        sendMessage: async () => ({ event_id: "$placeholder" }),
        sendEvent: async () => {
            await gate;
            return { event_id: "$edit" };
        },
        redactEvent: async () => ({}),
    };
    return { client, release };
}

describe("waitForInitialEdit", () => {
    it("resolves at once for an id with no pending edit", async () => {
        await expect(waitForInitialEdit("$unknown")).resolves.toBeUndefined();
    });

    it.each([
        ["server event id", "$placeholder"],
        ["bare txnId", "T1"],
        ["local echo id", `~${ROOM}:T1`],
    ])("holds until the initial edit lands, by %s", async (_label, key) => {
        const { client, release } = fakeClient();
        const id = await sendMaybeHidden(
            client as never,
            ROOM,
            { msgtype: "m.text", body: "hello" },
            { enabled: true, txnId: "T1", isCurrent: () => true },
        );
        expect(id).toBe("$placeholder");

        let done = false;
        const wait = waitForInitialEdit(key).then(() => {
            done = true;
        });
        await Promise.resolve();
        await Promise.resolve();
        expect(done).toBe(false);

        release();
        await wait;
        expect(done).toBe(true);
        // Once the edit has landed the entry is gone: later waits are instant.
        await expect(waitForInitialEdit(key)).resolves.toBeUndefined();
    });
});
