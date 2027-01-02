import { EventEmitter } from "node:events";
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    onTestFinished,
    vi,
} from "vitest";
import { ClientEvent } from "matrix-js-sdk";
import type { CompactEntry } from "$lib/utils/indexBlock";
import {
    PEER_SEARCH_ACK,
    PEER_SEARCH_QUERY,
    PEER_SEARCH_RESULT,
} from "$lib/utils/peerSearch";
import { searchPeerIndex, startPeerSearch, stopPeerSearch } from "./peerSearch";
import { isEventIndexActive, searchLocalIndexRaw } from "./eventIndex";

const hoisted = vi.hoisted(() => ({
    client: null as unknown,
    syncStale: false,
    encryptedRooms: new Set<string>(["!enc:x"]),
}));

vi.mock("./runtime", () => ({
    get matrixClient() {
        return hoisted.client;
    },
}));
vi.mock("./client", () => ({
    isSyncStale: () => hoisted.syncStale,
}));
vi.mock("./crypto", () => ({
    isRoomEncrypted: (room: { roomId: string }) =>
        hoisted.encryptedRooms.has(room.roomId),
}));
vi.mock("./eventIndex", async () => {
    const { MatrixEvent } = await import("matrix-js-sdk");
    const { indexPlaceholderId } = await import("$lib/utils/eventIndex");
    return {
        isEventIndexActive: vi.fn(() => false),
        searchLocalIndexRaw: vi.fn(async () => ({ hits: [], complete: true })),
        indexEntryToEvent: (roomId: string, entry: CompactEntry) =>
            new MatrixEvent({
                event_id: indexPlaceholderId(entry.h, entry.t),
                room_id: roomId,
                sender: entry.s,
                origin_server_ts: entry.t,
                type: "m.room.message",
                content: { msgtype: entry.m, body: entry.b },
            }),
    };
});

class FakeClient extends EventEmitter {
    userId = "@me:x";
    deviceId = "PHONE";
    verifiedDevices = new Set<string>(["DESKTOP"]);
    allDevices = new Set<string>(["PHONE", "DESKTOP"]);
    rooms = new Map<string, { roomId: string }>([
        ["!enc:x", { roomId: "!enc:x" }],
        ["!plain:x", { roomId: "!plain:x" }],
    ]);
    sent: {
        type: string;
        deviceId: string;
        content: Record<string, unknown>;
    }[] = [];
    cryptoEnabled = true;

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
        if (!this.cryptoEnabled) return undefined;
        return {
            globalBlacklistUnverifiedDevices: false,
            getUserDeviceInfo: async () =>
                new Map([
                    [
                        this.userId,
                        new Map([...this.allDevices].map((d) => [d, {}])),
                    ],
                ]),
            getDeviceVerificationStatus: async (
                _userId: string,
                devId: string,
            ) =>
                this.allDevices.has(devId)
                    ? {
                          isVerified: () => this.verifiedDevices.has(devId),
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
        opts: { encrypted?: boolean; fromUser?: string } = {},
    ) {
        this.emit(ClientEvent.ReceivedToDeviceMessage, {
            message: { type, content },
            encryptionInfo:
                opts.encrypted === false
                    ? null
                    : {
                          sender: opts.fromUser ?? this.userId,
                          senderDevice: fromDevice,
                          senderCurve25519KeyBase64: "curve",
                      },
        });
    }
}

let client: FakeClient;

beforeEach(() => {
    client = new FakeClient();
    hoisted.client = client;
    hoisted.syncStale = false;
    hoisted.encryptedRooms = new Set(["!enc:x"]);
    vi.mocked(isEventIndexActive).mockReturnValue(false);
    vi.mocked(searchLocalIndexRaw).mockReset();
    vi.mocked(searchLocalIndexRaw).mockResolvedValue({
        hits: [],
        complete: true,
    });
});

afterEach(() => {
    stopPeerSearch();
});

describe("peerSearch responder", () => {
    it("ignores queries when the local index is inactive", async () => {
        vi.mocked(isEventIndexActive).mockReturnValue(false);
        startPeerSearch();

        client.deliver("DESKTOP", PEER_SEARCH_QUERY, {
            id: "q1",
            rooms: ["!enc:x"],
            query: "hello",
        });
        await new Promise((r) => setTimeout(r, 20));
        expect(searchLocalIndexRaw).not.toHaveBeenCalled();
        expect(client.sent).toHaveLength(0);
    });

    it("rejects unverified, unencrypted, or foreign-user queries", async () => {
        vi.mocked(isEventIndexActive).mockReturnValue(true);
        client.allDevices.add("UNVERIFIED");
        startPeerSearch();

        client.deliver("UNVERIFIED", PEER_SEARCH_QUERY, {
            id: "q1",
            rooms: ["!enc:x"],
            query: "hello",
        });
        client.deliver(
            "DESKTOP",
            PEER_SEARCH_QUERY,
            { id: "q2", rooms: ["!enc:x"], query: "hello" },
            { encrypted: false },
        );
        client.deliver(
            "DESKTOP",
            PEER_SEARCH_QUERY,
            { id: "q3", rooms: ["!enc:x"], query: "hello" },
            { fromUser: "@mallory:x" },
        );

        await new Promise((r) => setTimeout(r, 20));
        expect(searchLocalIndexRaw).not.toHaveBeenCalled();
        expect(client.sent).toHaveLength(0);
    });

    it("sends ACK and results for valid encrypted rooms when active", async () => {
        vi.mocked(isEventIndexActive).mockReturnValue(true);
        vi.mocked(searchLocalIndexRaw).mockResolvedValueOnce({
            hits: [
                {
                    roomId: "!enc:x",
                    entry: {
                        h: 42,
                        t: 5000,
                        s: "@alice:x",
                        m: "m.text",
                        b: "secret match",
                    },
                },
            ],
            complete: true,
        });
        startPeerSearch();

        // Include a plaintext room and an unknown room to check filtering & complete flag.
        client.deliver("DESKTOP", PEER_SEARCH_QUERY, {
            id: "q1",
            rooms: ["!enc:x", "!plain:x", "!missing:x"],
            query: "secret",
        });

        await vi.waitFor(() => {
            expect(client.sent.some((m) => m.type === PEER_SEARCH_RESULT)).toBe(
                true,
            );
        });
        expect(searchLocalIndexRaw).toHaveBeenCalledWith(
            ["!enc:x"],
            expect.objectContaining({ term: "secret" }),
            expect.any(AbortSignal),
        );
        expect(client.sent[0]).toEqual({
            type: PEER_SEARCH_ACK,
            deviceId: "DESKTOP",
            content: { id: "q1" },
        });
        expect(client.sent[1]).toEqual({
            type: PEER_SEARCH_RESULT,
            deviceId: "DESKTOP",
            content: {
                id: "q1",
                seq: 0,
                total: 1,
                complete: false,
                hits: [
                    {
                        r: "!enc:x",
                        h: 42,
                        t: 5000,
                        s: "@alice:x",
                        m: "m.text",
                        b: "secret match",
                    },
                ],
            },
        });
    });

    it("aborts an earlier in-flight query from the same peer device", async () => {
        vi.mocked(isEventIndexActive).mockReturnValue(true);
        let firstSignal: AbortSignal | undefined;
        vi.mocked(searchLocalIndexRaw)
            .mockImplementationOnce((_rooms, _parsed, signal) => {
                firstSignal = signal;
                return new Promise(() => {});
            })
            .mockResolvedValueOnce({ hits: [], complete: true });

        startPeerSearch();
        client.deliver("DESKTOP", PEER_SEARCH_QUERY, {
            id: "q1",
            rooms: ["!enc:x"],
            query: "first",
        });
        await vi.waitFor(() => expect(firstSignal).toBeDefined());

        client.deliver("DESKTOP", PEER_SEARCH_QUERY, {
            id: "q2",
            rooms: ["!enc:x"],
            query: "second",
        });
        await vi.waitFor(() => expect(firstSignal!.aborted).toBe(true));
        await vi.waitFor(() =>
            expect(
                client.sent.some(
                    (m) =>
                        m.type === PEER_SEARCH_RESULT && m.content.id === "q2",
                ),
            ).toBe(true),
        );
    });
});

describe("peerSearch requester", () => {
    it("returns immediately with peersQueried: 0 when no verified peers exist", async () => {
        client.verifiedDevices.clear();
        startPeerSearch();
        const res = await searchPeerIndex(["!enc:x"], "hello");
        expect(res).toEqual({
            events: [],
            complete: false,
            responded: false,
            peersQueried: 0,
        });
        expect(client.sent).toHaveLength(0);
    });

    it("reassembles multi-chunk results, extends timeout on ACK, and emits onPartial", async () => {
        vi.useFakeTimers();
        onTestFinished(() => void vi.useRealTimers());
        startPeerSearch();
        const onAck = vi.fn();
        const onPartial = vi.fn();
        const promise = searchPeerIndex(["!enc:x"], "hello", {
            onAck,
            onPartial,
            firstResponseTimeoutMs: 60,
            scanTimeoutMs: 500,
        });

        await vi.advanceTimersByTimeAsync(10);
        expect(client.sent).toHaveLength(1);
        const sentQuery = client.sent[0];
        expect(sentQuery.type).toBe(PEER_SEARCH_QUERY);
        const queryId = sentQuery.content.id as string;

        client.deliver("DESKTOP", PEER_SEARCH_ACK, { id: queryId });
        await vi.advanceTimersByTimeAsync(10);
        expect(onAck).toHaveBeenCalledTimes(1);

        // Wait past firstResponseTimeoutMs (60 ms) to verify ACK extended it.
        await vi.advanceTimersByTimeAsync(90);

        client.deliver("DESKTOP", PEER_SEARCH_RESULT, {
            id: queryId,
            seq: 1,
            total: 2,
            complete: true,
            hits: [
                {
                    r: "!enc:x",
                    h: 2,
                    t: 200,
                    s: "@bob:x",
                    m: "m.text",
                    b: "hello older",
                },
            ],
        });
        expect(onPartial).not.toHaveBeenCalled();

        client.deliver("DESKTOP", PEER_SEARCH_RESULT, {
            id: queryId,
            seq: 0,
            total: 2,
            complete: true,
            hits: [
                {
                    r: "!enc:x",
                    h: 1,
                    t: 500,
                    s: "@alice:x",
                    m: "m.text",
                    b: "hello newer",
                },
            ],
        });

        const res = await promise;
        expect(res.responded).toBe(true);
        expect(res.complete).toBe(true);
        expect(res.peersQueried).toBe(1);
        expect(res.events.map((e) => e.getContent().body)).toEqual([
            "hello newer",
            "hello older",
        ]);
        expect(onPartial).toHaveBeenCalledTimes(1);
    });

    it("times out cleanly when no peer answers", async () => {
        startPeerSearch();
        const res = await searchPeerIndex(["!enc:x"], "hello", {
            firstResponseTimeoutMs: 25,
        });
        expect(res).toEqual({
            events: [],
            complete: false,
            responded: false,
            peersQueried: 1,
        });
    });

    it("merges and dedupes hits across multiple peers", async () => {
        client.allDevices.add("LAPTOP");
        client.verifiedDevices.add("LAPTOP");
        startPeerSearch();

        const promise = searchPeerIndex(["!enc:x"], "hello");
        await vi.waitFor(() => expect(client.sent).toHaveLength(2));
        const queryId = client.sent[0].content.id as string;

        client.deliver("DESKTOP", PEER_SEARCH_ACK, { id: queryId });
        client.deliver("LAPTOP", PEER_SEARCH_ACK, { id: queryId });

        client.deliver("DESKTOP", PEER_SEARCH_RESULT, {
            id: queryId,
            seq: 0,
            total: 1,
            complete: false,
            hits: [
                {
                    r: "!enc:x",
                    h: 10,
                    t: 1000,
                    s: "@alice:x",
                    m: "m.text",
                    b: "shared hit",
                },
            ],
        });
        client.deliver("LAPTOP", PEER_SEARCH_RESULT, {
            id: queryId,
            seq: 0,
            total: 1,
            complete: false,
            hits: [
                {
                    r: "!enc:x",
                    h: 10,
                    t: 1000,
                    s: "@alice:x",
                    m: "m.text",
                    b: "shared hit",
                },
                {
                    r: "!enc:x",
                    h: 20,
                    t: 2000,
                    s: "@bob:x",
                    m: "m.text",
                    b: "laptop only",
                },
            ],
        });

        const res = await promise;
        expect(res.responded).toBe(true);
        expect(res.complete).toBe(false);
        expect(res.peersQueried).toBe(2);
        expect(res.events.map((e) => e.getContent().body)).toEqual([
            "laptop only",
            "shared hit",
        ]);
    });

    const resultFrom = (
        device: string,
        id: string,
        complete: boolean,
        bodies: string[],
    ) =>
        client.deliver(device, PEER_SEARCH_RESULT, {
            id,
            seq: 0,
            total: 1,
            complete,
            hits: bodies.map((b, i) => ({
                r: "!enc:x",
                h: b.length + i,
                t: 1000 + i,
                s: "@alice:x",
                m: "m.text",
                b,
            })),
        });

    describe("slow connections", () => {
        beforeEach(() => void vi.useFakeTimers());
        afterEach(() => void vi.useRealTimers());

        it("takes an answer that needs several seconds to arrive", async () => {
            startPeerSearch();
            const promise = searchPeerIndex(["!enc:x"], "hello");
            await vi.advanceTimersByTimeAsync(8_000);
            const id = client.sent[0].content.id as string;
            client.deliver("DESKTOP", PEER_SEARCH_ACK, { id });
            await vi.advanceTimersByTimeAsync(20_000);
            resultFrom("DESKTOP", id, true, ["hello"]);
            const res = await promise;
            expect(res.responded).toBe(true);
            expect(res.events).toHaveLength(1);
        });

        it("waits for a slower device after one with an incomplete index", async () => {
            client.allDevices.add("LAPTOP");
            client.verifiedDevices.add("LAPTOP");
            startPeerSearch();
            const promise = searchPeerIndex(["!enc:x"], "hello");
            await vi.advanceTimersByTimeAsync(100);
            const id = client.sent[0].content.id as string;
            resultFrom("LAPTOP", id, false, []);
            await vi.advanceTimersByTimeAsync(3_000);
            client.deliver("DESKTOP", PEER_SEARCH_ACK, { id });
            await vi.advanceTimersByTimeAsync(5_000);
            resultFrom("DESKTOP", id, true, ["hello"]);
            const res = await promise;
            expect(res.complete).toBe(true);
            expect(res.events).toHaveLength(1);
        });

        it("stops waiting when no other device has anything to add", async () => {
            client.allDevices.add("LAPTOP");
            client.verifiedDevices.add("LAPTOP");
            startPeerSearch();
            const promise = searchPeerIndex(["!enc:x"], "hello");
            await vi.advanceTimersByTimeAsync(100);
            const id = client.sent[0].content.id as string;
            resultFrom("LAPTOP", id, false, ["hello"]);
            await vi.advanceTimersByTimeAsync(15_000);
            const res = await promise;
            expect(res.responded).toBe(true);
            expect(res.complete).toBe(false);
        });
    });

    it("asks although sync has not answered since the window came back", async () => {
        hoisted.syncStale = true;
        startPeerSearch();
        const promise = searchPeerIndex(["!enc:x"], "hello");
        await vi.waitFor(() => expect(client.sent).toHaveLength(1));
        resultFrom("DESKTOP", client.sent[0].content.id as string, true, [
            "hello",
        ]);
        expect((await promise).events).toHaveLength(1);
    });

    it("stops immediately when AbortSignal aborts", async () => {
        startPeerSearch();
        const ac = new AbortController();
        const promise = searchPeerIndex(["!enc:x"], "hello", {
            signal: ac.signal,
            firstResponseTimeoutMs: 5000,
        });
        await vi.waitFor(() => expect(client.sent).toHaveLength(1));
        ac.abort();
        const res = await promise;
        expect(res.events).toEqual([]);
        expect(res.responded).toBe(false);
    });
});
