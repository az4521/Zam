import { describe, expect, it } from "vitest";
import {
    SDK_SEND_BLOCKED_MESSAGE,
    SendBlockedError,
    echoesToRetry,
    isSendBlocked,
} from "./sendBlocked";

describe("isSendBlocked", () => {
    it("recognises the SDK rejection, its message and our marker", () => {
        expect(isSendBlocked(new Error(SDK_SEND_BLOCKED_MESSAGE))).toBe(true);
        expect(isSendBlocked(SDK_SEND_BLOCKED_MESSAGE)).toBe(true);
        expect(isSendBlocked(new SendBlockedError("localized"))).toBe(true);
    });

    it("ignores other failures", () => {
        expect(isSendBlocked(new Error("Network error"))).toBe(false);
        expect(isSendBlocked("Failed to send")).toBe(false);
        expect(isSendBlocked(undefined)).toBe(false);
    });
});

describe("echoesToRetry", () => {
    it("keeps failed echoes in order, minus skipped ones", () => {
        type E = { id: string; status: string; error?: string };
        const a: E = { id: "a", status: "not_sent" };
        const b: E = { id: "b", status: "sending" };
        const c: E = { id: "c", status: "not_sent", error: "refused" };
        const d: E = { id: "d", status: "not_sent" };
        expect(
            echoesToRetry(
                [a, b, c, d],
                "not_sent",
                (e) => e.error === "refused",
            ),
        ).toEqual([a, d]);
    });
});
