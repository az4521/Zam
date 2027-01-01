import { afterAll, expect, it, vi } from "vitest";
import { initPush } from "$lib/push";

// In place before push.ts loads, which picks its app_id then.
const signedIn = vi.hoisted(() => {
    const signedIn = vi.fn();
    (window as unknown as { desktop: unknown }).desktop = {
        push: {
            supported: true,
            service: "wns",
            info: async () => ({
                enabled: true,
                distributor: null,
                distributors: [],
                endpoint: "https://wns2-x.notify.windows.com/w/?token=t",
                gateway: null,
                error: null,
            }),
            onStatus: () => () => {},
            signedIn,
        },
    };
    return signedIn;
});
afterAll(() => {
    delete (window as unknown as { desktop?: unknown }).desktop;
});

it("sends Windows pushes through our Sygnal, under their own app id", async () => {
    const client = {
        getDeviceId: () => "DEV",
        getUserId: () => "@me:example.org",
        setPusher: vi.fn(async (_pusher: Record<string, unknown>) => ({})),
        getPushers: vi.fn(async () => ({ pushers: [] })),
    };
    await initPush(client as never);
    await vi.waitFor(() => expect(client.setPusher).toHaveBeenCalled());
    expect(signedIn).toHaveBeenCalledTimes(1);
    expect(client.setPusher.mock.calls[0][0]).toMatchObject({
        app_id: "moe.crafty.matrix.windows",
        pushkey: "https://wns2-x.notify.windows.com/w/?token=t",
        data: {
            url: expect.stringContaining("/_matrix/push/v1/notify"),
            format: "event_id_only",
        },
    });
});
