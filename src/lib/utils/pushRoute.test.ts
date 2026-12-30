import { describe, expect, it } from "vitest";
import {
    chooseRoute,
    fixedHops,
    parsePushRoutePref,
    pushProtection,
    pusherSpec,
    relayTestDue,
    routeHops,
    routeVapid,
    serverWebPush,
    type RouteFacts,
} from "./pushRoute";

const VAPID =
    "BNbXV88MfMI0fSxB7cDngopoviZRTbxIS0qSS-O7BZCtG04khMOn-PP2ueb_X7Aeci42n02kJ0-JJJ0uQ4ELRTs";
const UNSTABLE = "org.matrix.msc4174.webpush";
const server = { kind: UNSTABLE, vapid: VAPID } as const;
const facts: RouteFacts = {
    server,
    directFailed: false,
    decrypts: true,
    relay: true,
    ownGateway: null,
    plain: true,
};
const address = {
    userId: "@me:hs",
    endpoint: "https://push.example/up1",
    gateway: "https://push.example/_matrix/push/v1/notify",
    p256dh: "KEY",
    auth: "AUTH",
};
const ids = {
    server,
    appId: "app",
    webPushAppId: "app.webpush",
    relayUrl: "https://sygnal.example/_matrix/push/v1/notify",
    tagPayload: { default_payload: { zam_tag: "tag" } },
};

describe("serverWebPush", () => {
    it("reads both names and prefers the stable one", () => {
        const cap = { enabled: true, vapid: VAPID };
        expect(serverWebPush({ [UNSTABLE]: cap })).toEqual(server);
        expect(serverWebPush({ [UNSTABLE]: cap, "m.webpush": cap })?.kind).toBe(
            "webpush",
        );
    });

    it("needs it switched on and a real key", () => {
        for (const cap of [
            { enabled: false, vapid: VAPID },
            { vapid: VAPID },
            { enabled: true },
            { enabled: true, vapid: "nope" },
            null,
        ])
            expect(serverWebPush({ [UNSTABLE]: cap })).toBeNull();
        expect(serverWebPush(undefined)).toBeNull();
    });
});

describe("chooseRoute", () => {
    it("picks the route that shows least", () => {
        expect(chooseRoute("auto", facts)).toBe("direct");
        const without = { ...facts, server: null };
        expect(chooseRoute("auto", { ...without, ownGateway: true })).toBe(
            "gateway",
        );
        expect(chooseRoute("auto", { ...without, ownGateway: false })).toBe(
            "relay",
        );
    });

    it("leaves direct when its test push did not arrive", () => {
        const failed = { ...facts, directFailed: true };
        expect(chooseRoute("auto", failed)).toBe("relay");
        expect(chooseRoute("direct", failed)).toBe("direct");
    });

    it("keeps the old route in a shell that can't decrypt", () => {
        const old = { ...facts, decrypts: false, ownGateway: false };
        expect(chooseRoute("auto", old)).toBe("gateway");
        expect(chooseRoute("direct", old)).toBeNull();
        expect(chooseRoute("relay", old)).toBeNull();
    });

    it("never swaps a choice for another route", () => {
        expect(chooseRoute("direct", { ...facts, server: null })).toBeNull();
        expect(chooseRoute("gateway", { ...facts, plain: false })).toBeNull();
    });

    it("reads junk as automatic", () => {
        expect(parsePushRoutePref("nonsense")).toBe("auto");
        expect(parsePushRoutePref("relay")).toBe("relay");
    });
});

describe("pusherSpec", () => {
    it("builds each route's pusher", () => {
        expect(pusherSpec("direct", address, ids)).toEqual({
            kind: UNSTABLE,
            app_id: "app.webpush",
            pushkey: "KEY",
            data: {
                url: address.endpoint,
                auth: "AUTH",
                format: "event_id_only",
                ...ids.tagPayload,
            },
        });
        expect(pusherSpec("relay", address, ids)).toMatchObject({
            kind: "http",
            app_id: "app.webpush",
            pushkey: "KEY",
            data: { url: ids.relayUrl, endpoint: address.endpoint },
        });
        expect(pusherSpec("gateway", address, ids)).toMatchObject({
            kind: "http",
            app_id: "app",
            pushkey: address.endpoint,
            data: { url: address.gateway },
        });
    });

    it("asks the relay to leave out count pushes when told to", () => {
        const eventsOnly = { ...address, eventsOnly: true };
        expect(pusherSpec("relay", eventsOnly, ids)?.data.events_only).toBe(
            true,
        );
        expect(pusherSpec("relay", address, ids)?.data).not.toHaveProperty(
            "events_only",
        );
    });

    it("needs the keys to encrypt", () => {
        const bare = { ...address, p256dh: null };
        expect(pusherSpec("direct", bare, ids)).toBeNull();
        expect(pusherSpec("relay", bare, ids)).toBeNull();
        expect(pusherSpec("gateway", bare, ids)).not.toBeNull();
    });

    it("registers for the key of whoever sends", () => {
        expect(routeVapid("direct", server, "R")).toBe(VAPID);
        expect(routeVapid("relay", server, "R")).toBe("R");
        expect(routeVapid("gateway", server, "R")).toBeNull();
    });
});

describe("routeHops", () => {
    const seen = (route: "direct" | "relay" | "gateway", gateway?: string) =>
        routeHops(route, {
            homeserver: "https://hs.example",
            relayUrl: ids.relayUrl,
            endpoint: address.endpoint,
            gateway: gateway ?? address.gateway,
        })
            .slice(1, -1)
            .map((h) => [h.host, h.sees]);

    it("says who can read the ids", () => {
        expect(seen("direct")).toEqual([["push.example", "sealed"]]);
        expect(seen("relay")).toEqual([
            ["sygnal.example", "ids"],
            ["push.example", "sealed"],
        ]);
        expect(seen("gateway")).toEqual([["push.example", "ids"]]);
        expect(seen("gateway", "https://public.example/x")).toEqual([
            ["public.example", "ids"],
            ["push.example", "ids"],
        ]);
    });

    it("sums up whether it is encrypted", () => {
        const of = (route: "direct" | "relay" | "gateway") =>
            pushProtection(routeHops(route, { endpoint: address.endpoint }));
        expect(of("direct")).toBe("full");
        expect(of("relay")).toBe("partial");
        expect(of("gateway")).toBe("none");
        expect(pushProtection(fixedHops("fcm", {}))).toBe("none");
        expect(pushProtection(fixedHops("applePwa", {}))).toBe("partial");
    });

    it("calls Google by its name", () => {
        const endpoint = "https://fcm.googleapis.com/fcm/send/abc";
        expect(routeHops("relay", { endpoint })[2]).toEqual({
            role: "Google",
            host: "fcm.googleapis.com",
            sees: "sealed",
        });
    });

    it("knows the services without a choice", () => {
        const roles = (route: Parameters<typeof fixedHops>[0]) =>
            fixedHops(route, {}).map((h) => `${h.role}:${h.sees}`);
        expect(roles("fcm")).toEqual([
            "server:full",
            "relay:ids",
            "Google:ids",
            "device:full",
        ]);
        expect(roles("applePwa")[2]).toBe("Apple:sealed");
    });
});

describe("addresses from Google", () => {
    const google = { ...address, gateway: ids.relayUrl };

    it("send plain messages to the FCM token", () => {
        const plain = { ...google, fcmToken: "TOKEN" };
        expect(pusherSpec("gateway", plain, ids)).toMatchObject({
            app_id: "app",
            pushkey: "TOKEN",
            data: { url: ids.relayUrl },
        });
        expect(pusherSpec("relay", plain, ids)?.pushkey).toBe("KEY");
    });

    it("have no plain pusher before there is a token", () => {
        expect(
            pusherSpec("gateway", { ...google, fcmToken: null }, ids),
        ).toBeNull();
    });
});

describe("relayTestDue", () => {
    const DAY = 24 * 60 * 60_000;
    const test = { relay: "r", result: "ok", at: 0 } as const;

    it("tries again after a week, or a day when it failed", () => {
        expect(relayTestDue(null, "r", 0)).toBe(true);
        expect(relayTestDue(test, "r", 6 * DAY)).toBe(false);
        expect(relayTestDue(test, "r", 8 * DAY)).toBe(true);
        const slow = { ...test, result: "slow" } as const;
        expect(relayTestDue(slow, "r", DAY / 2)).toBe(false);
        expect(relayTestDue(slow, "r", 2 * DAY)).toBe(true);
    });

    it("tries another relay at once", () => {
        expect(relayTestDue(test, "other", 1)).toBe(true);
    });
});
