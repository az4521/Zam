import { beforeEach, describe, expect, it } from "vitest";
import { clearAccountStorage } from "./accountStorage";

const ALICE = "@alice:example.org";
const BOB = "@bob:example.org";
const keys = () => Object.keys(localStorage).sort();

describe("clearAccountStorage", () => {
    beforeEach(() => localStorage.clear());

    it("removes message text and rooms, and keeps preferences", () => {
        localStorage.setItem(`matrix_loud_notifications:${ALICE}`, "text");
        localStorage.setItem(`scheduledMessagePreviews:${ALICE}`, "text");
        localStorage.setItem(`matrix_last_room_by_space:${ALICE}`, "room");
        localStorage.setItem(`some_future_cache:${ALICE}`, "text");
        localStorage.setItem(`settings:locale:${ALICE}`, "de");
        localStorage.setItem(`moe.crafty.matrix.sliding_sync:${ALICE}`, "1");

        clearAccountStorage(ALICE, { expired: false });

        expect(keys()).toEqual([
            `moe.crafty.matrix.sliding_sync:${ALICE}`,
            `settings:locale:${ALICE}`,
        ]);
    });

    it("leaves other accounts and shared keys alone", () => {
        localStorage.setItem(`matrix_loud_notifications:${BOB}`, "text");
        localStorage.setItem("matrix_accounts", "{}");
        clearAccountStorage(ALICE, { expired: false });
        expect(keys()).toEqual([
            "matrix_accounts",
            `matrix_loud_notifications:${BOB}`,
        ]);
    });

    it("removes the unsent messages the account wrote", () => {
        const pending = (sender: string) => JSON.stringify([{ sender }]);
        localStorage.setItem("mx_pending_events_!a", pending(ALICE));
        localStorage.setItem("mx_pending_events_!b", pending(BOB));
        clearAccountStorage(ALICE, { expired: false });
        expect(keys()).toEqual(["mx_pending_events_!b"]);
    });

    it("keeps what exists nowhere else when the session expired", () => {
        const kept = [
            `crypto:ownDeviceKey:DEV:${ALICE}`,
            "mx_pending_events_!a",
            `zam_outbox:${ALICE}`,
            `zam_widget_storage:!a|w:${ALICE}`,
        ];
        for (const key of kept)
            localStorage.setItem(key, JSON.stringify([{ sender: ALICE }]));
        localStorage.setItem(`matrix_loud_notifications:${ALICE}`, "text");
        clearAccountStorage(ALICE, { expired: true });
        expect(keys()).toEqual(kept);
    });
});
