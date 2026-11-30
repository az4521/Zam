import { describe, expect, it } from "vitest";
import { passGateWith, type GatedEvent } from "./pendingSendGate";

const refused = { errcode: "M_FORBIDDEN" };
const lets = (e: GatedEvent) => e.error === refused;

/** The SDK's check: blocked while any pending echo is NOT_SENT. */
const sdkGate = (pending: GatedEvent[]) =>
    pending.some((e) => e.status === "not_sent") ? "blocked" : "sent";

describe("passGateWith", () => {
    it("lets a send past refused echoes and restores them", () => {
        const a: GatedEvent = { status: "not_sent", error: refused };
        const pending = [a];
        expect(
            passGateWith(pending, lets, "not_sent", "cancelled", () =>
                sdkGate(pending),
            ),
        ).toBe("sent");
        expect(a.status).toBe("not_sent");
    });

    it("still blocks behind an ordinary failure", () => {
        const a: GatedEvent = { status: "not_sent", error: refused };
        const b: GatedEvent = { status: "not_sent", error: new Error("net") };
        const pending = [a, b];
        expect(
            passGateWith(pending, lets, "not_sent", "cancelled", () =>
                sdkGate(pending),
            ),
        ).toBe("blocked");
        expect(a.status).toBe("not_sent");
    });

    it("leaves other statuses alone", () => {
        const a: GatedEvent = { status: "sending", error: refused };
        passGateWith([a], lets, "not_sent", "cancelled", () => {
            expect(a.status).toBe("sending");
        });
        expect(a.status).toBe("sending");
    });

    it("restores even when the run throws", () => {
        const a: GatedEvent = { status: "not_sent", error: refused };
        expect(() =>
            passGateWith([a], lets, "not_sent", "cancelled", () => {
                throw new Error("boom");
            }),
        ).toThrow("boom");
        expect(a.status).toBe("not_sent");
    });
});
