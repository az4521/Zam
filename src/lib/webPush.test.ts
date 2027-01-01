import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const setOthers = vi.hoisted(() => vi.fn(async (..._: unknown[]) => {}));
vi.mock("$lib/otherAccountPushers", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/otherAccountPushers")>()),
    syncOtherPushers: setOthers,
}));

import { accountsState } from "$lib/stores/accounts.svelte";
import { setRuntimeConfig } from "./runtimeConfig";
import { vapidKeyBytes } from "./utils/vapidKey";
import { initWebPush } from "./webPush";

const KEY =
    "BHDunEhVBbl-lVD3ICUfxPlIavtUGZtlMQ5fGCgkstZ-bzyINux5N_SNpoO5apHAaPNf5NSBzBIcTBWdZY1trwI";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)";
const ANDROID = "Mozilla/5.0 (Linux; Android 16; Pixel 10)";

const subscription = {
    endpoint: "https://push.example/1",
    options: { applicationServerKey: vapidKeyBytes(KEY).buffer },
    toJSON: () => ({ keys: { p256dh: "p256dh", auth: "auth" } }),
};
const accounts = accountsState.registry.accounts;

/** The data of the pushers a browser sets: the open account's, then another's. */
async function pusherData(userAgent: string, standalone: boolean) {
    vi.stubGlobal("navigator", {
        userAgent,
        standalone,
        platform: "",
        maxTouchPoints: 5,
        language: "en",
        serviceWorker: {
            ready: Promise.resolve({
                active: null,
                pushManager: { getSubscription: async () => subscription },
            }),
        },
    });
    const setPusher = vi.fn(async (_: { data: Record<string, unknown> }) => {});
    await initWebPush({
        getDeviceId: () => "DEVICE",
        getUserId: () => "@me:hs",
        getCapabilities: async () => ({}),
        getPushers: async () => ({ pushers: [] }),
        setPusher,
    } as unknown as Parameters<typeof initWebPush>[0]);
    expect(setPusher).toHaveBeenCalledOnce();
    const others = setOthers.mock.calls[0][1] as {
        pusher: { data: Record<string, unknown> };
    }[];
    return [setPusher.mock.calls[0][0].data, others[0].pusher.data];
}

beforeEach(() => {
    vi.stubGlobal("PushManager", class {});
    vi.stubGlobal("Notification", { permission: "granted" });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(console, "log").mockImplementation(() => {});
    setRuntimeConfig({ webPushVapidPublicKey: KEY });
    setOthers.mockClear();
    accountsState.registry.accounts = [
        { userId: "@other:hs" },
    ] as typeof accounts;
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    setRuntimeConfig({});
    accountsState.registry.accounts = accounts;
});

describe("the web push pushers", () => {
    it("ask for pushes of events only in an iOS Home Screen app", async () => {
        for (const data of await pusherData(IPHONE, true))
            expect(data).toMatchObject({
                endpoint: subscription.endpoint,
                events_only: true,
            });
    });

    it("also get count pushes elsewhere", async () => {
        for (const data of await pusherData(ANDROID, false)) {
            expect(data.endpoint).toBe(subscription.endpoint);
            expect(data).not.toHaveProperty("events_only");
        }
    });
});
