import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const RELAY_KEY =
    "BHDunEhVBbl-lVD3ICUfxPlIavtUGZtlMQ5fGCgkstZ-bzyINux5N_SNpoO5apHAaPNf5NSBzBIcTBWdZY1trwI";
const SERVER_KEY =
    "BNbXV88MfMI0fSxB7cDngopoviZRTbxIS0qSS-O7BZCtG04khMOn-PP2ueb_X7Aeci42n02kJ0-JJJ0uQ4ELRTs";
const ME = "@me:hs";
const APP = "moe.crafty.matrix";
/** How long a new address is left alone. */
const SETTLED = 20_000;

const native = vi.hoisted(() => ({
    listeners: {} as Record<string, (e: never) => void>,
    register: vi.fn(async (_: { vapids: Record<string, string | null> }) => {}),
    unregister: vi.fn(async (_?: unknown) => {}),
    testPush: vi.fn(async (_: { body: unknown }) => ({ result: "ok" })),
    status: {} as Record<string, unknown>,
}));
vi.mock("@capacitor/core", async (original) => ({
    ...(await original<typeof import("@capacitor/core")>()),
    Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => "android",
        isPluginAvailable: () => true,
    },
    registerPlugin: (name: string) =>
        name === "UnifiedPush"
            ? {
                  getStatus: async () => native.status,
                  register: native.register,
                  unregister: native.unregister,
                  testPush: native.testPush,
                  addListener: async (
                      event: string,
                      cb: (e: never) => void,
                  ) => {
                      native.listeners[event] = cb;
                      return { remove: async () => {} };
                  },
              }
            : new Proxy({}, { get: () => async () => ({}) }),
}));
vi.mock("@capacitor/push-notifications", () => {
    const listeners: Record<string, (e: unknown) => void> = {};
    return {
        PushNotifications: {
            checkPermissions: async () => ({ receive: "granted" }),
            requestPermissions: async () => ({ receive: "granted" }),
            addListener: (event: string, cb: (e: unknown) => void) => {
                listeners[event] = cb;
            },
            removeAllListeners: async () => {},
            register: async () => listeners.registration?.({ value: "TOKEN" }),
        },
    };
});

import { initPush, unregisterPush } from "$lib/push";
import { pushRouteState, setPushRoutePref } from "$lib/pushRoutes.svelte";
import { accountsState } from "$lib/stores/accounts.svelte";
import type { PushRoutePref } from "$lib/utils/pushRoute";

const address = (vapid: string) => ({
    userId: ME,
    endpoint: "https://fcm.googleapis.com/fcm/send/" + vapid.slice(0, 4),
    gateway: "https://matrix.gateway.unifiedpush.org/_matrix/push/v1/notify",
    p256dh: "KEY" + vapid.slice(0, 4),
    auth: "AUTH",
    vapid,
});

let leave: () => Promise<void> = async () => {};

async function start(
    pref: PushRoutePref,
    {
        direct = false,
        activated = true,
        held = null as string | null,
        server = "",
    } = {},
) {
    setPushRoutePref(pref);
    native.status = {
        distributors: [],
        fcmAvailable: true,
        fcmDistributor: APP,
        savedDistributor: held ? APP : null,
        accounts: held ? [address(held)] : [],
    };
    const pushers = new Map<string, Record<string, unknown>>();
    const client = {
        getDeviceId: () => "DEV",
        getUserId: () => ME,
        setPusher: async (p: Record<string, unknown>) => {
            if (p.kind) pushers.set(p.pushkey as string, p);
            else pushers.delete(p.pushkey as string);
        },
        getPushers: async () => ({ pushers: [...pushers.values()] }),
        http: {
            authedRequest: async (_: string, path: string) =>
                path === "/_continuwuity/server_version"
                    ? { name: server }
                    : path.endsWith("/capabilities")
                      ? {
                            capabilities: direct
                                ? {
                                      "m.webpush": {
                                          enabled: true,
                                          vapid: SERVER_KEY,
                                      },
                                  }
                                : {},
                        }
                      : {
                            pushers: [...pushers.values()].map((p) => ({
                                ...p,
                                activated,
                            })),
                        },
        },
    };
    leave = () => unregisterPush(client as never);
    await initPush(client as never);
    await vi.advanceTimersByTimeAsync(0);
    return {
        pushers,
        /** What the homeserver sends to, by pushkey. */
        pushkeys: () => [...pushers.keys()],
        askedFor: () => native.register.mock.lastCall?.[0].vapids[ME],
        /** An address from Google, by default seen until it is used. */
        async give(vapid: string, wait = SETTLED) {
            native.listeners.endpoint(address(vapid) as never);
            await vi.advanceTimersByTimeAsync(wait);
        },
    };
}

beforeEach(() => {
    vi.useFakeTimers();
    accountsState.registry.accounts = [
        { userId: ME, deviceId: "DEV", homeserverUrl: "https://hs" } as never,
    ];
    localStorage.clear();
    vi.clearAllMocks();
    native.testPush.mockResolvedValue({ result: "ok" });
    for (const m of ["log", "warn", "info"] as const)
        vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(async () => {
    await leave();
    accountsState.registry.accounts = [];
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe("Web Push through Google", () => {
    it("leaves a new address alone at first, with plain FCM meanwhile", async () => {
        const rig = await start("auto", { direct: true });
        await rig.give(SERVER_KEY, SETTLED - 1);
        expect(rig.pushkeys()).toEqual(["TOKEN"]);
        await vi.advanceTimersByTimeAsync(1);
        expect(rig.pushkeys()).toEqual(["TOKEN", "KEYBNbX"]);
    });

    it("uses an address it had before at once", async () => {
        const rig = await start("auto", { direct: true, held: SERVER_KEY });
        await rig.give(SERVER_KEY, 1000);
        expect(rig.pushkeys()).toEqual(["KEYBNbX"]);
    });

    it("gives up an address made for another sender at once", async () => {
        const rig = await start("auto", { direct: true, held: RELAY_KEY });
        expect(rig.pushkeys()).toEqual(["TOKEN"]);
        expect(native.register).toHaveBeenCalledTimes(1);
        expect(rig.askedFor()).toBe(SERVER_KEY);
    });

    it("sets a pusher again that the homeserver dropped", async () => {
        const rig = await start("auto", { direct: true });
        await rig.give(SERVER_KEY);
        rig.pushers.delete("KEYBNbX");
        await vi.advanceTimersByTimeAsync(1000);
        expect(rig.pushkeys()).toEqual(["TOKEN", "KEYBNbX"]);
        await vi.advanceTimersByTimeAsync(2000);
        expect(rig.pushkeys()).toEqual(["KEYBNbX"]);
    });

    it("does not set one again that was turned off", async () => {
        const rig = await start("auto", { direct: true });
        await rig.give(SERVER_KEY);
        await leave();
        await vi.advanceTimersByTimeAsync(61_000);
        expect(rig.pushkeys()).toEqual([]);
    });

    it("sets a chosen relay's pusher again once the address settled", async () => {
        const rig = await start("relay");
        await rig.give(RELAY_KEY, 0);
        expect(rig.pushkeys()).toEqual(["KEYBHDu"]);
        rig.pushers.clear();
        await vi.advanceTimersByTimeAsync(SETTLED);
        expect(rig.pushkeys()).toEqual(["KEYBHDu"]);
    });

    it("keeps plain FCM until the relay's test push came", async () => {
        let done: (r: { result: string }) => void = () => {};
        native.testPush.mockReturnValue(new Promise((r) => (done = r)));
        const rig = await start("auto");
        expect(rig.pushkeys()).toEqual(["TOKEN"]);
        expect(rig.askedFor()).toBe(RELAY_KEY);
        await rig.give(RELAY_KEY);
        expect(rig.pushkeys()).toEqual(["TOKEN"]);
        done({ result: "ok" });
        await vi.advanceTimersByTimeAsync(0);
        expect(rig.pushkeys()).toEqual(["KEYBHDu"]);
        expect(pushRouteState).toMatchObject({ route: "relay", problem: null });
    });

    it.each(["slow", "lost"])(
        "stays with plain FCM when it came %s",
        async (result) => {
            native.testPush.mockResolvedValue({ result });
            const rig = await start("auto");
            await rig.give(RELAY_KEY);
            expect(rig.pushkeys()).toEqual(["TOKEN"]);
            expect(pushRouteState).toMatchObject({
                route: "gateway",
                problem: "plain",
            });
            // Not at every start.
            await rig.give(RELAY_KEY);
            expect(native.testPush).toHaveBeenCalledTimes(1);
        },
    );

    it("takes the direct route, without the relay", async () => {
        const rig = await start("auto", { direct: true });
        expect(rig.askedFor()).toBe(SERVER_KEY);
        await rig.give(SERVER_KEY);
        // Both until the homeserver's own test push is answered.
        expect(rig.pushkeys()).toEqual(["TOKEN", "KEYBNbX"]);
        await vi.advanceTimersByTimeAsync(1000);
        expect(rig.pushkeys()).toEqual(["KEYBNbX"]);
        expect(native.testPush).not.toHaveBeenCalled();
    });

    it("prefers the relay to a homeserver whose pushes come late", async () => {
        const slow = { direct: true, server: "continuwuity" };
        const auto = await start("auto", slow);
        expect(auto.askedFor()).toBe(RELAY_KEY);
        await auto.give(RELAY_KEY);
        expect(auto.pushkeys()).toEqual(["KEYBHDu"]);
        expect(pushRouteState).toMatchObject({
            route: "relay",
            problem: "slowDirect",
        });
        await leave();
        const chosen = await start("direct", slow);
        await chosen.give(SERVER_KEY);
        await vi.advanceTimersByTimeAsync(1000);
        expect(pushRouteState).toMatchObject({
            route: "direct",
            problem: "slowDirect",
        });
    });

    it("goes on to the relay when direct pushes don't arrive", async () => {
        const rig = await start("auto", { direct: true, activated: false });
        await rig.give(SERVER_KEY);
        await vi.advanceTimersByTimeAsync(61_000);
        expect(rig.pushkeys()).toContain("TOKEN");
        expect(rig.askedFor()).toBe(RELAY_KEY);
        await rig.give(RELAY_KEY);
        expect(rig.pushkeys()).toEqual(["KEYBHDu"]);
    });

    it("stays with plain FCM when Google gives no address", async () => {
        const rig = await start("auto");
        native.listeners.registrationFailed({
            userId: ME,
            reason: "INTERNAL_ERROR",
        } as never);
        await vi.advanceTimersByTimeAsync(0);
        expect(rig.pushkeys()).toEqual(["TOKEN"]);
        expect(pushRouteState.problem).toBe("plain");
    });

    it("keeps a working address through a failed renewal", async () => {
        const rig = await start("relay", { held: RELAY_KEY });
        expect(rig.pushkeys()).toEqual(["KEYBHDu"]);
        native.listeners.registrationFailed({
            userId: ME,
            reason: "NETWORK",
        } as never);
        await vi.advanceTimersByTimeAsync(0);
        expect(rig.pushkeys()).toEqual(["KEYBHDu"]);
    });

    it("never swaps a chosen route for plain FCM", async () => {
        native.testPush.mockResolvedValue({ result: "slow" });
        const rig = await start("relay");
        expect(rig.pushkeys()).toEqual([]);
        await rig.give(RELAY_KEY);
        expect(rig.pushkeys()).toEqual(["KEYBHDu"]);
        expect(pushRouteState).toMatchObject({
            route: "relay",
            problem: "slow",
        });
    });

    it("sends plain FCM only, when that is chosen", async () => {
        const rig = await start("gateway", { held: RELAY_KEY });
        expect(rig.pushkeys()).toEqual(["TOKEN"]);
        expect(native.register).not.toHaveBeenCalled();
        expect(native.unregister).toHaveBeenCalled();
    });
});
