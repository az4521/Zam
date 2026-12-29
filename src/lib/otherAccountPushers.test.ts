import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
    registry: { accounts: [] as Record<string, unknown>[] },
}));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("$lib/stores/accounts.svelte", () => ({
    accountsState: store,
}));
vi.mock("$lib/inactiveAccountTokens", () => ({
    withUsableToken: async (a: unknown) => a,
    refreshInactiveAccount: refresh,
}));

const APP = {
    appIds: ["app", "app.webpush"],
    deviceName: (id: string) => `Desktop (${id})`,
};
const ME = "@me:hs";
const ALT = "@alt:hs";
const address = (userId: string, n = 1) => ({
    userId,
    pusher: {
        kind: "http",
        app_id: "app",
        pushkey: `https://p.example/${n}`,
        data: { url: "https://p.example/_matrix/push/v1/notify" },
    },
});

let pushers: Record<string, unknown>[] = [];
let sent: { token: string; body: Record<string, unknown> }[] = [];
let fail: (token: string) => number = () => 200;
let mod: typeof import("./otherAccountPushers");

beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    refresh.mockReset();
    pushers = [];
    sent = [];
    fail = () => 200;
    store.registry.accounts = [ME, ALT].map((userId) => ({
        userId,
        deviceId: `DEV${userId}`,
        accessToken: `tok${userId}`,
        homeserverUrl: "https://hs.example/",
        oauth: { issuer: "x" },
    }));
    vi.stubGlobal(
        "fetch",
        vi.fn(async (_url: string, init: RequestInit) => {
            const token = String(
                (init.headers as Record<string, string>).Authorization,
            ).slice(7);
            const status = fail(token);
            if (status === 200 && init.body)
                sent.push({ token, body: JSON.parse(String(init.body)) });
            return new Response(JSON.stringify({ pushers }), { status });
        }),
    );
    mod = await import("./otherAccountPushers");
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe("other accounts' pushers", () => {
    it("sets them as their own account and leaves the open one alone", async () => {
        pushers = [
            {
                app_id: "app",
                device_display_name: `Desktop (DEV${ALT})`,
                pushkey: "https://p.example/old",
            },
            {
                app_id: "app",
                device_display_name: "Desktop (ELSEWHERE)",
                pushkey: "https://p.example/theirs",
            },
        ];
        await mod.syncOtherPushers(ME, [address(ME), address(ALT)], APP);
        expect(sent.map((s) => [s.token, s.body.kind, s.body.pushkey])).toEqual(
            [
                [`tok${ALT}`, "http", "https://p.example/1"],
                [`tok${ALT}`, null, "https://p.example/old"],
            ],
        );
    });

    it("keeps the replaced ones until the new one is confirmed", async () => {
        pushers = [
            {
                app_id: "app",
                device_display_name: `Desktop (DEV${ALT})`,
                pushkey: "https://p.example/old",
            },
        ];
        const direct = (ok: boolean, n: number) => ({
            ...address(ALT, n),
            confirmed: async () => ok,
        });
        await mod.syncOtherPushers(ME, [direct(false, 2)], APP);
        expect(sent.map((s) => s.body.kind)).toEqual(["http"]);
        await mod.syncOtherPushers(ME, [direct(true, 3)], APP);
        expect(sent.map((s) => s.body.kind)).toEqual(["http", "http", null]);
    });

    it("removes those of an account the route is not possible for", async () => {
        pushers = [
            {
                app_id: "app",
                device_display_name: `Desktop (DEV${ALT})`,
                pushkey: "https://p.example/1",
            },
        ];
        await mod.syncOtherPushers(ME, [], APP, [ME, ALT]);
        expect(sent.map((s) => [s.token, s.body.kind])).toEqual([
            [`tok${ALT}`, null],
        ]);
    });

    it("asks once per address", async () => {
        await mod.syncOtherPushers(ME, [address(ALT)], APP);
        await mod.syncOtherPushers(ME, [address(ALT)], APP);
        expect(sent).toHaveLength(1);
        await mod.syncOtherPushers(ME, [address(ALT, 2)], APP);
        expect(sent).toHaveLength(2);
    });

    it("refreshes a refused token", async () => {
        fail = (token) => (token === "fresh" ? 200 : 401);
        refresh.mockResolvedValue({ accessToken: "fresh" });
        await mod.syncOtherPushers(ME, [address(ALT)], APP);
        expect(sent.map((s) => s.token)).toEqual(["fresh"]);
    });

    it("tries again later, unless a newer address replaced it", async () => {
        fail = () => 500;
        const first = mod.syncOtherPushers(ME, [address(ALT)], APP);
        await vi.advanceTimersByTimeAsync(1);
        fail = () => 200;
        await mod.syncOtherPushers(ME, [address(ALT, 2)], APP);
        await vi.advanceTimersByTimeAsync(40_000);
        await first;
        expect(sent.map((s) => s.body.pushkey)).toEqual([
            "https://p.example/2",
        ]);
    });

    it("removes them when push is switched off", async () => {
        pushers = [
            {
                app_id: "app",
                device_display_name: `Desktop (DEV${ALT})`,
                pushkey: "https://p.example/1",
            },
        ];
        await mod.removeOtherPushers(ME, APP);
        expect(sent.map((s) => [s.token, s.body.kind])).toEqual([
            [`tok${ALT}`, null],
        ]);
    });
});
