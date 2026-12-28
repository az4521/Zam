import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import type { DesktopPushStatus } from "$lib/desktopPush";
import { initPush, unregisterPush } from "$lib/push";

// In place before push.ts loads, as the preload has it.
const bridge = vi.hoisted(() => {
    const push = {
        supported: true,
        info: async (): Promise<unknown> => null,
        setEnabled: async () => {},
        onStatus:
            (_cb: (s: never) => void): (() => void) =>
            () => {},
        onOpen: () => () => {},
    };
    (window as unknown as { desktop: unknown }).desktop = { push };
    return push;
});

const off: DesktopPushStatus = {
    enabled: false,
    distributor: null,
    distributors: [],
    endpoint: null,
    gateway: null,
    error: null,
};
const on: DesktopPushStatus = {
    ...off,
    enabled: true,
    distributor: "org.unifiedpush.Distributor.kde",
    endpoint: "https://ntfy.example/up1",
    gateway: "https://ntfy.example/_matrix/push/v1/notify",
};

const settle = () => new Promise((r) => setTimeout(r, 0));

let signOut: () => Promise<void> = async () => {};

async function setup(initial: DesktopPushStatus, pushers: unknown[] = []) {
    let report: (s: DesktopPushStatus) => void = () => {};
    bridge.info = async () => initial;
    bridge.onStatus = (cb) => {
        report = cb as typeof report;
        return () => (report = () => {});
    };
    const client = {
        getDeviceId: () => "DEV",
        getUserId: () => "@me:example.org",
        setPusher: vi.fn(async (_pusher: Record<string, unknown>) => ({})),
        getPushers: vi.fn(async () => ({ pushers })),
    };
    await initPush(client as never);
    await settle();
    signOut = () => unregisterPush(client as never);
    return { client, report: (s: DesktopPushStatus) => report(s) };
}

describe("desktop push pusher", () => {
    // Leaves push.ts as a fresh start would find it.
    afterEach(() => signOut());
    afterAll(() => {
        delete (window as unknown as { desktop?: unknown }).desktop;
    });

    it("registers the endpoint with its gateway", async () => {
        const { client } = await setup(on);
        expect(client.setPusher).toHaveBeenCalledTimes(1);
        expect(client.setPusher.mock.calls[0][0]).toMatchObject({
            kind: "http",
            pushkey: on.endpoint,
            device_display_name: "Desktop (DEV)",
            data: { url: on.gateway, format: "event_id_only" },
        });
    });

    it("tells main whose it is and ignores another account's endpoint", async () => {
        const account = vi.fn(async () => ({
            ...on,
            userId: "@me:example.org",
        }));
        const forget = vi.fn();
        Object.assign(bridge, { account, forget });
        try {
            const { client, report } = await setup(off);
            expect(account).toHaveBeenCalledWith(
                "@me:example.org",
                expect.any(Array),
            );
            report({
                ...on,
                userId: "@other:example.org",
                endpoint: "https://ntfy.example/other",
            });
            await settle();
            expect(client.setPusher).toHaveBeenCalledTimes(1);
            expect(client.setPusher.mock.calls[0][0].pushkey).toBe(on.endpoint);
            await signOut();
            expect(forget).toHaveBeenCalledWith("@me:example.org");
        } finally {
            Object.assign(bridge, { account: undefined, forget: undefined });
        }
    });

    it("waits for an endpoint, then drops the pusher when switched off", async () => {
        const { client, report } = await setup({ ...on, endpoint: null });
        expect(client.setPusher).not.toHaveBeenCalled();
        report(on);
        await settle();
        report(off);
        await settle();
        expect(client.setPusher.mock.calls.map(([p]) => p.kind)).toEqual([
            "http",
            null,
        ]);
    });

    it("clears a pusher left from before it was switched off elsewhere", async () => {
        const { client } = await setup(off, [
            {
                app_id: "moe.crafty.matrix",
                pushkey: "https://ntfy.example/old",
                device_display_name: "Desktop (DEV)",
            },
            {
                app_id: "moe.crafty.matrix",
                pushkey: "phone-token",
                device_display_name: "Android (OTHER)",
            },
        ]);
        expect(client.setPusher).toHaveBeenCalledTimes(1);
        expect(client.setPusher.mock.calls[0][0]).toMatchObject({
            kind: null,
            pushkey: "https://ntfy.example/old",
        });
    });

    it("removes the pusher on sign-out and ignores later reports", async () => {
        const { client, report } = await setup(on);
        await signOut();
        expect(client.setPusher.mock.calls.at(-1)![0]).toMatchObject({
            kind: null,
            pushkey: on.endpoint,
        });
        report(on);
        await settle();
        expect(client.setPusher).toHaveBeenCalledTimes(2);
    });
});
