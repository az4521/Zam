import { describe, expect, it } from "vitest";
import {
    isDelayTooLarge,
    maxDelayFromCaps,
    pickDelayedEventsMode,
    stableDelayedItem,
} from "./delayedEvents";

const stableCap = (max_delay_ms: number, max_scheduled: number) => ({
    "m.delayed_events": { max_delay_ms, max_scheduled },
});

describe("pickDelayedEventsMode", () => {
    it("is stable when the stable capability has positive limits", () => {
        expect(pickDelayedEventsMode({}, stableCap(86_400_000, 50))).toBe(
            "stable",
        );
    });

    it("is null when the stable capability is disabled with zeros", () => {
        expect(pickDelayedEventsMode({}, stableCap(0, 50))).toBeNull();
        expect(pickDelayedEventsMode({}, stableCap(86_400_000, 0))).toBeNull();
    });

    it("is null for a stable zero even when the unstable flag is set", () => {
        expect(
            pickDelayedEventsMode(
                { "org.matrix.msc4140": true },
                stableCap(0, 0),
            ),
        ).toBeNull();
    });

    it("ignores a malformed stable capability and falls through", () => {
        expect(
            pickDelayedEventsMode(
                { "org.matrix.msc4140": true },
                {
                    "m.delayed_events": {
                        max_delay_ms: "1000",
                        max_scheduled: 5,
                    },
                },
            ),
        ).toBe("unstable");
        expect(
            pickDelayedEventsMode(
                {},
                {
                    "m.delayed_events": { max_delay_ms: 1000 },
                },
            ),
        ).toBeNull();
    });

    it("is unstable from the unstable_features flag", () => {
        expect(pickDelayedEventsMode({ "org.matrix.msc4140": true }, {})).toBe(
            "unstable",
        );
    });

    it("is unstable from the unstable capability with enabled true", () => {
        expect(
            pickDelayedEventsMode(undefined, {
                "org.matrix.msc4140.delayed_events": { enabled: true },
            }),
        ).toBe("unstable");
    });

    it("is null when the unstable flag is false or the capability disabled", () => {
        expect(
            pickDelayedEventsMode(
                { "org.matrix.msc4140": false },
                { "org.matrix.msc4140.delayed_events": { enabled: false } },
            ),
        ).toBeNull();
    });

    it("is null when nothing is advertised", () => {
        expect(pickDelayedEventsMode(undefined, {})).toBeNull();
    });
});

describe("maxDelayFromCaps", () => {
    it("reads the stable max_delay_ms", () => {
        expect(maxDelayFromCaps(stableCap(123_000, 10))).toBe(123_000);
    });

    it("is undefined when absent, zero or non-numeric", () => {
        expect(maxDelayFromCaps({})).toBeUndefined();
        expect(maxDelayFromCaps(stableCap(0, 10))).toBeUndefined();
        expect(
            maxDelayFromCaps({ "m.delayed_events": { max_delay_ms: "9" } }),
        ).toBeUndefined();
    });
});

describe("stableDelayedItem", () => {
    const body = {
        delay_id: "d1",
        room_id: "!r:x",
        type: "m.room.message",
        delay_ms: 60_000,
        delayed_since_ts: 1_000,
        content: { msgtype: "m.text", body: "hi" },
    };

    it("maps a pending timeline event", () => {
        expect(stableDelayedItem(body)).toEqual({
            delayId: "d1",
            roomId: "!r:x",
            type: "m.room.message",
            content: { msgtype: "m.text", body: "hi" },
            stateKey: undefined,
            delay: 60_000,
            runningSince: 1_000,
        });
    });

    it("keeps the state key of a state event", () => {
        expect(stableDelayedItem({ ...body, state_key: "k" })?.stateKey).toBe(
            "k",
        );
    });

    it("drops a finalised event", () => {
        expect(
            stableDelayedItem({ ...body, finalised: { finalised_ts: 5 } }),
        ).toBeNull();
    });

    it("returns null for missing required fields", () => {
        expect(stableDelayedItem({ ...body, delay_id: undefined })).toBeNull();
        expect(stableDelayedItem({ ...body, content: "x" })).toBeNull();
        expect(stableDelayedItem({ ...body, delay_ms: "1" })).toBeNull();
        expect(stableDelayedItem(null)).toBeNull();
        expect(stableDelayedItem("nope")).toBeNull();
    });
});

describe("isDelayTooLarge", () => {
    it("matches both the stable and the unstable error codes", () => {
        expect(isDelayTooLarge({ errcode: "M_DELAY_TOO_LARGE" })).toBe(true);
        expect(isDelayTooLarge({ errcode: "M_MAX_DELAY_EXCEEDED" })).toBe(true);
    });

    it("rejects other errors and non-objects", () => {
        expect(isDelayTooLarge({ errcode: "M_INVALID_PARAM" })).toBe(false);
        expect(isDelayTooLarge(new Error("x"))).toBe(false);
        expect(isDelayTooLarge(null)).toBe(false);
        expect(isDelayTooLarge("M_DELAY_TOO_LARGE")).toBe(false);
    });
});
