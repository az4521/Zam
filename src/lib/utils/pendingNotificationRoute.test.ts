import { describe, expect, it } from "vitest";
import {
    PENDING_CALL_TTL_MS,
    PENDING_ROUTE_KEY,
    PENDING_ROUTE_TTL_MS,
    peekPendingRoute,
    savePendingRoute,
    takePendingRoute,
} from "./pendingNotificationRoute";

function memoryStorage() {
    const m = new Map<string, string>();
    return {
        getItem: (k: string) => m.get(k) ?? null,
        setItem: (k: string, v: string) => void m.set(k, v),
        removeItem: (k: string) => void m.delete(k),
        has: (k: string) => m.has(k),
    };
}

const route = { userId: "@b:hs", roomId: "!room:hs", eventId: "$ev" };

describe("pending notification route", () => {
    it("hands the route to the account it was saved for, once", () => {
        const s = memoryStorage();
        savePendingRoute(s, route, 1000);
        expect(takePendingRoute(s, "@b:hs", 2000)).toEqual(route);
        expect(takePendingRoute(s, "@b:hs", 2000)).toBeNull();
    });

    it("drops a route for another account", () => {
        const s = memoryStorage();
        savePendingRoute(s, route, 1000);
        expect(takePendingRoute(s, "@a:hs", 2000)).toBeNull();
        expect(s.has(PENDING_ROUTE_KEY)).toBe(false);
    });

    it("keeps a call join only while the switch is quick", () => {
        const s = memoryStorage();
        const call = { userId: "@b:hs", roomId: "!room:hs", joinCall: true };
        savePendingRoute(s, call, 1000);
        expect(takePendingRoute(s, "@b:hs", 2000)).toEqual(call);
        savePendingRoute(s, call, 1000);
        expect(
            takePendingRoute(s, "@b:hs", 1000 + PENDING_CALL_TTL_MS + 1),
        ).toEqual({ userId: "@b:hs", roomId: "!room:hs" });
    });

    it("drops a stale route", () => {
        const s = memoryStorage();
        savePendingRoute(s, route, 1000);
        expect(
            takePendingRoute(s, "@b:hs", 1000 + PENDING_ROUTE_TTL_MS + 1),
        ).toBeNull();
    });

    it("drops malformed values and a missing user", () => {
        const s = memoryStorage();
        s.setItem(PENDING_ROUTE_KEY, "not json");
        expect(takePendingRoute(s, "@b:hs")).toBeNull();
        s.setItem(PENDING_ROUTE_KEY, JSON.stringify({ userId: "@b:hs" }));
        expect(takePendingRoute(s, "@b:hs")).toBeNull();
        savePendingRoute(s, route);
        expect(takePendingRoute(s, null)).toBeNull();
    });

    it("omits an empty event id", () => {
        const s = memoryStorage();
        savePendingRoute(s, { ...route, eventId: "" }, 1000);
        expect(takePendingRoute(s, "@b:hs", 1000)).toEqual({
            userId: "@b:hs",
            roomId: "!room:hs",
        });
    });

    it("peeks without deleting and leaves takePendingRoute unchanged", () => {
        const s = memoryStorage();
        savePendingRoute(s, route, 1000);
        expect(peekPendingRoute(s, "@b:hs", 2000)).toEqual(route);
        expect(peekPendingRoute(s, "@a:hs", 2000)).toBeNull();
        expect(
            peekPendingRoute(s, "@b:hs", 1000 + PENDING_ROUTE_TTL_MS + 1),
        ).toBeNull();
        expect(s.has(PENDING_ROUTE_KEY)).toBe(true);
        expect(takePendingRoute(s, "@b:hs", 2000)).toEqual(route);
        expect(s.has(PENDING_ROUTE_KEY)).toBe(false);
    });
});
