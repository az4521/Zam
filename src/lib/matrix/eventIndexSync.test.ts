import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import {
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import { ClientEvent, type MatrixClient } from "matrix-js-sdk";
import {
    INDEX_SYNC_DONE,
    INDEX_SYNC_FORMATS,
    INDEX_SYNC_INFO,
    INDEX_SYNC_PROBE,
    INDEX_SYNC_REQUEST,
} from "$lib/utils/eventIndexSync";
import { initPpmd } from "$lib/utils/ppmd";
import { attachIndexSync } from "./eventIndexSync";
import {
    getCoverage,
    getIndexSummary,
    getMissingRanges,
    getRedactedTombstones,
    holdBackfill,
    importPeerEntries,
    importPeerRedactions,
    indexedRoomIds,
    isEventIndexActive,
    readEntriesInRanges,
} from "./eventIndex";

const hoisted = vi.hoisted(() => ({
    syncStale: false,
}));

vi.mock("./client", () => ({
    isSyncStale: () => hoisted.syncStale,
}));
vi.mock("./crypto", () => ({
    isRoomEncrypted: () => true,
}));
vi.mock("$lib/stores/settings.svelte", () => ({
    settingsState: { pauseIndexOnMetered: false },
}));
vi.mock("./eventIndex", () => ({
    getCoverage: vi.fn(async () => []),
    getIndexSummary: vi.fn(async () => ({
        entries: 10,
        rooms: 1,
        coveredMs: 1000,
    })),
    getMissingRanges: vi.fn(async () => [
        { roomId: "!enc:x", missing: [[0, 1_000_000]] },
    ]),
    getRedactedTombstones: vi.fn(async () => []),
    holdBackfill: vi.fn(),
    importPeerEntries: vi.fn(async () => 0),
    importPeerRedactions: vi.fn(async () => 0),
    indexedRoomIds: vi.fn(() => ["!enc:x"]),
    isEventIndexActive: vi.fn(() => true),
    recordPendingOrigins: vi.fn(async () => {}),
    resolveOriginTimes: vi.fn(async () => []),
    readEntriesInRanges: vi.fn(async () => []),
}));

class FakeClient extends EventEmitter {
    userId = "@me:x";
    deviceId = "PHONE";
    devices = new Set<string>(["PHONE"]);
    verified = new Set<string>();
    rooms = new Map<string, { roomId: string }>([
        ["!enc:x", { roomId: "!enc:x" }],
    ]);
    sent: {
        type: string;
        deviceId: string;
        content: Record<string, unknown>;
    }[] = [];

    getUserId() {
        return this.userId;
    }
    getDeviceId() {
        return this.deviceId;
    }
    getRoom(roomId: string) {
        return this.rooms.get(roomId);
    }
    getCrypto() {
        return {
            globalBlacklistUnverifiedDevices: false,
            getUserDeviceInfo: async () =>
                new Map([
                    [
                        this.userId,
                        new Map([...this.devices].map((d) => [d, {}])),
                    ],
                ]),
            getDeviceVerificationStatus: async (
                _userId: string,
                devId: string,
            ) =>
                this.devices.has(devId)
                    ? {
                          isVerified: () => this.verified.has(devId),
                          signedByOwner: true,
                      }
                    : null,
            encryptToDeviceMessages: async (
                type: string,
                devices: { userId: string; deviceId: string }[],
                content: Record<string, unknown>,
            ) => ({
                batch: devices.map((d) => ({
                    type,
                    deviceId: d.deviceId,
                    content,
                })),
            }),
        };
    }
    async queueToDevice(batch: {
        batch: {
            type: string;
            deviceId: string;
            content: Record<string, unknown>;
        }[];
    }) {
        this.sent.push(...batch.batch);
    }
    deliver(
        fromDevice: string,
        type: string,
        content: Record<string, unknown>,
    ) {
        this.emit(ClientEvent.ReceivedToDeviceMessage, {
            message: { type, content },
            encryptionInfo: {
                sender: this.userId,
                senderDevice: fromDevice,
                senderCurve25519KeyBase64: "curve",
            },
        });
    }
}

let client: FakeClient;
let detach: (() => void) | null = null;

beforeAll(async () => {
    await initPpmd(readFileSync("src/lib/utils/ppmd.wasm"));
});

beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    hoisted.syncStale = false;
    client = new FakeClient();
    vi.mocked(holdBackfill).mockClear();
    vi.mocked(getMissingRanges).mockResolvedValue([
        { roomId: "!enc:x", missing: [[0, 1_000_000]] },
    ]);
    vi.mocked(indexedRoomIds).mockReturnValue(["!enc:x"]);
    vi.mocked(isEventIndexActive).mockReturnValue(true);
    vi.mocked(getCoverage).mockResolvedValue([]);
    vi.mocked(readEntriesInRanges).mockResolvedValue([]);
    vi.mocked(getRedactedTombstones).mockResolvedValue([]);
    vi.mocked(getIndexSummary).mockResolvedValue({
        entries: 10,
        rooms: 1,
        coveredMs: 1000,
    });
    vi.mocked(importPeerEntries).mockResolvedValue(0);
    vi.mocked(importPeerRedactions).mockResolvedValue(0);
});

afterEach(() => {
    detach?.();
    detach = null;
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe("attachIndexSync", () => {
    it("probes a single offline/non-Zam session, sends zero requests, and releases backfill", async () => {
        client.devices.add("ELEMENT_WEB");
        client.verified.add("ELEMENT_WEB");
        detach = attachIndexSync(client as unknown as MatrixClient);

        // First ask fires after 8s, sends probe.
        await vi.advanceTimersByTimeAsync(8_000);
        expect(client.sent.map((m) => m.type)).toEqual([INDEX_SYNC_PROBE]);

        // Probe window (4s) expires with no reply -> zero requests sent, backfill released.
        await vi.advanceTimersByTimeAsync(4_000);
        expect(
            client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST),
        ).toHaveLength(0);
        expect(holdBackfill).toHaveBeenLastCalledWith(0);
    });

    it("asks only the online Zam peer in a mixed fleet and finishes on INDEX_SYNC_DONE without probing silent peers", async () => {
        for (const id of ["DESKTOP", "OFF1", "OFF2", "OFF3", "OFF4"]) {
            client.devices.add(id);
            client.verified.add(id);
        }
        detach = attachIndexSync(client as unknown as MatrixClient);

        await vi.advanceTimersByTimeAsync(8_000);
        const probes = client.sent.filter((m) => m.type === INDEX_SYNC_PROBE);
        expect(probes).toHaveLength(5);
        const probeId = probes[0].content.id as string;

        // Only DESKTOP replies; the other 4 stay silent.
        client.deliver("DESKTOP", INDEX_SYNC_INFO, {
            id: probeId,
            entries: 250,
            rooms: 2,
            coveredMs: 10_000,
            busy: false,
            fmt: [...INDEX_SYNC_FORMATS],
        });

        await vi.advanceTimersByTimeAsync(4_000);
        const reqs = client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST);
        expect(reqs).toHaveLength(1);
        expect(reqs[0].deviceId).toBe("DESKTOP");

        // DESKTOP finishes in one batch (more: false).
        const reqId = reqs[0].content.id as string;
        client.deliver("DESKTOP", INDEX_SYNC_DONE, { id: reqId, more: false });
        await vi.advanceTimersByTimeAsync(1_000);

        // No silent peer was ever asked, and backfill was released.
        expect(
            client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST),
        ).toHaveLength(1);
        expect(holdBackfill).toHaveBeenLastCalledWith(0);

        // Advancing well past 90s triggers no further asks.
        await vi.advanceTimersByTimeAsync(120_000);
        expect(
            client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST),
        ).toHaveLength(1);
    });

    it("advances immediately (~500ms) for multi-batch answers when INDEX_SYNC_DONE has more: true", async () => {
        client.devices.add("DESKTOP");
        client.verified.add("DESKTOP");
        detach = attachIndexSync(client as unknown as MatrixClient);

        await vi.advanceTimersByTimeAsync(8_000);
        const probeId = client.sent[0].content.id as string;
        client.deliver("DESKTOP", INDEX_SYNC_INFO, {
            id: probeId,
            entries: 500,
            rooms: 1,
            coveredMs: 10_000,
            busy: false,
            fmt: [...INDEX_SYNC_FORMATS],
        });
        await vi.advanceTimersByTimeAsync(0);

        let reqs = client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST);
        expect(reqs).toHaveLength(1);
        const firstId = reqs[0].content.id as string;

        client.deliver("DESKTOP", INDEX_SYNC_DONE, { id: firstId, more: true });
        await vi.advanceTimersByTimeAsync(600);

        reqs = client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST);
        expect(reqs).toHaveLength(2);
        expect(reqs[1].deviceId).toBe("DESKTOP");

        const secondId = reqs[1].content.id as string;
        client.deliver("DESKTOP", INDEX_SYNC_DONE, {
            id: secondId,
            more: false,
        });
        await vi.advanceTimersByTimeAsync(100);
        expect(holdBackfill).toHaveBeenLastCalledWith(0);
    });

    it("advances immediately to the next online peer when the primary replies busy", async () => {
        for (const id of ["DESKTOP_A", "DESKTOP_B"]) {
            client.devices.add(id);
            client.verified.add(id);
        }
        detach = attachIndexSync(client as unknown as MatrixClient);

        await vi.advanceTimersByTimeAsync(8_000);
        const probeId = client.sent[0].content.id as string;
        client.deliver("DESKTOP_A", INDEX_SYNC_INFO, {
            id: probeId,
            entries: 500,
            rooms: 1,
            coveredMs: 10_000,
            busy: false,
            fmt: [...INDEX_SYNC_FORMATS],
        });
        client.deliver("DESKTOP_B", INDEX_SYNC_INFO, {
            id: probeId,
            entries: 300,
            rooms: 1,
            coveredMs: 10_000,
            busy: false,
            fmt: [...INDEX_SYNC_FORMATS],
        });
        await vi.advanceTimersByTimeAsync(0);

        let reqs = client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST);
        expect(reqs).toHaveLength(1);
        expect(reqs[0].deviceId).toBe("DESKTOP_A");

        // DESKTOP_A became busy before answering; advances to DESKTOP_B in 500ms.
        client.deliver("DESKTOP_A", INDEX_SYNC_INFO, {
            id: reqs[0].content.id as string,
            entries: 0,
            rooms: 0,
            coveredMs: 0,
            busy: true,
            fmt: [...INDEX_SYNC_FORMATS],
        });
        await vi.advanceTimersByTimeAsync(600);

        reqs = client.sent.filter((m) => m.type === INDEX_SYNC_REQUEST);
        expect(reqs).toHaveLength(2);
        expect(reqs[1].deviceId).toBe("DESKTOP_B");
    });

    it("emits INDEX_SYNC_DONE with more: false after answering a peer request", async () => {
        client.devices.add("PHONE_2");
        client.verified.add("PHONE_2");
        detach = attachIndexSync(client as unknown as MatrixClient);

        client.deliver("PHONE_2", INDEX_SYNC_REQUEST, {
            id: "incoming-req-1",
            rooms: [{ roomId: "!enc:x", missing: [[0, 1000]] }],
            fmt: [...INDEX_SYNC_FORMATS],
        });

        await vi.waitFor(() => {
            expect(
                client.sent.some(
                    (m) =>
                        m.type === INDEX_SYNC_DONE && m.deviceId === "PHONE_2",
                ),
            ).toBe(true);
        });
        const doneMsg = client.sent.find(
            (m) => m.type === INDEX_SYNC_DONE && m.deviceId === "PHONE_2",
        );
        expect(doneMsg?.content).toEqual({
            id: "incoming-req-1",
            more: false,
        });
    });
});
