import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
    registry: { accounts: [] as Record<string, unknown>[] },
}));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("$lib/stores/accounts.svelte", () => ({
    accountsState: store,
    ensurePushTag: () => "alts-push-tag-000",
}));
vi.mock("$lib/inactiveAccountTokens", () => ({
    withUsableToken: async (a: unknown) => a,
    refreshInactiveAccount: refresh,
}));

const APP = { appId: "app", label: "Desktop" };
const ME = "@me:hs";
const ALT = "@alt:hs";
const address = (userId: string, n = 1) => ({
    userId,
    endpoint: `https://p.example/${n}`,
    gateway: "https://p.example/_matrix/push/v1/notify",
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
        expect(JSON.stringify(sent[0].body.data)).toContain(
            "alts-push-tag-000",
        );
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
