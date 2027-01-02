import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { EventEmitter } from "events";
import {
    ClientEvent,
    ClientPrefix,
    Direction,
    MatrixError,
    Method,
    MatrixEvent,
    RoomEvent,
    RoomStateEvent,
} from "matrix-js-sdk";
import {
    ClientWidgetApi,
    MatrixCapabilities,
    Symbols,
    UnstableApiVersion,
    Widget,
    WidgetApiFromWidgetAction,
} from "matrix-widget-api";

const fakeClient = new EventEmitter();
/** The client in use, which a test can replace (an account switch). */
let activeClient = fakeClient;

vi.mock("$lib/matrix/runtime", () => ({
    captureClient: () => ({ client: fakeClient, generation: 1 }),
    getClient: () => activeClient,
    ownedClient: () => fakeClient,
    // A test can pass another client as the owner (see the backfill cache tests).
    ownedClientOrThrow: (owner?: { client?: unknown }) =>
        owner?.client ?? fakeClient,
}));
vi.mock("$lib/matrix/livekitCall", () => ({
    configuredRtcFoci: vi.fn(async () => []),
    bypassProxyFor: vi.fn(async () => {}),
}));
vi.mock("$lib/matrix/media", () => ({
    mxcToHttp: () => null,
    fetchMediaBytes: async () => new Blob(),
    uploadContent: async () => "mxc://x/y",
}));

import {
    ZamWidgetDriver,
    clearWidgetHistoryCache,
    clearWidgetStateReads,
    filterStateEvents,
    isSupportedCapability,
    mountWidget,
    type ServerStateEvent,
} from "./widgetHost";
import type { RoomWidget } from "$lib/utils/widgets";
import { bypassProxyFor, configuredRtcFoci } from "$lib/matrix/livekitCall";

const ROOM = "!room:example.org";

function widget(): RoomWidget {
    return {
        id: "w1",
        stateType: "im.vector.modular.widgets",
        type: "m.custom",
        url: "https://widget.example.org/",
        name: "Test",
        data: {},
        creatorUserId: "@me:example.org",
        waitForIframeLoad: true,
    } as unknown as RoomWidget;
}

function mount() {
    const iframe = document.createElement("iframe");
    document.body.appendChild(iframe);
    return mountWidget({
        iframe,
        widget: widget(),
        roomId: ROOM,
        url: "https://widget.example.org/",
        requestCapabilities: async (r) => r,
        requestOpenId: async () => false,
    });
}

describe("isSupportedCapability", () => {
    it("accepts room account data for the widget's own room", () => {
        expect(
            isSupportedCapability(
                "com.beeper.capabilities.receive.room_account_data:com.example.x",
            ),
        ).toBe(true);
    });

    it("accepts both MSC4533 LiveKit capabilities", () => {
        expect(
            isSupportedCapability("org.matrix.msc4533.rtc_livekit_get_token"),
        ).toBe(true);
        expect(
            isSupportedCapability(
                "org.matrix.msc4533.rtc_livekit_delegate_delayed_leave",
            ),
        ).toBe(true);
    });

    it("accepts ordinary capabilities", () => {
        expect(isSupportedCapability("m.sticker")).toBe(true);
        expect(isSupportedCapability("org.matrix.msc2762.timeline:*")).toBe(
            true,
        );
    });
});

describe("filterStateEvents", () => {
    const events: ServerStateEvent[] = [
        {
            type: "net.nordeck.whiteboard",
            state_key: "board",
            event_id: "$b",
            sender: "@a:example.org",
            origin_server_ts: 10,
            content: { title: "one" },
        },
        {
            type: "net.nordeck.whiteboard",
            state_key: "other",
            event_id: "$o",
            sender: "@b:example.org",
            origin_server_ts: 11,
            content: {},
        },
        {
            type: "m.room.name",
            state_key: "",
            event_id: "$n",
            sender: "@a:example.org",
            origin_server_ts: 12,
            content: { name: "Room" },
        },
    ];

    it("keeps only the requested type when no state key is given", () => {
        const out = filterStateEvents(
            events,
            ROOM,
            "net.nordeck.whiteboard",
            undefined,
        );
        expect(out.map((e) => e.state_key)).toEqual(["board", "other"]);
    });

    it("narrows to one state key", () => {
        const out = filterStateEvents(
            events,
            ROOM,
            "net.nordeck.whiteboard",
            "board",
        );
        expect(out).toHaveLength(1);
        expect(out[0]).toMatchObject({
            type: "net.nordeck.whiteboard",
            state_key: "board",
            event_id: "$b",
            sender: "@a:example.org",
            origin_server_ts: 10,
            content: { title: "one" },
            room_id: ROOM,
            unsigned: {},
        });
    });

    it("returns nothing for a type the room does not have", () => {
        expect(
            filterStateEvents(events, ROOM, "im.vector.modular.widgets", ""),
        ).toEqual([]);
    });

    it("treats an empty state key as a real key, not a wildcard", () => {
        const out = filterStateEvents(events, ROOM, "m.room.name", "");
        expect(out.map((e) => e.event_id)).toEqual(["$n"]);
    });
});

describe("mountWidget", () => {
    beforeEach(() => fakeClient.removeAllListeners());
    afterEach(() => vi.restoreAllMocks());

    it("tells the widget API which room is viewed", () => {
        // Without it the API drops every fed event and never pushes room state.
        const spy = vi.spyOn(ClientWidgetApi.prototype, "setViewedRoomId");
        const m = mount();
        expect(spy).toHaveBeenCalledWith(ROOM);
        m.dispose();
    });

    it("feeds live state events from the timeline once ready", () => {
        const feed = vi
            .spyOn(ClientWidgetApi.prototype, "feedEvent")
            .mockResolvedValue(undefined);
        let api: ClientWidgetApi | null = null;
        const orig = ClientWidgetApi.prototype.setViewedRoomId;
        vi.spyOn(
            ClientWidgetApi.prototype,
            "setViewedRoomId",
        ).mockImplementation(function (this: ClientWidgetApi, id) {
            api = this;
            return orig.call(this, id);
        });
        const m = mount();
        api!.emit("ready");
        const ev = new MatrixEvent({
            type: "net.nordeck.whiteboard",
            state_key: "board",
            room_id: ROOM,
            event_id: "$s1",
            sender: "@me:example.org",
            content: {},
        });
        fakeClient.emit(RoomEvent.Timeline, ev, { roomId: ROOM }, false, false);
        expect(feed).toHaveBeenCalledTimes(1);
        expect(feed.mock.calls[0][0]).toMatchObject({ event_id: "$s1" });
        m.dispose();
    });

    it("marks fallback sticky events as sticky for the widget", () => {
        // NeoBoard ignores RTC members without the marker, and with them all
        // their LiveKit data, on a server without MSC4354.
        const feed = vi
            .spyOn(ClientWidgetApi.prototype, "feedEvent")
            .mockResolvedValue(undefined);
        let api: ClientWidgetApi | null = null;
        const orig = ClientWidgetApi.prototype.setViewedRoomId;
        vi.spyOn(
            ClientWidgetApi.prototype,
            "setViewedRoomId",
        ).mockImplementation(function (this: ClientWidgetApi, id) {
            api = this;
            return orig.call(this, id);
        });
        const m = mount();
        api!.emit("ready");
        const ev = new MatrixEvent({
            type: "org.matrix.msc4143.rtc.member",
            room_id: ROOM,
            event_id: "$r1",
            sender: "@me:example.org",
            origin_server_ts: Date.now(),
            content: { msc4354_sticky_key: "member1" },
        });
        fakeClient.emit(RoomEvent.Timeline, ev, { roomId: ROOM }, false, false);
        expect(feed.mock.calls[0][0]).toMatchObject({
            msc4354_sticky: { duration_ms: 3_600_000 },
        });
        expect(ev.event).not.toHaveProperty("msc4354_sticky");
        m.dispose();
    });

    /** Mounts a widget that is ready and returns its API and the stubs. */
    function readyWidget() {
        const feed = vi
            .spyOn(ClientWidgetApi.prototype, "feedEvent")
            .mockResolvedValue(undefined);
        const feedState = vi
            .spyOn(ClientWidgetApi.prototype, "feedStateUpdate")
            .mockResolvedValue(undefined);
        let api: ClientWidgetApi | null = null;
        const orig = ClientWidgetApi.prototype.setViewedRoomId;
        vi.spyOn(
            ClientWidgetApi.prototype,
            "setViewedRoomId",
        ).mockImplementation(function (this: ClientWidgetApi, id) {
            api = this;
            return orig.call(this, id);
        });
        const m = mount();
        api!.emit("ready");
        return { m, feed, feedState };
    }

    function stateEvent(eventId: string): MatrixEvent {
        return new MatrixEvent({
            type: "net.nordeck.whiteboard",
            state_key: "board",
            room_id: ROOM,
            event_id: eventId,
            sender: "@me:example.org",
            content: {},
        });
    }

    it("feeds a live state timeline event as a state update, once", () => {
        // Sliding sync adds timeline events with addToState false, so this
        // path is the only one that sees a widget's own state type.
        const { m, feedState } = readyWidget();
        const ev = stateEvent("$live1");
        fakeClient.emit(
            RoomEvent.Timeline,
            ev,
            { roomId: ROOM },
            false,
            false,
            { liveEvent: true },
        );
        expect(feedState).toHaveBeenCalledTimes(1);
        expect(feedState.mock.calls[0][0]).toMatchObject({
            event_id: "$live1",
        });
        m.dispose();
    });

    it("feeds a state event seen on both the timeline and room state once", () => {
        // A type in required_state arrives on both paths.
        const { m, feedState } = readyWidget();
        const ev = stateEvent("$both1");
        fakeClient.emit(
            RoomEvent.Timeline,
            ev,
            { roomId: ROOM },
            false,
            false,
            { liveEvent: true },
        );
        fakeClient.emit(RoomStateEvent.Events, ev, {}, null);
        expect(feedState).toHaveBeenCalledTimes(1);
        m.dispose();
    });

    it("feeds a state event from room state when it has no event id", () => {
        const { m, feedState } = readyWidget();
        const ev = new MatrixEvent({
            type: "net.nordeck.whiteboard",
            state_key: "board",
            room_id: ROOM,
            sender: "@me:example.org",
            content: {},
        });
        fakeClient.emit(RoomStateEvent.Events, ev, {}, null);
        expect(feedState).toHaveBeenCalledTimes(1);
        m.dispose();
    });

    it("does not feed a backfilled state timeline event as a state update", () => {
        // Backfilled history must not overwrite newer widget state.
        const { m, feedState } = readyWidget();
        fakeClient.emit(
            RoomEvent.Timeline,
            stateEvent("$old1"),
            { roomId: ROOM },
            false,
            false,
            { liveEvent: false },
        );
        expect(feedState).not.toHaveBeenCalled();
        m.dispose();
    });

    it("feeds a live redaction that the SDK left out of the room timeline", () => {
        const { m, feed } = readyWidget();
        const ev = new MatrixEvent({
            type: "m.room.redaction",
            event_id: "$r2",
            room_id: ROOM,
            sender: "@me:example.org",
            origin_server_ts: 1700,
            redacts: "$game",
            content: { redacts: "$game", reason: "Deleted game" },
        });
        fakeClient.emit(ClientEvent.Event, ev);
        expect(feed).toHaveBeenCalledTimes(1);
        expect(feed.mock.calls[0][0]).toMatchObject({
            type: "m.room.redaction",
            event_id: "$r2",
            redacts: "$game",
        });
        m.dispose();
    });
});

describe("ZamWidgetDriver getMediaConfig", () => {
    const fake = fakeClient as unknown as Record<string, unknown>;

    function driver() {
        return new ZamWidgetDriver({
            roomId: ROOM,
            owner: undefined as never,
            canUseRoom: () => false,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
    }

    afterEach(() => {
        delete fake.getMediaConfig;
    });

    it("uses the authenticated media config", async () => {
        const getMediaConfig = vi.fn(async () => ({ "m.upload.size": 1 }));
        fake.getMediaConfig = getMediaConfig;
        await expect(driver().getMediaConfig()).resolves.toEqual({
            "m.upload.size": 1,
        });
        expect(getMediaConfig).toHaveBeenCalledTimes(1);
        expect(getMediaConfig).toHaveBeenCalledWith(true);
    });

    it("falls back to the deprecated config only on a 404", async () => {
        const getMediaConfig = vi.fn(async (authenticated?: boolean) => {
            if (authenticated) {
                throw new MatrixError(
                    { errcode: "M_UNRECOGNIZED", error: "Unrecognized" },
                    404,
                );
            }
            return { "m.upload.size": 2 };
        });
        fake.getMediaConfig = getMediaConfig;
        await expect(driver().getMediaConfig()).resolves.toEqual({
            "m.upload.size": 2,
        });
        expect(getMediaConfig).toHaveBeenLastCalledWith(false);
    });

    it("lets other errors reach the caller without a fallback", async () => {
        const err = new MatrixError(
            { errcode: "M_UNKNOWN", error: "boom" },
            500,
        );
        const getMediaConfig = vi.fn(async () => {
            throw err;
        });
        fake.getMediaConfig = getMediaConfig;
        await expect(driver().getMediaConfig()).rejects.toBe(err);
        expect(getMediaConfig).toHaveBeenCalledTimes(1);
    });
});

describe("ZamWidgetDriver sendToDevice", () => {
    const fake = fakeClient as unknown as Record<string, unknown>;
    const ME = "@me:example.org";
    const BOB = "@bob:example.org";

    function driver() {
        return new ZamWidgetDriver({
            roomId: ROOM,
            owner: undefined as never,
            canUseRoom: () => false,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
    }

    /** `known` maps each user to the device ids the SDK reports for them. */
    function setup(known: Record<string, string[]>, crypto = true) {
        const getUserDeviceInfo = vi.fn(
            async () =>
                new Map(
                    Object.entries(known).map(([userId, ids]) => [
                        userId,
                        new Map(ids.map((id) => [id, {}])),
                    ]),
                ),
        );
        const encryptAndSendToDevice = vi.fn(async () => {});
        const sendToDevice = vi.fn(async () => {});
        fake.getCrypto = () => (crypto ? { getUserDeviceInfo } : undefined);
        fake.getUserId = () => ME;
        fake.getDeviceId = () => "MINE";
        fake.encryptAndSendToDevice = encryptAndSendToDevice;
        fake.sendToDevice = sendToDevice;
        return { getUserDeviceInfo, encryptAndSendToDevice, sendToDevice };
    }

    afterEach(() => {
        delete fake.getCrypto;
        delete fake.getUserId;
        delete fake.getDeviceId;
        delete fake.encryptAndSendToDevice;
        delete fake.sendToDevice;
    });

    it("expands a * device to every known device with one encrypted send", async () => {
        const { getUserDeviceInfo, encryptAndSendToDevice } = setup({
            [BOB]: ["A", "B"],
            [ME]: ["MINE", "PHONE"],
        });
        const payload = { hello: 1 };
        await driver().sendToDevice("t", true, {
            [BOB]: { "*": payload },
            [ME]: { "*": payload },
        });
        expect(getUserDeviceInfo).toHaveBeenCalledWith([BOB, ME], true);
        expect(encryptAndSendToDevice).toHaveBeenCalledTimes(1);
        expect(encryptAndSendToDevice).toHaveBeenCalledWith(
            "t",
            [
                { userId: BOB, deviceId: "A" },
                { userId: BOB, deviceId: "B" },
                { userId: ME, deviceId: "PHONE" },
            ],
            payload,
        );
    });

    it("lets an explicit device override the * payload without a second send to it", async () => {
        const { encryptAndSendToDevice } = setup({ [BOB]: ["A", "B"] });
        const wildcard = { v: "wild" };
        const explicit = { v: "explicit" };
        await driver().sendToDevice("t", true, {
            [BOB]: { "*": wildcard, A: explicit },
        });
        expect(encryptAndSendToDevice.mock.calls).toEqual([
            ["t", [{ userId: BOB, deviceId: "B" }], wildcard],
            ["t", [{ userId: BOB, deviceId: "A" }], explicit],
        ]);
    });

    it("never targets the sender's own device", async () => {
        const { encryptAndSendToDevice } = setup({ [ME]: ["MINE", "PHONE"] });
        await driver().sendToDevice("t", true, { [ME]: { "*": { x: 1 } } });
        expect(encryptAndSendToDevice).toHaveBeenCalledWith(
            "t",
            [{ userId: ME, deviceId: "PHONE" }],
            { x: 1 },
        );
    });

    it("sends an explicit device without looking up device lists", async () => {
        const { getUserDeviceInfo, encryptAndSendToDevice } = setup({
            [BOB]: ["A"],
        });
        const payload = { x: 2 };
        await driver().sendToDevice("t", true, { [BOB]: { A: payload } });
        expect(getUserDeviceInfo).not.toHaveBeenCalled();
        expect(encryptAndSendToDevice).toHaveBeenCalledWith(
            "t",
            [{ userId: BOB, deviceId: "A" }],
            payload,
        );
    });

    it("throws instead of reporting success when crypto is unavailable", async () => {
        const { encryptAndSendToDevice } = setup({ [BOB]: ["A"] }, false);
        await expect(
            driver().sendToDevice("t", true, { [BOB]: { "*": { x: 1 } } }),
        ).rejects.toThrow();
        expect(encryptAndSendToDevice).not.toHaveBeenCalled();
    });

    it("leaves an unencrypted * to the server", async () => {
        const { sendToDevice, encryptAndSendToDevice } = setup({});
        const payload = { x: 3 };
        await driver().sendToDevice("t", false, { [BOB]: { "*": payload } });
        expect(encryptAndSendToDevice).not.toHaveBeenCalled();
        expect(sendToDevice).toHaveBeenCalledTimes(1);
        const [, map] = sendToDevice.mock.calls[0] as unknown as [
            string,
            Map<string, Map<string, unknown>>,
        ];
        expect(map.get(BOB)?.get("*")).toBe(payload);
    });
});

const OTHER = "!other:example.org";
const THIRD = "!third:example.org";

function msg(roomId: string, eventId: string, ts = Date.now()): MatrixEvent {
    return new MatrixEvent({
        type: "m.room.message",
        room_id: roomId,
        event_id: eventId,
        sender: "@me:example.org",
        origin_server_ts: ts,
        content: { msgtype: "m.text", body: eventId },
    });
}

describe("ZamWidgetDriver across rooms", () => {
    const timelines = new Map<string, MatrixEvent[]>();
    const stateByRoom = new Map<string, ServerStateEvent[]>();
    const joined = [ROOM, OTHER, THIRD];
    const fake = fakeClient as unknown as Record<string, unknown>;

    /** OTHER is covered by a timeline capability, THIRD is not. */
    function driver(canUse: (id: string) => boolean = (id) => id === OTHER) {
        return new ZamWidgetDriver({
            roomId: ROOM,
            owner: undefined as never,
            canUseRoom: canUse,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
    }

    beforeEach(() => {
        clearWidgetStateReads();
        timelines.clear();
        stateByRoom.clear();
        fake.getRooms = () =>
            joined.map((id) => ({
                roomId: id,
                getMyMembership: () => "join",
            }));
        fake.getRoom = (id: string) => ({
            roomId: id,
            getLiveTimeline: () => ({
                getEvents: () => timelines.get(id) ?? [],
                getPaginationToken: () => null,
            }),
            currentState: { getStateEvents: () => [] },
            getAccountData: () => undefined,
        });
        fake.roomState = vi.fn(async (id: string) => stateByRoom.get(id) ?? []);
        fake.sendEvent = vi.fn(async () => ({ event_id: "$sent" }));
        fake.redactEvent = vi.fn(async () => ({ event_id: "$red" }));
    });

    afterEach(() => {
        activeClient = fakeClient;
        vi.useRealTimers();
        for (const k of [
            "getRooms",
            "getRoom",
            "roomState",
            "sendEvent",
            "sendStateEvent",
            "redactEvent",
            "http",
        ])
            delete fake[k];
    });

    it("sends to another covered room under that room id", async () => {
        const res = await driver().sendEvent(
            "m.room.message",
            { body: "hi" },
            null,
            OTHER,
        );
        expect(fake.sendEvent).toHaveBeenCalledWith(OTHER, "m.room.message", {
            body: "hi",
        });
        expect(res).toEqual({ roomId: OTHER, eventId: "$sent" });
    });

    it("sends to the viewed room when no room is named", async () => {
        const res = await driver().sendEvent("m.room.message", {}, null, null);
        expect(fake.sendEvent).toHaveBeenCalledWith(ROOM, "m.room.message", {});
        expect(res.roomId).toBe(ROOM);
    });

    it("refuses to send to a room no timeline capability covers", async () => {
        await expect(
            driver().sendEvent("m.room.message", {}, null, THIRD),
        ).rejects.toThrow();
        expect(fake.sendEvent).not.toHaveBeenCalled();
    });

    it("reads the timeline of several named rooms and drops uncovered ones", async () => {
        timelines.set(ROOM, [msg(ROOM, "$a", 1000)]);
        timelines.set(OTHER, [msg(OTHER, "$b", 2000)]);
        timelines.set(THIRD, [msg(THIRD, "$c")]);
        const events = await driver().readRoomEvents(
            "m.room.message",
            undefined,
            0,
            [ROOM, OTHER, THIRD],
        );
        expect(events.map((e) => e.event_id)).toEqual(["$a", "$b"]);
        expect(events[1].room_id).toBe(OTHER);
    });

    it("reads every joined room that is covered for the wildcard", async () => {
        timelines.set(ROOM, [msg(ROOM, "$a", 1000)]);
        timelines.set(OTHER, [msg(OTHER, "$b", 2000)]);
        timelines.set(THIRD, [msg(THIRD, "$c")]);
        const events = await driver().readRoomTimeline(
            Symbols.AnyRoom,
            "m.room.message",
            undefined,
            undefined,
            0,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$a", "$b"]);
    });

    it("reads the state of each named room from that room", async () => {
        const ev = (content: Record<string, unknown>): ServerStateEvent => ({
            type: "net.nordeck.whiteboard",
            state_key: "board",
            event_id: "$s",
            sender: "@me:example.org",
            origin_server_ts: 1,
            content,
        });
        stateByRoom.set(ROOM, [ev({ x: 1 })]);
        stateByRoom.set(OTHER, [ev({ x: 2 })]);
        const d = driver();
        // The request named OTHER, so its state comes from the server.
        d.noteNamedRooms([OTHER]);
        const both = await d.readStateEvents(
            "net.nordeck.whiteboard",
            undefined,
            0,
            [ROOM, OTHER],
        );
        expect(both.map((e) => [e.room_id, e.content])).toEqual([
            [ROOM, { x: 1 }],
            [OTHER, { x: 2 }],
        ]);
        const other = await d.readRoomState(
            OTHER,
            "net.nordeck.whiteboard",
            "board",
        );
        expect(other[0].content).toEqual({ x: 2 });
        expect(fake.roomState).toHaveBeenCalledWith(OTHER);
        expect(fake.roomState).toHaveBeenCalledWith(ROOM);
    });

    it("reads the state of a wildcard over many rooms from the viewed room only", async () => {
        const many = Array.from({ length: 20 }, (_, i) => `!r${i}:example.org`);
        fake.getRooms = () =>
            [ROOM, ...many].map((id) => ({
                roomId: id,
                getMyMembership: () => "join",
            }));
        await driver(() => true).readStateEvents(
            "net.nordeck.whiteboard",
            undefined,
            0,
            [Symbols.AnyRoom],
        );
        expect(fake.roomState).toHaveBeenCalledTimes(1);
        expect(fake.roomState).toHaveBeenCalledWith(ROOM);
    });

    it("runs at most four server state reads at once", async () => {
        const ids = Array.from({ length: 12 }, (_, i) => `!n${i}:example.org`);
        let inFlight = 0;
        let peak = 0;
        fake.roomState = vi.fn(async () => {
            inFlight++;
            peak = Math.max(peak, inFlight);
            await new Promise((r) => setTimeout(r, 5));
            inFlight--;
            return [];
        });
        const d = driver(() => true);
        d.noteNamedRooms(ids);
        await d.readStateEvents("net.nordeck.whiteboard", undefined, 0, ids);
        expect(fake.roomState).toHaveBeenCalledTimes(12);
        expect(peak).toBe(4);
    });

    it("redacts through the SDK's redaction call, not a raw event", async () => {
        const res = await driver().sendEvent(
            "m.room.redaction",
            { redacts: "$x", reason: "spam" },
            null,
            OTHER,
        );
        expect(fake.redactEvent).toHaveBeenCalledWith(OTHER, "$x", undefined, {
            reason: "spam",
        });
        expect(fake.sendEvent).not.toHaveBeenCalled();
        expect(res).toEqual({ roomId: OTHER, eventId: "$red" });
    });

    it("refuses a redaction without an event id", async () => {
        await expect(
            driver().sendEvent("m.room.redaction", {}, null, ROOM),
        ).rejects.toThrow();
        expect(fake.redactEvent).not.toHaveBeenCalled();
    });

    it("limits a state read across rooms", async () => {
        const st = (content: Record<string, unknown>): ServerStateEvent => ({
            type: "net.nordeck.whiteboard",
            state_key: "board",
            event_id: "$s",
            sender: "@me:example.org",
            origin_server_ts: 1,
            content,
        });
        stateByRoom.set(ROOM, [st({ x: 1 })]);
        stateByRoom.set(OTHER, [st({ x: 2 })]);
        const d = driver();
        d.noteNamedRooms([OTHER]);
        const one = await d.readStateEvents(
            "net.nordeck.whiteboard",
            undefined,
            1,
            [ROOM, OTHER],
        );
        expect(one).toHaveLength(1);
    });

    /** A server with the filtered request: ROOM holds its create event and a board. */
    function answerFiltered() {
        const board = { title: "first" };
        const authedRequest = vi.fn(async () => ({
            pos: "1",
            rooms: {
                [ROOM]: {
                    required_state: [
                        { type: "m.room.create", state_key: "", content: {} },
                        {
                            type: "net.nordeck.whiteboard",
                            state_key: "board",
                            event_id: "$s",
                            content: { ...board },
                        },
                    ],
                },
            },
        }));
        fake.http = { authedRequest };
        return { authedRequest, board };
    }

    it("reads widget state with one filtered request", async () => {
        const { authedRequest } = answerFiltered();
        const d = driver();
        const [boards, one, none] = await Promise.all([
            d.readRoomState(ROOM, "net.nordeck.whiteboard", undefined),
            d.readRoomState(ROOM, "net.nordeck.whiteboard", "board"),
            d.readRoomState(ROOM, "m.room.topic", undefined),
        ]);
        expect(boards.map((e) => [e.room_id, e.event_id])).toEqual([
            [ROOM, "$s"],
        ]);
        expect(one).toEqual(boards);
        expect(none).toEqual([]);
        expect(fake.roomState).not.toHaveBeenCalled();
        expect(authedRequest).toHaveBeenCalledTimes(1);
        expect(authedRequest).toHaveBeenCalledWith(
            Method.Post,
            "/sync",
            { timeout: 0 },
            {
                conn_id: "zam-widget-state",
                lists: {},
                room_subscriptions: {
                    [ROOM]: {
                        timeline_limit: 0,
                        required_state: [
                            ["m.room.create", ""],
                            ["net.nordeck.whiteboard", "*"],
                            ["m.room.topic", "*"],
                        ],
                    },
                },
            },
            {
                prefix: "/_matrix/client/unstable/org.matrix.simplified_msc3575",
                localTimeoutMs: 10_000,
            },
        );
    });

    it("shares one reader between the widgets of a client", async () => {
        const { authedRequest } = answerFiltered();
        await Promise.all([
            driver().readRoomState(ROOM, "net.nordeck.whiteboard", undefined),
            driver().readRoomState(ROOM, "m.room.topic", undefined),
        ]);
        expect(authedRequest).toHaveBeenCalledTimes(1);
    });

    it("reads back a state event it just sent", async () => {
        const { authedRequest, board } = answerFiltered();
        fake.sendStateEvent = vi.fn(async () => {
            board.title = "second";
            return { event_id: "$sent" };
        });
        const d = driver();
        const read = () =>
            d.readRoomState(ROOM, "net.nordeck.whiteboard", "board");
        expect((await read())[0].content).toEqual({ title: "first" });
        await d.sendEvent(
            "net.nordeck.whiteboard",
            { title: "second" },
            "board",
        );
        expect((await read())[0].content).toEqual({ title: "second" });
        expect(authedRequest).toHaveBeenCalledTimes(2);
    });

    it("sends no queued state read once the client was replaced", async () => {
        const { authedRequest } = answerFiltered();
        const answer = await authedRequest();
        authedRequest.mockClear();
        let release = () => {};
        authedRequest.mockReturnValueOnce(
            new Promise((resolve) => (release = () => resolve(answer))),
        );
        const d = driver();
        d.noteNamedRooms([OTHER]);
        const first = d.readRoomState(
            ROOM,
            "net.nordeck.whiteboard",
            undefined,
        );
        await Promise.resolve();
        const queued = d.readRoomState(
            OTHER,
            "net.nordeck.whiteboard",
            undefined,
        );
        activeClient = new EventEmitter();
        release();
        await Promise.all([first, queued]);
        expect(authedRequest).toHaveBeenCalledTimes(1);
        expect(fake.roomState).not.toHaveBeenCalled();
    });

    it("gives up on a full state download that hangs", async () => {
        vi.useFakeTimers();
        stateByRoom.set(ROOM, [
            { type: "net.nordeck.whiteboard", state_key: "b", content: {} },
        ]);
        const download = fake.roomState;
        fake.roomState = vi.fn(() => new Promise(() => {}));
        const d = driver();
        const hung = d.readRoomState(ROOM, "net.nordeck.whiteboard", undefined);
        await vi.advanceTimersByTimeAsync(180_000);
        expect(await hung).toEqual([]);
        fake.roomState = download;
        const again = await d.readRoomState(
            ROOM,
            "net.nordeck.whiteboard",
            undefined,
        );
        expect(again).toHaveLength(1);
    });

    it("answers nothing for an uncovered room's state", async () => {
        stateByRoom.set(THIRD, [
            {
                type: "net.nordeck.whiteboard",
                state_key: "board",
                content: {},
            },
        ]);
        const events = await driver().readRoomState(
            THIRD,
            "net.nordeck.whiteboard",
            undefined,
        );
        expect(events).toEqual([]);
        expect(fake.roomState).not.toHaveBeenCalledWith(THIRD);
    });
});

describe("mountWidget cross-room feeds", () => {
    beforeEach(() => fakeClient.removeAllListeners());
    afterEach(() => vi.restoreAllMocks());

    it("feeds timeline events from a covered room, and no other", () => {
        vi.spyOn(
            ClientWidgetApi.prototype,
            "canUseRoomTimeline",
        ).mockImplementation((id) => id === OTHER);
        const feed = vi
            .spyOn(ClientWidgetApi.prototype, "feedEvent")
            .mockResolvedValue(undefined);
        let api: ClientWidgetApi | null = null;
        const orig = ClientWidgetApi.prototype.setViewedRoomId;
        vi.spyOn(
            ClientWidgetApi.prototype,
            "setViewedRoomId",
        ).mockImplementation(function (this: ClientWidgetApi, id) {
            api = this;
            return orig.call(this, id);
        });
        const m = mount();
        api!.emit("ready");
        fakeClient.emit(
            RoomEvent.Timeline,
            msg(OTHER, "$o"),
            { roomId: OTHER },
            false,
            false,
        );
        fakeClient.emit(
            RoomEvent.Timeline,
            msg(THIRD, "$h"),
            { roomId: THIRD },
            false,
            false,
        );
        expect(feed).toHaveBeenCalledTimes(1);
        expect(feed.mock.calls[0][0]).toMatchObject({
            event_id: "$o",
            room_id: OTHER,
        });
        m.dispose();
    });
});

describe("ZamWidgetDriver MSC4533 LiveKit actions", () => {
    const fake = fakeClient as unknown as Record<string, unknown>;
    const authedRequest = vi.fn();
    const PREFIX = "/_matrix/client/unstable/io.element.msc4195";

    function driver() {
        return new ZamWidgetDriver({
            roomId: ROOM,
            owner: undefined as never,
            canUseRoom: () => false,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
    }

    beforeEach(() => {
        authedRequest.mockReset();
        fake.http = { authedRequest };
    });

    afterEach(() => {
        delete fake.http;
        delete fake.doesServerSupportUnstableFeature;
    });

    it("uses the MSC4195 stable v1 prefix when org.matrix.msc4195.stable is advertised", async () => {
        fake.doesServerSupportUnstableFeature = vi.fn(
            async (f: string) => f === "org.matrix.msc4195.stable",
        );
        authedRequest.mockResolvedValue({ jwt: "stable-jwt" });
        const tokenReq = {
            server_name: "example.org",
            url: "wss://sfu.example.org",
            room_id: ROOM,
            slot_id: "com.example.game#lobby",
            member_id: "@me:example.org:DEV",
        };
        await expect(driver().getRtcLivekitToken(tokenReq)).resolves.toEqual({
            jwt: "stable-jwt",
        });
        expect(authedRequest).toHaveBeenLastCalledWith(
            Method.Post,
            "/rtc/livekit/get_token",
            undefined,
            tokenReq,
            { prefix: ClientPrefix.V1 },
        );

        const leaveReq = {
            url: "wss://sfu.example.org",
            room_id: ROOM,
            slot_id: "com.example.game#lobby",
            member_id: "@me:example.org:DEV",
            delay_id: "delay-1",
        };
        authedRequest.mockResolvedValue({});
        await expect(
            driver().delegateRtcLivekitDelayedLeave(leaveReq),
        ).resolves.toEqual({});
        expect(authedRequest).toHaveBeenLastCalledWith(
            Method.Post,
            "/rtc/livekit/delegate_delayed_leave",
            undefined,
            leaveReq,
            { prefix: ClientPrefix.V1 },
        );
    });

    it("relays get_token data verbatim and returns the reply unchanged", async () => {
        const data = {
            server_name: "example.org",
            url: "wss://sfu.example.org",
            room_id: ROOM,
            slot_id: "com.example.game#lobby",
            member_id: "@me:example.org:DEV",
            extra: "kept",
        };
        const reply = { jwt: "jwt-value", url: "wss://sfu.example.org", x: 1 };
        authedRequest.mockResolvedValue(reply);
        const res = await driver().getRtcLivekitToken(data);
        expect(authedRequest).toHaveBeenCalledTimes(1);
        const [method, path, query, body, opts] = authedRequest.mock.calls[0];
        expect(method).toBe(Method.Post);
        expect(path).toBe("/rtc/livekit/get_token");
        expect(query).toBeUndefined();
        expect(body).toBe(data);
        expect(opts).toEqual({ prefix: PREFIX });
        expect(res).toBe(reply);
    });

    it("relays delegate_delayed_leave data verbatim and returns the reply unchanged", async () => {
        const data = {
            url: "wss://sfu.example.org",
            room_id: ROOM,
            slot_id: "com.example.game#lobby",
            member_id: "@me:example.org:DEV",
            delay_id: "delay-1",
        };
        const reply = { delay_id: "delay-1", extra: true };
        authedRequest.mockResolvedValue(reply);
        const res = await driver().delegateRtcLivekitDelayedLeave(data);
        const [method, path, , body, opts] = authedRequest.mock.calls[0];
        expect(method).toBe(Method.Post);
        expect(path).toBe("/rtc/livekit/delegate_delayed_leave");
        expect(body).toBe(data);
        expect(opts).toEqual({ prefix: PREFIX });
        expect(res).toBe(reply);
    });

    it("lets a homeserver error reach the widget unchanged", async () => {
        const err = new Error("forbidden");
        authedRequest.mockRejectedValue(err);
        await expect(
            driver().getRtcLivekitToken({
                server_name: "example.org",
                url: "wss://sfu.example.org",
                room_id: ROOM,
                slot_id: "com.example.game#lobby",
                member_id: "@me:example.org:DEV",
            }),
        ).rejects.toBe(err);
    });

    it("names the SFU url from a get_token reply to the proxy bypass before returning", async () => {
        vi.mocked(bypassProxyFor).mockClear();
        authedRequest.mockResolvedValue({
            jwt: "jwt-value",
            url: "wss://sfu.example.net",
        });
        await driver().getRtcLivekitToken({
            server_name: "example.org",
            url: "wss://sfu.example.net",
            room_id: ROOM,
            slot_id: "com.example.game#lobby",
            member_id: "@me:example.org:DEV",
        });
        expect(bypassProxyFor).toHaveBeenCalledWith("wss://sfu.example.net");
    });

    it("names each livekit_service_url from getRtcTransports to the proxy bypass", async () => {
        vi.mocked(bypassProxyFor).mockClear();
        vi.mocked(configuredRtcFoci).mockResolvedValueOnce([
            { type: "livekit", livekit_service_url: "https://a.example.net" },
            {
                type: "livekit",
                livekit_service_url: "https://b.example.net/jwt",
            },
        ] as never);
        const res = await driver().getRtcTransports();
        expect(res.rtc_transports).toHaveLength(2);
        expect(bypassProxyFor).toHaveBeenCalledTimes(2);
        expect(bypassProxyFor).toHaveBeenCalledWith("https://a.example.net");
        expect(bypassProxyFor).toHaveBeenCalledWith(
            "https://b.example.net/jwt",
        );
    });

    it("forwards MatrixError status, headers, url, and response via processError", () => {
        const err = new MatrixError(
            { errcode: "M_UNRECOGNIZED", error: "Unrecognized request" },
            404,
            "https://hs.example.org/_matrix/client/v1/rtc/livekit/delegate_delayed_leave",
            undefined,
            new Headers({ "retry-after": "5" }),
        );
        expect(driver().processError(err)).toEqual({
            matrix_api_error: {
                http_status: 404,
                http_headers: { "retry-after": "5" },
                url: "https://hs.example.org/_matrix/client/v1/rtc/livekit/delegate_delayed_leave",
                response: {
                    errcode: "M_UNRECOGNIZED",
                    error: "Unrecognized request",
                },
            },
        });
    });

    describe("through ClientWidgetApi", () => {
        function createApi(approvedCaps: string[] = []) {
            const iframe = document.createElement("iframe");
            document.body.appendChild(iframe);
            const drv = new ZamWidgetDriver({
                roomId: ROOM,
                owner: undefined as never,
                canUseRoom: () => false,
                hasExplicitTimeline: () => false,
                requestCapabilities: async (requested) =>
                    new Set(
                        [...requested].filter((c) => approvedCaps.includes(c)),
                    ),
                requestOpenId: async () => false,
            });
            const api = new ClientWidgetApi(
                new Widget({
                    id: "w1",
                    creatorUserId: "@me:example.org",
                    type: "m.custom",
                    url: "https://widget.example.org/",
                    name: "Test",
                    data: {},
                    waitForIframeLoad: true,
                }),
                iframe,
                drv,
            );
            vi.spyOn(api.transport, "send").mockResolvedValue({});
            const reply = vi
                .spyOn(api.transport, "reply")
                .mockResolvedValue(undefined);
            return {
                api,
                reply,
                sendFromWidget(action: string, data: Record<string, unknown>) {
                    api.transport.emit(
                        "message",
                        new CustomEvent("message", {
                            detail: {
                                api: "fromWidget",
                                widgetId: "w1",
                                requestId: `req-${action}`,
                                action,
                                data,
                            },
                        }),
                    );
                },
                cleanup() {
                    api.stop();
                    iframe.remove();
                },
            };
        }

        it("rejects get_token with Missing capability when not approved", async () => {
            const { sendFromWidget, reply, cleanup } = createApi([]);
            try {
                sendFromWidget(
                    WidgetApiFromWidgetAction.MSC4533RtcLivekitGetToken,
                    {
                        server_name: "example.org",
                        url: "wss://sfu.example.org",
                        room_id: ROOM,
                        slot_id: "com.example.game#lobby",
                        member_id: "@me:example.org:DEV",
                    },
                );
                await vi.waitFor(() => expect(reply).toHaveBeenCalledTimes(1));
                expect(reply.mock.calls[0][1]).toEqual({
                    error: { message: "Missing capability" },
                });
                expect(authedRequest).not.toHaveBeenCalled();
            } finally {
                cleanup();
            }
        });

        it("returns matrix_api_error details when delegated leave is unsupported (404 M_UNRECOGNIZED)", async () => {
            const cap =
                MatrixCapabilities.MSC4533RtcLivekitDelegateDelayedLeave;
            const { api, sendFromWidget, reply, cleanup } = createApi([cap]);
            try {
                const notified = new Promise<void>((resolve) =>
                    api.once("capabilitiesNotified", () => resolve()),
                );
                sendFromWidget(
                    WidgetApiFromWidgetAction.MSC2974RenegotiateCapabilities,
                    { capabilities: [cap] },
                );
                await notified;
                reply.mockClear();

                const hsError = new MatrixError(
                    {
                        errcode: "M_UNRECOGNIZED",
                        error: "Unrecognized request",
                    },
                    404,
                    "https://hs.example.org/_matrix/client/v1/rtc/livekit/delegate_delayed_leave",
                );
                authedRequest.mockRejectedValue(hsError);

                sendFromWidget(
                    WidgetApiFromWidgetAction.MSC4533RtcLivekitDelegateDelayedLeave,
                    {
                        url: "wss://sfu.example.org",
                        room_id: ROOM,
                        slot_id: "com.example.game#lobby",
                        member_id: "@me:example.org:DEV",
                        delay_id: "delay-1",
                    },
                );
                await vi.waitFor(() => expect(reply).toHaveBeenCalledTimes(1));
                expect(reply.mock.calls[0][1]).toMatchObject({
                    error: {
                        matrix_api_error: {
                            http_status: 404,
                            response: {
                                errcode: "M_UNRECOGNIZED",
                                error: "Unrecognized request",
                            },
                        },
                    },
                });
            } finally {
                cleanup();
            }
        });

        it("advertises org.matrix.msc4533 in supported_api_versions", () => {
            const { sendFromWidget, reply, cleanup } = createApi([]);
            try {
                sendFromWidget(
                    WidgetApiFromWidgetAction.SupportedApiVersions,
                    {},
                );
                expect(reply).toHaveBeenCalledTimes(1);
                const body = reply.mock.calls[0][1] as {
                    supported_versions: string[];
                };
                expect(body.supported_versions).toContain(
                    UnstableApiVersion.MSC4533,
                );
            } finally {
                cleanup();
            }
        });
    });
});

describe("ZamWidgetDriver timeline backfill", () => {
    const fake = fakeClient as unknown as Record<string, unknown>;
    let liveEvents: MatrixEvent[];
    let token: string | null;
    let encrypted: boolean;
    let pages: Map<string | null, { chunk: unknown[]; end?: string }>;
    let requested: unknown[][];

    function driver() {
        return new ZamWidgetDriver({
            roomId: ROOM,
            owner: undefined as never,
            canUseRoom: () => false,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
    }

    function serverMsg(eventId: string, ts: number, type = "m.room.message") {
        return {
            type,
            event_id: eventId,
            room_id: ROOM,
            sender: "@me:example.org",
            origin_server_ts: ts,
            content: { msgtype: "m.text", body: eventId },
        };
    }

    beforeEach(() => {
        clearWidgetHistoryCache();
        liveEvents = [msg(ROOM, "$m2", 2000)];
        token = "tok1";
        encrypted = false;
        pages = new Map();
        requested = [];
        fake.getRoom = () => ({
            roomId: ROOM,
            getLiveTimeline: () => ({
                getEvents: () => liveEvents,
                getPaginationToken: () => token,
            }),
            currentState: { getStateEvents: () => [] },
            getAccountData: () => undefined,
        });
        fake.getUserId = () => "@me:example.org";
        fake.isRoomEncrypted = () => encrypted;
        fake.getEventMapper = () => (raw: object) =>
            new MatrixEvent(raw as never);
        fake.decryptEventIfNeeded = vi.fn(async () => undefined);
        fake.createMessagesRequest = vi.fn(
            async (roomId: string, from: string | null, ...rest: unknown[]) => {
                requested.push([roomId, from, ...rest]);
                return pages.get(from) ?? { chunk: [] };
            },
        );
    });

    afterEach(() => {
        for (const k of [
            "getRoom",
            "getUserId",
            "isRoomEncrypted",
            "getEventMapper",
            "decryptEventIfNeeded",
            "createMessagesRequest",
        ])
            delete fake[k];
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("pages older matches from the server past the loaded timeline, oldest first", async () => {
        pages.set("tok1", {
            chunk: [
                serverMsg("$m1", 1500),
                serverMsg("$topic", 1400, "m.room.topic"),
                serverMsg("$m0", 1000),
            ],
            end: "tok2",
        });
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            3,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m0", "$m1", "$m2"]);
        expect(requested).toHaveLength(1);
        expect(requested[0].slice(0, 4)).toEqual([
            ROOM,
            "tok1",
            // Two are wanted, and every event of the page is one.
            100,
            Direction.Backward,
        ]);
    });

    it("does not fetch encrypted events for a redaction read, which never needs them", async () => {
        encrypted = true;
        await driver().readRoomTimeline(
            ROOM,
            "m.room.redaction",
            undefined,
            undefined,
            5,
            undefined,
        );
        const filter = requested[0][4] as unknown as {
            getRoomTimelineFilterComponent(): {
                toJSON(): { types?: string[] };
            };
        };
        expect(filter.getRoomTimelineFilterComponent().toJSON().types).toEqual([
            "m.room.redaction",
        ]);
    });

    it("asks for every type but the frequent plain ones in an encrypted room", async () => {
        encrypted = true;
        const timelineFilter = (call: unknown[]) =>
            (
                call[4] as {
                    getRoomTimelineFilterComponent(): { toJSON(): object };
                }
            )
                .getRoomTimelineFilterComponent()
                .toJSON();
        const read = (type: string) =>
            driver().readRoomTimeline(
                ROOM,
                type,
                undefined,
                undefined,
                5,
                undefined,
            );
        await read("m.room.message");
        expect(timelineFilter(requested[0])).toEqual({
            not_types: [
                "m.room.member",
                "m.reaction",
                "m.room.redaction",
                "m.call.member",
                "org.matrix.msc3401.call.member",
                "m.room.server_acl",
            ],
        });
        // One of those is asked for by its type.
        await read("m.reaction");
        expect(timelineFilter(requested[1])).toEqual({
            types: ["m.reaction", "m.room.encrypted"],
        });
    });

    it("does not page when the start of the room is already loaded", async () => {
        token = null;
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            5,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m2"]);
        expect(fake.createMessagesRequest).not.toHaveBeenCalled();
    });

    it("does not page when the loaded timeline already holds the limit", async () => {
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            1,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m2"]);
        expect(fake.createMessagesRequest).not.toHaveBeenCalled();
    });

    it("drops server events already loaded in memory", async () => {
        pages.set("tok1", {
            chunk: [serverMsg("$m2", 2000), serverMsg("$m1", 1500)],
        });
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            5,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m1", "$m2"]);
    });

    it("stops at since and returns the events after it", async () => {
        pages.set("tok1", {
            chunk: [
                serverMsg("$m1", 1500),
                serverMsg("$since", 1200),
                serverMsg("$m0", 1000),
            ],
            end: "tok2",
        });
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            0,
            "$since",
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m1", "$m2"]);
        expect(requested).toHaveLength(1);
    });

    it("does not match encrypted events that stay undecrypted", async () => {
        encrypted = true;
        pages.set("tok1", {
            chunk: [serverMsg("$enc", 1500, "m.room.encrypted")],
        });
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            5,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m2"]);
    });

    it("leaves out an event that could not be decrypted", async () => {
        encrypted = true;
        pages.set("tok1", {
            chunk: [
                serverMsg("$enc", 1500, "m.room.encrypted"),
                serverMsg("$m1", 1400),
            ],
        });
        // As the SDK does it: a message with an error text.
        fake.decryptEventIfNeeded = vi.fn(async (ev: MatrixEvent) => {
            Object.assign(ev, {
                clearEvent: {
                    type: "m.room.message",
                    content: { msgtype: "m.bad.encrypted", body: "error" },
                },
                _decryptionFailureReason: "UNKNOWN_ERROR",
            });
        });
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            5,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m1", "$m2"]);
    });

    it("returns the loaded timeline when the backfill request fails", async () => {
        fake.createMessagesRequest = vi.fn(async () => {
            throw new Error("boom");
        });
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            3,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$m2"]);
        expect(warn).toHaveBeenCalled();
    });

    it("returns the matches found when the budget runs out mid-scan, without throwing", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(1_000_000);
        pages.set("tok1", { chunk: [serverMsg("$a", 1500)], end: "tok2" });
        pages.set("tok2", { chunk: [serverMsg("$b", 1400)], end: "tok3" });
        pages.set("tok3", { chunk: [serverMsg("$c", 1300)], end: "tok4" });
        // Each server request takes 4 s, so the 6 s budget lasts two pages.
        const base = fake.createMessagesRequest as (
            ...args: unknown[]
        ) => Promise<unknown>;
        fake.createMessagesRequest = vi.fn(async (...args: unknown[]) => {
            vi.setSystemTime(Date.now() + 4000);
            return base(...args);
        });
        const events = await driver().readRoomTimeline(
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            0,
            undefined,
        );
        expect(events.map((e) => e.event_id)).toEqual(["$b", "$a", "$m2"]);
        expect(fake.createMessagesRequest).toHaveBeenCalledTimes(2);
    });

    it("shares one budget across the rooms of a wildcard read", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(1_000_000);
        const rooms = [ROOM, OTHER, THIRD];
        fake.getRooms = () =>
            rooms.map((id) => ({ roomId: id, getMyMembership: () => "join" }));
        fake.getRoom = (id: string) => ({
            roomId: id,
            getLiveTimeline: () => ({
                getEvents: () => [msg(id, `$live-${id}`, 2000)],
                getPaginationToken: () => `tok-${id}`,
            }),
            currentState: { getStateEvents: () => [] },
            getAccountData: () => undefined,
        });
        // Every page is a non-matching event, so each room would page on.
        const createMessages = vi.fn(async (_roomId: string, from: string) => {
            vi.setSystemTime(Date.now() + 4000);
            return {
                chunk: [serverMsg(`$t-${from}`, 1000, "m.room.topic")],
                end: `${from}+`,
            };
        });
        fake.createMessagesRequest = createMessages;
        const d = new ZamWidgetDriver({
            roomId: ROOM,
            owner: undefined as never,
            canUseRoom: () => true,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
        const events = await d.readRoomEvents("m.room.message", undefined, 0, [
            Symbols.AnyRoom,
        ]);
        expect(events.map((e) => e.event_id).sort()).toEqual(
            ["$live-" + ROOM, "$live-" + OTHER, "$live-" + THIRD].sort(),
        );
        // The first room used the whole budget; the others never paged.
        expect(createMessages).toHaveBeenCalledTimes(2);
        const pagedRooms = createMessages.mock.calls.map((call) => call[0]);
        expect(new Set(pagedRooms)).toEqual(new Set([ROOM]));
    });

    describe("history cache", () => {
        const LIMIT3 = [
            ROOM,
            "m.room.message",
            undefined,
            undefined,
            3,
            undefined,
        ] as const;

        /** Two server pages: one match, then the second match on page two. */
        function twoPages() {
            pages.set("tok1", {
                chunk: [
                    serverMsg("$m1", 1500),
                    serverMsg("$topic", 1400, "m.room.topic"),
                ],
                end: "tok2",
            });
            pages.set("tok2", { chunk: [serverMsg("$m0", 1000)], end: "tok3" });
        }

        function read(d = driver(), args: readonly unknown[] = LIMIT3) {
            return d.readRoomTimeline(
                ...(args as Parameters<ZamWidgetDriver["readRoomTimeline"]>),
            );
        }

        const ids = (events: { event_id?: string }[]) =>
            events.map((e) => e.event_id);

        it("a second read of the same history stops at the first cached event", async () => {
            twoPages();
            const first = await read();
            expect(ids(first)).toEqual(["$m0", "$m1", "$m2"]);
            expect(requested).toHaveLength(2);

            const second = await read();
            expect(ids(second)).toEqual(["$m0", "$m1", "$m2"]);
            // Only the page at the loaded timeline's token, which overlaps at once.
            expect(requested).toHaveLength(3);
        });

        it("picks up a message posted after the first read", async () => {
            twoPages();
            await read();
            liveEvents = [msg(ROOM, "$m2", 2000), msg(ROOM, "$m3", 2500)];
            const again = await read();
            expect(ids(again)).toEqual(["$m1", "$m2", "$m3"]);
            expect(requested).toHaveLength(3);
        });

        it("does not reuse the history of another user", async () => {
            twoPages();
            await read();
            fake.getUserId = () => "@other:example.org";
            await read();
            // A full scan again: two pages.
            expect(requested).toHaveLength(4);
        });

        it("does not reuse the history of another client", async () => {
            twoPages();
            await read();
            // A copy of the fake client stands for a second client object.
            const otherClient = { ...fakeClient };
            const other = new ZamWidgetDriver({
                roomId: ROOM,
                owner: { client: otherClient, generation: 2 } as never,
                canUseRoom: () => false,
                hasExplicitTimeline: () => false,
                requestCapabilities: async (r) => r,
                requestOpenId: async () => false,
            });
            const events = await read(other);
            expect(ids(events)).toEqual(["$m0", "$m1", "$m2"]);
            expect(requested).toHaveLength(4);
        });

        it("retries decryption of cached events that were undecryptable", async () => {
            encrypted = true;
            const decrypt = fake.decryptEventIfNeeded as ReturnType<
                typeof vi.fn
            >;
            pages.set("tok1", {
                chunk: [
                    {
                        type: "m.room.encrypted",
                        event_id: "$enc",
                        room_id: ROOM,
                        sender: "@me:example.org",
                        origin_server_ts: 1500,
                        content: {
                            algorithm: "m.megolm.v1.aes-sha2",
                            ciphertext: "x",
                        },
                    },
                ],
                end: "tok2",
            });
            pages.set("tok2", { chunk: [serverMsg("$m0", 1000)] });
            const first = await read();
            expect(ids(first)).toEqual(["$m0", "$m2"]);

            const before = decrypt.mock.calls.length;
            const second = await read();
            expect(ids(second)).toEqual(["$m0", "$m2"]);
            const retried = decrypt.mock.calls
                .slice(before)
                .map((call) => (call[0] as MatrixEvent).getId());
            expect(retried).toContain("$enc");
            expect(requested).toHaveLength(3);
        });

        it("keeps the cached history when a read finds a smaller, unconnected scan", async () => {
            twoPages();
            await read();
            token = "tokX";
            pages.set("tokX", { chunk: [serverMsg("$x", 1800)] });
            await read();
            token = "tok1";
            const again = await read();
            expect(ids(again)).toEqual(["$m0", "$m1", "$m2"]);
            // The unconnected scan, then the overlap page: no full rescan.
            expect(requested).toHaveLength(4);
        });

        it("a failed request leaves the cache usable by the next read", async () => {
            twoPages();
            await read();
            const base = fake.createMessagesRequest as (
                ...args: unknown[]
            ) => Promise<unknown>;
            fake.createMessagesRequest = vi.fn(async () => {
                throw new Error("boom");
            });
            vi.spyOn(console, "warn").mockImplementation(() => {});
            expect(ids(await read())).toEqual(["$m2"]);
            fake.createMessagesRequest = vi.fn(base);
            expect(ids(await read())).toEqual(["$m0", "$m1", "$m2"]);
        });

        it("updates a cached event redacted on the server when the scan overlaps it", async () => {
            twoPages();
            await read();
            pages.set("tok1", {
                chunk: [
                    {
                        ...serverMsg("$m1", 1500),
                        content: {},
                        unsigned: {
                            redacted_because: {
                                type: "m.room.redaction",
                                content: { reason: "Deleted 8-Ball game x" },
                            },
                        },
                    },
                ],
                end: "tok2",
            });
            const again = await read();
            expect(again.find((e) => e.event_id === "$m1")?.content).toEqual(
                {},
            );
            const cached = await driver().readCachedEvent(ROOM, "$m1");
            expect(cached?.getContent()).toEqual({});
            expect(cached?.isRedacted()).toBe(true);
        });

        it("applies a live redaction to cached history and exposes the redaction to reads", async () => {
            twoPages();
            await read();
            const redaction = new MatrixEvent({
                type: "m.room.redaction",
                event_id: "$r1",
                room_id: ROOM,
                sender: "@me:example.org",
                origin_server_ts: 1600,
                redacts: "$m1",
                content: { reason: "Deleted game" },
            });
            fakeClient.emit(ClientEvent.Event, redaction);
            const again = await read();
            expect(again.find((e) => e.event_id === "$m1")?.content).toEqual(
                {},
            );
            const redactions = await read(driver(), [
                ROOM,
                "m.room.redaction",
                undefined,
                undefined,
                400,
                undefined,
            ]);
            expect(redactions.map((e) => e.event_id)).toContain("$r1");
            expect(redactions[0]).toMatchObject({ redacts: "$m1" });
        });

        it("repairs cached history from a server redaction read", async () => {
            twoPages();
            await read();
            pages.set("tokR", {
                chunk: [
                    {
                        ...serverMsg("$r2", 1600, "m.room.redaction"),
                        content: { redacts: "$m1", reason: "Deleted game" },
                    },
                ],
            });
            const tokenBefore = token;
            token = "tokR";
            await read(driver(), [
                ROOM,
                "m.room.redaction",
                undefined,
                undefined,
                400,
                undefined,
            ]);
            token = tokenBefore;
            const again = await read();
            expect(again.find((e) => e.event_id === "$m1")?.content).toEqual(
                {},
            );
        });
    });
});

/**
 * Widget reads against a server with a long history. Each test compares what a
 * read returns with the whole room: it must be the newest matches, without a
 * gap.
 */
describe("ZamWidgetDriver reads of a long history", () => {
    const fake = fakeClient as unknown as Record<string, unknown>;
    const GAME = "moe.crafty.fourinarow";

    interface ModelEvent {
        id: string;
        type: string;
        content: Record<string, unknown>;
        encrypted: boolean;
        /** No key for it. */
        lost?: boolean;
    }

    /** The room, oldest first. `loaded` of them are in the live timeline. */
    let history: ModelEvent[];
    let loaded: number;
    /** The most events the server sends in one page. */
    let pageCap: number;
    /** The `from` and `limit` of every request. */
    let requests: { from: string; limit: number; filter: object }[];
    /** The events that were tried without a key. */
    let undecryptable: Set<MatrixEvent>;
    /** Runs before the server answers. */
    let onRequest: () => Promise<void> | void;

    function raw(i: number) {
        const e = history[i];
        return {
            event_id: e.id,
            room_id: ROOM,
            sender: "@me:example.org",
            origin_server_ts: 1000 + i,
            ...(e.type === "m.room.encryption" && { state_key: "" }),
            ...(e.encrypted
                ? { type: "m.room.encrypted", content: { ciphertext: e.id } }
                : { type: e.type, content: e.content }),
        };
    }

    function text(id: string, msgtype = "m.text"): ModelEvent {
        return {
            id,
            type: "m.room.message",
            content: { msgtype, body: id },
            encrypted: true,
        };
    }

    function game(id: string): ModelEvent {
        return { id, type: GAME, content: { id }, encrypted: true };
    }

    /** `count` events of which every tenth is a game move, the rest text. */
    function chatWithGames(count: number): ModelEvent[] {
        return Array.from({ length: count }, (_, i) =>
            i % 10 === 0 ? game(`$g${i}`) : text(`$t${i}`),
        );
    }

    function matches(
        type: string,
        opts: { msgtype?: string; limit?: number; since?: string } = {},
    ): string[] {
        const after = opts.since
            ? history.findIndex((e) => e.id === opts.since) + 1
            : 0;
        const ids = history
            .slice(after)
            .filter(
                (e) =>
                    e.type === type &&
                    !e.lost &&
                    (!opts.msgtype || e.content.msgtype === opts.msgtype),
            )
            .map((e) => e.id);
        return opts.limit ? ids.slice(-opts.limit) : ids;
    }

    async function read(
        type: string,
        opts: { msgtype?: string; limit?: number; since?: string } = {},
    ): Promise<string[]> {
        const driver = new ZamWidgetDriver({
            roomId: ROOM,
            owner: undefined as never,
            canUseRoom: () => false,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
        const events = await driver.readRoomTimeline(
            ROOM,
            type,
            opts.msgtype,
            undefined,
            opts.limit ?? 0,
            opts.since,
        );
        return events.map((e) => e.event_id);
    }

    /** What a read returned is the end of the full list. */
    function expectNewest(got: string[], all: string[]) {
        expect(got.length).toBeLessThanOrEqual(all.length);
        expect(got).toEqual(all.slice(all.length - got.length));
    }

    beforeEach(() => {
        clearWidgetHistoryCache();
        history = [];
        loaded = 20;
        pageCap = 1000;
        requests = [];
        undecryptable = new Set();
        onRequest = () => {};
        const byId = new Map<string, ModelEvent>();
        const live = new Map<string, MatrixEvent>();
        const liveEvent = (i: number) => {
            const e = history[i];
            let ev = live.get(e.id);
            if (!ev) {
                ev = new MatrixEvent({
                    ...raw(i),
                    type: e.type,
                    content: e.content,
                } as never);
                if (e.lost)
                    Object.assign(ev, {
                        _decryptionFailureReason: "UNKNOWN_ERROR",
                    });
                live.set(e.id, ev);
            }
            return ev;
        };
        fake.getRoom = () => ({
            roomId: ROOM,
            getLiveTimeline: () => ({
                getEvents: () =>
                    Array.from({ length: loaded }, (_, i) =>
                        liveEvent(history.length - loaded + i),
                    ),
                // A token names the position below which the page starts.
                getPaginationToken: () => String(history.length - loaded),
            }),
        });
        fake.getUserId = () => "@me:example.org";
        fake.isRoomEncrypted = () => true;
        fake.getEventMapper = () => (r: object) => new MatrixEvent(r as never);
        // Plain functions: a mock would keep every event of every call.
        fake.decryptEventIfNeeded = async (ev: MatrixEvent) => {
            if (!ev.shouldAttemptDecryption()) return;
            const id = ev.getId()!;
            if (!byId.has(id)) for (const e of history) byId.set(e.id, e);
            const e = byId.get(id)!;
            if (e.lost) undecryptable.add(ev);
            Object.assign(
                ev,
                e.lost
                    ? {
                          clearEvent: {
                              type: "m.room.message",
                              content: { msgtype: "m.bad.encrypted" },
                          },
                          _decryptionFailureReason: "UNKNOWN_ERROR",
                      }
                    : {
                          clearEvent: { type: e.type, content: e.content },
                          _decryptionFailureReason: null,
                      },
            );
        };
        fake.createMessagesRequest = async (
            _roomId: string,
            from: string,
            limit: number,
            _dir: unknown,
            filter: {
                getRoomTimelineFilterComponent(): { toJSON(): object };
            },
        ) => {
            const f = filter.getRoomTimelineFilterComponent().toJSON() as {
                types?: string[];
                not_types?: string[];
            };
            requests.push({ from, limit, filter: f });
            await onRequest();
            const chunk: object[] = [];
            let i = Number(from) - 1;
            for (; i >= 0 && chunk.length < Math.min(limit, pageCap); i--) {
                const r = raw(i);
                if (f.types && !f.types.includes(r.type)) continue;
                if (f.not_types?.includes(r.type)) continue;
                chunk.push(r);
            }
            return { chunk, ...(i >= 0 && { end: String(i + 1) }) };
        };
    });

    afterEach(() => {
        for (const k of [
            "getRoom",
            "getUserId",
            "isRoomEncrypted",
            "getEventMapper",
            "decryptEventIfNeeded",
            "createMessagesRequest",
        ])
            delete fake[k];
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    /** Freezes the clock, so that a slow machine cannot spend the 6 s budget. */
    function freezeClock() {
        vi.useFakeTimers({ toFake: ["Date"] });
    }

    it.each([1000, 100])(
        "finds all 5,000 events in 50,000 after at most five reads when a page holds %i",
        async (cap) => {
            freezeClock();
            pageCap = cap;
            history = chatWithGames(50_000);
            const all = matches(GAME);
            let found = 0;
            for (let i = 0; i < 5; i++) {
                requests = [];
                const got = await read(GAME);
                expectNewest(got, all);
                expect(got.length).toBeGreaterThanOrEqual(found);
                expect(requests.length).toBeLessThanOrEqual(
                    cap === 1000 ? 14 : 125,
                );
                found = got.length;
            }
            expect(found).toBe(5000);

            // A read of finished history sends one request.
            requests = [];
            expect(await read(GAME)).toEqual(all);
            expect(requests.map((r) => r.limit)).toEqual([100]);
        },
        60_000,
    );

    it("two event types share one download", async () => {
        freezeClock();
        history = chatWithGames(8000);
        for (let i = 0; i < 200; i++)
            history.splice(i * 30, 0, text(`$i${i}`, "m.image"));
        expect(await read(GAME)).toEqual(matches(GAME));
        requests = [];
        const images = { msgtype: "m.image" };
        expect(await read("m.room.message", images)).toEqual(
            matches("m.room.message", images),
        );
        expect(requests).toHaveLength(1);
    });

    it("a room encrypted late skips its plain messages", async () => {
        freezeClock();
        history = chatWithGames(50_000);
        for (const e of history.slice(0, 48_000)) e.encrypted = false;
        history.splice(48_000, 0, {
            id: "$encryption",
            type: "m.room.encryption",
            content: {},
            encrypted: false,
        });
        expect(await read(GAME)).toEqual(matches(GAME));
        expect(requests.length).toBeLessThan(15);
        // Once for each of the two histories.
        requests = [];
        expect(await read(GAME)).toEqual(matches(GAME));
        expect(requests).toHaveLength(2);
    });

    it("two reads at once do not fetch a page twice", async () => {
        freezeClock();
        history = chatWithGames(5000);
        const [a, b, c] = await Promise.all([
            read(GAME),
            read(GAME),
            read("m.room.message", { limit: 3000 }),
        ]);
        expect(a).toEqual(matches(GAME));
        expect(b).toEqual(matches(GAME));
        expect(c).toEqual(matches("m.room.message", { limit: 3000 }));
        const from = requests.map((r) => r.from);
        expect(new Set(from).size).toBe(from.length);
    });

    it("9,000 text messages are complete although only part is held", async () => {
        freezeClock();
        history = Array.from({ length: 12_000 }, (_, i) =>
            i % 4 === 0 ? game(`$g${i}`) : text(`$t${i}`),
        );
        expect(await read(GAME)).toEqual(matches(GAME));
        const texts = { msgtype: "m.text" };
        for (let i = 0; i < 2; i++) {
            requests = [];
            expect(await read("m.room.message", texts)).toEqual(
                matches("m.room.message", texts),
            );
            // The newest 7,000 came from the cache.
            expect(requests.length).toBeLessThanOrEqual(5);
        }
        // The games are still held.
        requests = [];
        expect(await read(GAME)).toEqual(matches(GAME));
        expect(requests).toHaveLength(1);
    });

    it("returns nothing older than since when the cache has dropped that event", async () => {
        freezeClock();
        history = Array.from({ length: 12_000 }, (_, i) =>
            i % 4 === 0 ? game(`$g${i}`) : text(`$t${i}`),
        );
        await read(GAME);
        for (const since of ["$t1001", "$t9001", "$g1000", "$g9000"])
            expect(await read(GAME, { since })).toEqual(
                matches(GAME, { since }),
            );
    });

    it("finds games in a room with many undecryptable messages in one request", async () => {
        freezeClock();
        history = chatWithGames(12_000);
        for (const e of history) if (e.type !== GAME) e.lost = true;
        expect(await read(GAME)).toEqual(matches(GAME));
        requests = [];
        expect(await read(GAME)).toEqual(matches(GAME));
        expect(requests).toHaveLength(1);
        expect(await read("m.room.message")).toEqual([]);
    });

    it("finds events whose keys arrive late, held or dropped", async () => {
        freezeClock();
        history = chatWithGames(12_000);
        const keysFor = (part: ModelEvent[]) => {
            for (const e of part) e.lost = false;
            // As the SDK does it: it decrypts the events it could not before.
            for (const ev of undecryptable) {
                const e = history.find((h) => h.id === ev.getId())!;
                if (!e.lost)
                    Object.assign(ev, {
                        clearEvent: { type: e.type, content: e.content },
                        _decryptionFailureReason: null,
                    });
            }
        };
        for (const e of history.slice(0, 11_900)) e.lost = true;
        await read(GAME);
        expect(await read(GAME)).toEqual(matches(GAME));
        // Only for events the cache has dropped.
        keysFor(history.slice(0, 1000));
        expect(await read(GAME)).toEqual(matches(GAME));
        // For all, while a read waits for the server.
        onRequest = () => keysFor(history);
        await read(GAME);
        onRequest = () => {};
        expect(await read(GAME)).toEqual(matches(GAME));
    }, 60_000);

    it("starts over when more new events came than one read can get", async () => {
        freezeClock();
        history = chatWithGames(20_000);
        await read(GAME);
        expect(await read(GAME)).toEqual(matches(GAME));
        for (const e of chatWithGames(14_000))
            history.push({ ...e, id: `${e.id}-new` });
        for (let i = 0; i < 3; i++)
            expectNewest(await read(GAME), matches(GAME));
        expect(await read(GAME)).toEqual(matches(GAME));
    });

    it("keeps the cache when one slow read does not reach it", async () => {
        freezeClock();
        vi.setSystemTime(1_000_000);
        history = chatWithGames(5000);
        expect(await read(GAME)).toEqual(matches(GAME));
        for (const e of chatWithGames(150))
            history.push({ ...e, id: `${e.id}-new` });
        // One answer takes nearly the whole budget, and decryption the rest.
        const decrypt = fake.decryptEventIfNeeded as (
            ev: MatrixEvent,
        ) => Promise<void>;
        onRequest = () => void vi.setSystemTime(Date.now() + 5900);
        fake.decryptEventIfNeeded = async (ev: MatrixEvent) => {
            await decrypt(ev);
            vi.setSystemTime(Date.now() + 10);
        };
        expectNewest(await read(GAME), matches(GAME));
        onRequest = () => {};
        fake.decryptEventIfNeeded = decrypt;
        requests = [];
        expect(await read(GAME)).toEqual(matches(GAME));
        expect(requests).toHaveLength(2);
    });

    it("a message redacted during the read stays redacted", async () => {
        freezeClock();
        history = chatWithGames(5000);
        const target = history[4900].id;
        onRequest = () => {
            if (requests.length !== 3) return;
            fakeClient.emit(
                ClientEvent.Event,
                new MatrixEvent({
                    type: "m.room.redaction",
                    event_id: "$redaction",
                    room_id: ROOM,
                    sender: "@me:example.org",
                    origin_server_ts: 9000,
                    redacts: target,
                    content: {},
                }),
            );
        };
        const rest = matches(GAME).filter((id) => id !== target);
        expect(await read(GAME)).toEqual(rest);
        expect(await read(GAME)).toEqual(rest);
    });

    it("a request that hangs does not block the next read for more than 10 s", async () => {
        vi.useFakeTimers();
        history = chatWithGames(3000);
        onRequest = () => new Promise(() => {});
        void read(GAME);
        await vi.advanceTimersByTimeAsync(5000);
        onRequest = () => {};
        const next = read(GAME);
        let done = false;
        void next.then(() => (done = true));
        await vi.advanceTimersByTimeAsync(4900);
        expect(done).toBe(false);
        await vi.advanceTimersByTimeAsync(200);
        expect(await next).toEqual(matches(GAME));
    });

    it("keeps what it read before a request failed", async () => {
        freezeClock();
        vi.spyOn(console, "warn").mockImplementation(() => {});
        history = chatWithGames(5000);
        onRequest = () => {
            if (requests.length === 3) throw new Error("boom");
        };
        const got = await read(GAME);
        expect(got.length).toBe(152);
        expectNewest(got, matches(GAME));
        requests = [];
        onRequest = () => {};
        expect(await read(GAME)).toEqual(matches(GAME));
        // The rest only: the check of the top, and the pages below.
        expect(requests).toHaveLength(5);
    });

    it("does not show events below one it had no time to decrypt", async () => {
        freezeClock();
        vi.setSystemTime(1_000_000);
        history = chatWithGames(2000);
        expect(await read(GAME)).toEqual(matches(GAME));
        for (let i = 2000; i < 2060; i++) history.push(game(`$g${i}`));
        // The answer comes when the budget is spent.
        onRequest = () => void vi.setSystemTime(Date.now() + 7000);
        expectNewest(await read(GAME), matches(GAME));
        onRequest = () => {};
        expect(await read(GAME)).toEqual(matches(GAME));
    });

    it("stays complete while the room grows and reads of all kinds mix", async () => {
        freezeClock();
        // A fixed sequence of pseudo-random numbers.
        let seed = 7;
        const rnd = (n: number) => {
            seed = (seed * 48271) % 2147483647;
            return seed % n;
        };
        let n = 0;
        const next = (): ModelEvent => {
            const id = `$${n++}`;
            const r = rnd(20);
            if (r < 3) return game(id);
            if (r === 3) return text(id, "m.image");
            if (r === 4) return { ...game(id), type: "other.type" };
            if (r === 5) return { ...game(id), lost: true };
            return text(id);
        };
        history = Array.from({ length: 24_000 }, next);
        const kinds = [
            [GAME, undefined],
            ["other.type", undefined],
            ["m.room.message", "m.text"],
            ["m.room.message", "m.image"],
            ["m.room.message", undefined],
        ] as const;
        for (let i = 0; i < 60; i++) {
            for (let k = rnd(3) * 400; k > 0; k--) history.push(next());
            // The user scrolls up, or the timeline is trimmed.
            loaded = [20, 20, 300, 11_000][rnd(4)];
            const [type, msgtype] = kinds[rnd(kinds.length)];
            const since = rnd(4) === 0 ? history[rnd(n)].id : undefined;
            const limit = since ? undefined : [undefined, 50, 2000][rnd(3)];
            const got = await read(type, { msgtype, since, limit });
            const all = matches(type, { msgtype, since });
            expectNewest(got, limit ? all.slice(-limit) : all);
        }
        // Finished history: every match, even those the cache dropped.
        loaded = 20;
        for (let i = 0; i < 3; i++) await read(GAME);
        expect(await read(GAME)).toEqual(matches(GAME));
    }, 60_000);
});

describe("moe.crafty.read_event through mountWidget", () => {
    const fake = fakeClient as unknown as Record<string, unknown>;
    const rawEvent = {
        type: "moe.crafty.fourinarow",
        event_id: "$game",
        room_id: ROOM,
        sender: "@me:example.org",
        origin_server_ts: 1000,
        content: { move: 3 },
    };

    beforeEach(() => {
        fakeClient.removeAllListeners();
        clearWidgetHistoryCache();
        fake.fetchRoomEvent = vi.fn(async () => rawEvent);
        fake.getEventMapper = () => (raw: object) =>
            new MatrixEvent(raw as never);
        fake.decryptEventIfNeeded = vi.fn(async () => undefined);
        fake.getUserId = () => "@me:example.org";
    });

    afterEach(() => {
        for (const k of [
            "fetchRoomEvent",
            "getEventMapper",
            "decryptEventIfNeeded",
            "getUserId",
        ])
            delete fake[k];
        vi.restoreAllMocks();
    });

    /** Mounts a widget and sends it one read_event request; resolves with the reply. */
    async function readEvent(data: Record<string, unknown>) {
        let api: ClientWidgetApi | null = null;
        const orig = ClientWidgetApi.prototype.setViewedRoomId;
        vi.spyOn(
            ClientWidgetApi.prototype,
            "setViewedRoomId",
        ).mockImplementation(function (this: ClientWidgetApi, id) {
            api = this;
            return orig.call(this, id);
        });
        const m = mount();
        const reply = vi
            .spyOn(api!.transport, "reply")
            .mockResolvedValue(undefined);
        api!.transport.emit(
            "message",
            new CustomEvent("message", {
                detail: {
                    api: "fromWidget",
                    widgetId: "w1",
                    requestId: "req-read",
                    action: "moe.crafty.read_event",
                    data,
                },
            }),
        );
        await vi.waitFor(() => expect(reply).toHaveBeenCalled());
        m.dispose();
        return reply.mock.calls[0][1] as Record<string, unknown>;
    }

    it("returns an event the widget may receive", async () => {
        vi.spyOn(
            ClientWidgetApi.prototype,
            "canReceiveRoomEvent",
        ).mockImplementation((type) => type === "moe.crafty.fourinarow");
        const reply = await readEvent({ event_id: "$game" });
        expect(fake.fetchRoomEvent).toHaveBeenCalledWith(ROOM, "$game");
        expect(reply).toMatchObject({
            event: {
                event_id: "$game",
                room_id: ROOM,
                type: "moe.crafty.fourinarow",
            },
        });
        expect(reply).not.toHaveProperty("error");
    });

    it("refuses an event that cannot be decrypted", async () => {
        fake.fetchRoomEvent = vi.fn(async () => ({
            ...rawEvent,
            type: "m.room.encrypted",
        }));
        // As the SDK does it: a message with an error text.
        fake.decryptEventIfNeeded = vi.fn(async (ev: MatrixEvent) => {
            Object.assign(ev, {
                clearEvent: {
                    type: "m.room.message",
                    content: { msgtype: "m.bad.encrypted", body: "error" },
                },
                _decryptionFailureReason: "UNKNOWN_ERROR",
            });
        });
        vi.spyOn(
            ClientWidgetApi.prototype,
            "canReceiveRoomEvent",
        ).mockImplementation(() => true);
        const reply = await readEvent({ event_id: "$game" });
        expect(reply).toEqual({
            error: { message: "Cannot read this event" },
        });
    });

    it("refuses an event type the widget may not receive", async () => {
        vi.spyOn(
            ClientWidgetApi.prototype,
            "canReceiveRoomEvent",
        ).mockImplementation(() => false);
        const reply = await readEvent({ event_id: "$game" });
        expect(reply).toEqual({
            error: { message: "Cannot read this event" },
        });
    });

    it("refuses a room the widget has no timeline capability for", async () => {
        vi.spyOn(
            ClientWidgetApi.prototype,
            "canUseRoomTimeline",
        ).mockImplementation(() => false);
        const reply = await readEvent({ event_id: "$game", room_id: OTHER });
        expect(reply).toEqual({
            error: { message: "Cannot read this event" },
        });
        expect(fake.fetchRoomEvent).not.toHaveBeenCalled();
    });
});

describe("ZamWidgetDriver readEventRelations", () => {
    const fake = fakeClient as unknown as Record<string, unknown>;
    const GAME = "moe.crafty.fourinarow";
    const ME = "@me:example.org";
    const THEM = "@them:example.org";
    /** What each encrypted event decrypts to; an id that is missing fails to decrypt. */
    let clear: Map<string, { type: string; content: object }>;
    let encrypted: boolean;
    let response: { chunk: object[]; next_batch?: string; prev_batch?: string };
    let loaded: MatrixEvent[];
    let fetchRelations: ReturnType<typeof vi.fn>;
    let fetchRoomEvent: ReturnType<typeof vi.fn>;
    let mapperOptions: unknown[];

    function plain(eventId: string, type: string, sender = ME) {
        return {
            type,
            event_id: eventId,
            sender,
            origin_server_ts: 1000,
            content: {
                "m.relates_to": { rel_type: "m.reference", event_id: "$root" },
            } as object,
        };
    }

    /** As the server sends it: the relation is readable, the type is not. */
    function cipher(eventId: string, type: string, sender = ME) {
        clear.set(eventId, { type, content: { id: eventId } });
        const raw = plain(eventId, "m.room.encrypted", sender);
        raw.content = { ...raw.content, ciphertext: "x" };
        return raw;
    }

    function driver(owner?: unknown) {
        return new ZamWidgetDriver({
            roomId: ROOM,
            owner: owner as never,
            canUseRoom: () => false,
            hasExplicitTimeline: () => false,
            requestCapabilities: async (r) => r,
            requestOpenId: async () => false,
        });
    }

    beforeEach(() => {
        clearWidgetHistoryCache();
        clear = new Map();
        encrypted = true;
        response = { chunk: [] };
        loaded = [];
        mapperOptions = [];
        fetchRelations = vi.fn(async () => response);
        fetchRoomEvent = vi.fn(async () => plain("$root", "m.room.message"));
        fake.fetchRelations = fetchRelations;
        fake.fetchRoomEvent = fetchRoomEvent;
        fake.getRoom = () => ({
            findEventById: (id: string) => loaded.find((e) => e.getId() === id),
        });
        fake.getUserId = () => ME;
        fake.isRoomEncrypted = () => encrypted;
        fake.getEventMapper = (options: unknown) => {
            mapperOptions.push(options);
            return (raw: object) => new MatrixEvent(raw as never);
        };
        // As in the SDK, an event gets its real type some time after the call.
        fake.decryptEventIfNeeded = vi.fn(async (ev: MatrixEvent) => {
            await new Promise((resolve) => setTimeout(resolve, 0));
            const to = clear.get(ev.getId() ?? "");
            Object.assign(
                ev,
                to
                    ? { clearEvent: to }
                    : {
                          clearEvent: {
                              type: "m.room.message",
                              content: { msgtype: "m.bad.encrypted" },
                          },
                          _decryptionFailureReason: "UNKNOWN_ERROR",
                      },
            );
        });
    });

    afterEach(() => {
        for (const k of [
            "fetchRelations",
            "fetchRoomEvent",
            "getRoom",
            "getUserId",
            "isRoomEncrypted",
            "getEventMapper",
            "decryptEventIfNeeded",
        ])
            delete fake[k];
        vi.restoreAllMocks();
    });

    it("waits for decryption before answering", async () => {
        response.chunk = ["$3", "$2", "$1"].map((id) => cipher(id, GAME));
        const res = await driver().readEventRelations(
            "$root",
            undefined,
            "m.reference",
        );
        expect(res.chunk.map((e) => [e.event_id, e.type])).toEqual([
            ["$3", GAME],
            ["$2", GAME],
            ["$1", GAME],
        ]);
        for (const e of res.chunk)
            expect(e).toMatchObject({
                room_id: ROOM,
                content: {
                    "m.relates_to": {
                        rel_type: "m.reference",
                        event_id: "$root",
                    },
                },
            });
        // Re-emitted, these old events would reach the unread counting.
        expect(mapperOptions).toEqual([{ preventReEmit: true }]);
    });

    it("answers with the rest when one event cannot be decrypted", async () => {
        response.chunk = [cipher("$2", GAME), cipher("$1", GAME)];
        clear.delete("$2");
        const res = await driver().readEventRelations(
            "$root",
            undefined,
            "m.reference",
        );
        expect(res.chunk.map((e) => e.event_id)).toEqual(["$1"]);
    });

    it("does not fetch the parent event", async () => {
        response.chunk = [cipher("$1", GAME)];
        await driver().readEventRelations("$root", undefined, "m.reference");
        expect(fetchRelations).toHaveBeenCalledTimes(1);
        expect(fetchRoomEvent).not.toHaveBeenCalled();
    });

    it("keeps only the asked type in an encrypted room", async () => {
        response.chunk = [
            cipher("$4", GAME),
            cipher("$3", "m.reaction"),
            // Sent before the room was encrypted.
            plain("$2", GAME),
            plain("$1", "m.room.message"),
        ];
        const res = await driver().readEventRelations(
            "$root",
            undefined,
            "m.reference",
            GAME,
        );
        expect(fetchRelations.mock.calls[0].slice(0, 4)).toEqual([
            ROOM,
            "$root",
            "m.reference",
            null,
        ]);
        expect(res.chunk.map((e) => e.event_id)).toEqual(["$4", "$2"]);
    });

    it("lets the server filter by type in a plain room", async () => {
        encrypted = false;
        response.chunk = [plain("$2", GAME), plain("$1", GAME)];
        const res = await driver().readEventRelations(
            "$root",
            undefined,
            "m.reference",
            GAME,
        );
        expect(fetchRelations).toHaveBeenCalledWith(
            ROOM,
            "$root",
            "m.reference",
            GAME,
            { limit: 100 },
        );
        expect(res.chunk.map((e) => e.event_id)).toEqual(["$2", "$1"]);
    });

    it("passes paging through", async () => {
        response = { chunk: [], next_batch: "next", prev_batch: "prev" };
        const res = await driver().readEventRelations(
            "$root",
            undefined,
            undefined,
            undefined,
            "start",
            "end",
            30,
            "f",
        );
        expect(fetchRelations).toHaveBeenCalledWith(ROOM, "$root", null, null, {
            from: "start",
            to: "end",
            limit: 30,
            dir: Direction.Forward,
        });
        expect(res).toEqual({
            chunk: [],
            nextBatch: "next",
            prevBatch: "prev",
        });
    });

    it("drops edits by someone other than the author", async () => {
        response.chunk = [
            cipher("$forged", "m.room.message", THEM),
            cipher("$edit", "m.room.message", ME),
        ];
        const read = () =>
            driver().readEventRelations("$root", undefined, "m.replace");
        expect((await read()).chunk.map((e) => e.event_id)).toEqual(["$edit"]);
        expect(fetchRoomEvent).toHaveBeenCalledTimes(1);

        // A loaded original needs no request.
        loaded = [msg(ROOM, "$root")];
        expect((await read()).chunk.map((e) => e.event_id)).toEqual(["$edit"]);
        expect(fetchRoomEvent).toHaveBeenCalledTimes(1);
    });

    it("returns no edits when the author is unknown", async () => {
        response.chunk = [cipher("$edit", "m.room.message")];
        fetchRoomEvent.mockResolvedValue({});
        const res = await driver().readEventRelations(
            "$root",
            undefined,
            "m.replace",
        );
        expect(res.chunk).toEqual([]);
    });

    it("rejects when the account changed during the request", async () => {
        let current = true;
        const owner = {
            get client() {
                if (!current) throw new Error("client changed");
                return fakeClient;
            },
        };
        fetchRelations.mockImplementation(async () => {
            current = false;
            return response;
        });
        await expect(
            driver(owner).readEventRelations("$root", undefined, "m.reference"),
        ).rejects.toThrow("client changed");
    });

    it("rejects when the account changed during decryption", async () => {
        let current = true;
        const owner = {
            get client() {
                if (!current) throw new Error("client changed");
                return fakeClient;
            },
        };
        response.chunk = [cipher("$1", GAME)];
        fake.decryptEventIfNeeded = async () => {
            current = false;
        };
        await expect(
            driver(owner).readEventRelations("$root", undefined, "m.reference"),
        ).rejects.toThrow("client changed");
    });

    it("reaches the widget through ClientWidgetApi", async () => {
        response.chunk = ["$3", "$2", "$1"].map((id) => cipher(id, GAME));
        const cap = `org.matrix.msc2762.receive.event:${GAME}`;
        const iframe = document.createElement("iframe");
        document.body.appendChild(iframe);
        const api = new ClientWidgetApi(
            new Widget({
                id: "w1",
                creatorUserId: ME,
                type: "m.custom",
                url: "https://widget.example.org/",
                name: "Test",
                data: {},
                waitForIframeLoad: true,
            }),
            iframe,
            driver(),
        );
        vi.spyOn(api.transport, "send").mockResolvedValue({});
        const reply = vi
            .spyOn(api.transport, "reply")
            .mockResolvedValue(undefined);
        const sendFromWidget = (action: string, data: object) =>
            api.transport.emit(
                "message",
                new CustomEvent("message", {
                    detail: {
                        api: "fromWidget",
                        widgetId: "w1",
                        requestId: `req-${action}`,
                        action,
                        data,
                    },
                }),
            );
        try {
            const notified = new Promise<void>((resolve) =>
                api.once("capabilitiesNotified", () => resolve()),
            );
            sendFromWidget(
                WidgetApiFromWidgetAction.MSC2974RenegotiateCapabilities,
                { capabilities: [cap] },
            );
            await notified;
            reply.mockClear();

            sendFromWidget(WidgetApiFromWidgetAction.MSC3869ReadRelations, {
                event_id: "$root",
                rel_type: "m.reference",
            });
            await vi.waitFor(() => expect(reply).toHaveBeenCalledTimes(1));
            const body = reply.mock.calls[0][1] as unknown as {
                chunk: unknown[];
            };
            expect(body.chunk).toHaveLength(3);
        } finally {
            api.stop();
            iframe.remove();
        }
    });
});
