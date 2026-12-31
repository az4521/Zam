import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const save = vi.fn(async (_: unknown) => {});
vi.mock("@capacitor/core", () => ({
    Capacitor: { getPlatform: () => "ios", isNativePlatform: () => true },
    registerPlugin: () => ({ save, clear: vi.fn(async () => {}) }),
}));

let apns = true;
vi.mock("$lib/iosApns", () => ({
    IOS_APNS_EVENT: "zam-ios-apns",
    iosApnsAvailable: () => apns,
}));

const all = [
    { room_id: "!a:x", session_id: "s1", session_key: "k1" },
    { room_id: "!a:x", session_id: "s2", session_key: "k2" },
    { room_id: "!b:x", session_id: "s3", session_key: "k3" },
];

function fakeClient() {
    const original = vi.fn(async () => {});
    const engine = {
        olmMachine: {
            exportRoomKeys: async (p: (s: { sessionId: string }) => boolean) =>
                JSON.stringify(
                    all.filter((k) => p({ sessionId: k.session_id })),
                ),
        },
        onRoomKeysUpdated: original as (k: unknown) => Promise<void>,
        getActiveSessionBackupVersion: async () => "7",
        getSessionBackupPrivateKey: async () => new Uint8Array([1, 2, 3]),
    };
    const event = (id: string | null) => ({
        isEncrypted: () => id !== null,
        getWireContent: () => ({ session_id: id }),
    });
    return {
        engine,
        original,
        client: {
            getUserId: () => "@me:x",
            getCrypto: () => engine,
            on: vi.fn(),
            off: vi.fn(),
            getRooms: () => [
                {
                    getLiveTimeline: () => ({
                        getEvents: () => [event("s1"), event(null)],
                    }),
                },
            ],
        },
    };
}

describe("pushKeys", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        apns = true;
        save.mockClear();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it("hands over new keys as they arrive and still tells the SDK", async () => {
        const { attachPushKeys } = await import("./pushKeys");
        const f = fakeClient();
        const stop = attachPushKeys(f.client as never);
        await f.engine.onRoomKeysUpdated([{ sessionId: "s3" }]);
        await vi.advanceTimersByTimeAsync(400);
        expect(f.original).toHaveBeenCalledOnce();
        expect(save).toHaveBeenCalledWith({
            userId: "@me:x",
            keys: [{ room: "!b:x", session: "s3", key: "k3" }],
        });
        stop();
        expect(f.engine.onRoomKeysUpdated).toBe(f.original);
    });

    it("hands over the seen conversations and the backup key after start", async () => {
        const { attachPushKeys } = await import("./pushKeys");
        const f = fakeClient();
        attachPushKeys(f.client as never);
        await vi.advanceTimersByTimeAsync(9000);
        expect(save).toHaveBeenCalledWith({
            userId: "@me:x",
            keys: [{ room: "!a:x", session: "s1", key: "k1" }],
        });
        expect(save).toHaveBeenCalledWith({
            userId: "@me:x",
            backup: { version: "7", privateKey: "AQID" },
        });
    });

    it("hands nothing over in a build without Apple push", async () => {
        apns = false;
        const { attachPushKeys } = await import("./pushKeys");
        const f = fakeClient();
        attachPushKeys(f.client as never);
        await f.engine.onRoomKeysUpdated([{ sessionId: "s3" }]);
        await vi.advanceTimersByTimeAsync(9000);
        expect(f.original).toHaveBeenCalledOnce();
        expect(save).not.toHaveBeenCalled();
    });

    it("hands over what waited once push turns out to be Apple push", async () => {
        apns = false;
        const { attachPushKeys } = await import("./pushKeys");
        const f = fakeClient();
        attachPushKeys(f.client as never);
        await f.engine.onRoomKeysUpdated([{ sessionId: "s3" }]);
        await vi.advanceTimersByTimeAsync(9000);
        expect(save).not.toHaveBeenCalled();
        apns = true;
        window.dispatchEvent(new Event("zam-ios-apns"));
        await vi.advanceTimersByTimeAsync(400);
        expect(save).toHaveBeenCalledWith({
            userId: "@me:x",
            keys: [
                { room: "!a:x", session: "s1", key: "k1" },
                { room: "!b:x", session: "s3", key: "k3" },
            ],
        });
        expect(save).toHaveBeenCalledWith({
            userId: "@me:x",
            backup: { version: "7", privateKey: "AQID" },
        });
    });
});
