import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    LATTICE_ABSENT_MS,
    LatticeAnnouncer,
    LatticeWatchers,
    decodeLatticeWatching,
    encodeLatticeWatching,
    shareNumberOfTrack,
    type CallDevice,
    type WatchedDevice,
} from "./latticeWatching";

const ROOM = "!call:example.org";
const bob = { userId: "@bob:example.org", deviceId: "BOB" };
const carol = { userId: "@carol:example.org", deviceId: "CAROL" };
const BOB = "@bob:example.org:BOB";
const CAROL = "@carol:example.org:CAROL";

describe("encodeLatticeWatching", () => {
    it("names devices and numbered shares", () => {
        expect(
            encodeLatticeWatching(ROOM, "ME", [
                { ...carol, shares: [2, 1] },
                { ...bob, shares: [1] },
            ]),
        ).toEqual({
            v: 1,
            room_id: ROOM,
            device_id: "ME",
            watching: [
                { user_id: bob.userId, device_id: "BOB" },
                { user_id: carol.userId, device_id: "CAROL" },
            ],
            shares: [
                { user_id: bob.userId, device_id: "BOB", share: 1 },
                { user_id: carol.userId, device_id: "CAROL", share: 1 },
                { user_id: carol.userId, device_id: "CAROL", share: 2 },
            ],
        });
    });
});

describe("decodeLatticeWatching", () => {
    const base = { v: 1, room_id: ROOM, device_id: "D", watching: [] };

    it("reads back what we write", () => {
        const content = encodeLatticeWatching(ROOM, "ME", [
            { ...bob, shares: [1, 2] },
        ]);
        expect(decodeLatticeWatching(content, ROOM)).toEqual({
            deviceId: "ME",
            watching: [BOB],
        });
    });

    it("falls back to the devices when shares are not listed", () => {
        const watching = [{ user_id: bob.userId, device_id: "BOB" }];
        expect(decodeLatticeWatching({ ...base, watching }, ROOM)).toEqual({
            deviceId: "D",
            watching: [BOB],
        });
    });

    it("rejects other versions, other rooms and malformed messages", () => {
        for (const bad of [
            null,
            "x",
            { ...base, v: 2 },
            { ...base, room_id: "!other:x" },
            { ...base, device_id: "" },
            { ...base, watching: {} },
        ])
            expect(decodeLatticeWatching(bad, ROOM)).toBeNull();
    });

    it("skips bad entries", () => {
        const shares = [
            null,
            { user_id: "bob", device_id: "BOB", share: 1 },
            { user_id: bob.userId, device_id: "BOB", share: 0 },
            { user_id: bob.userId, device_id: "BOB", share: 1.5 },
            { user_id: carol.userId, device_id: "CAROL", share: 1 },
        ];
        expect(
            decodeLatticeWatching({ ...base, shares }, ROOM)?.watching,
        ).toEqual([CAROL]);
    });
});

it("reads share numbers from track names", () => {
    expect(shareNumberOfTrack(undefined)).toBe(1);
    expect(shareNumberOfTrack("")).toBe(1);
    expect(shareNumberOfTrack("screen_share")).toBe(1);
    expect(shareNumberOfTrack("screen:3")).toBe(3);
});

describe("LatticeWatchers", () => {
    it("uses a message that arrived before the membership", () => {
        const w = new LatticeWatchers(() => 0);
        w.receive(BOB, [CAROL]);
        expect(w.watchedBy(BOB)).toBeUndefined();
        w.setPresent([BOB]);
        expect(w.watchedBy(BOB)).toEqual([CAROL]);
    });

    it("keeps a state over a blip but not over a real absence", () => {
        let now = 0;
        const w = new LatticeWatchers(() => now);
        w.setPresent([BOB]);
        w.receive(BOB, [CAROL]);
        w.setPresent([]);
        expect(w.watchedBy(BOB)).toBeUndefined();
        now = LATTICE_ABSENT_MS - 1;
        w.setPresent([BOB]);
        expect(w.watchedBy(BOB)).toEqual([CAROL]);
        w.setPresent([]);
        now += LATTICE_ABSENT_MS;
        w.setPresent([BOB]);
        expect(w.watchedBy(BOB)).toBeUndefined();
    });
});

describe("LatticeAnnouncer", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    function setup() {
        const state = {
            joined: true,
            members: [] as CallDevice[],
            zam: new Set<string>(),
            watched: [] as WatchedDevice[],
        };
        const sent: [string[], number][] = [];
        const announcer = new LatticeAnnouncer({
            joined: () => state.joined,
            members: () => state.members,
            knowsZam: (d) => state.zam.has(d.deviceId),
            content: () => encodeLatticeWatching(ROOM, "ME", state.watched),
            send: (to, content) =>
                sent.push([to.map((d) => d.deviceId), content.shares.length]),
        });
        return { state, sent, announcer };
    }

    it("tells each newcomer once, even that nothing is watched", () => {
        const { state, sent, announcer } = setup();
        state.members = [bob];
        announcer.update();
        vi.advanceTimersByTime(1000);
        announcer.update();
        vi.advanceTimersByTime(5000);
        expect(sent).toEqual([[["BOB"], 0]]);
        state.members = [bob, carol];
        announcer.update();
        vi.advanceTimersByTime(1000);
        expect(sent[1]).toEqual([["CAROL"], 0]);
    });

    it("tells everyone when what we watch changes", () => {
        const { state, sent, announcer } = setup();
        state.members = [bob, carol];
        announcer.update();
        vi.advanceTimersByTime(1000);
        state.watched = [{ ...bob, shares: [1] }];
        announcer.update();
        vi.advanceTimersByTime(250);
        expect(sent[1]).toEqual([["BOB", "CAROL"], 1]);
    });

    it("leaves out devices that hear it over the call", () => {
        const { state, sent, announcer } = setup();
        state.members = [bob, carol];
        state.zam.add("BOB");
        announcer.update();
        vi.advanceTimersByTime(1000);
        expect(sent).toEqual([[["CAROL"], 0]]);
    });

    it("sends nothing before we are in the call or after stop", () => {
        const { state, sent, announcer } = setup();
        state.members = [bob];
        state.joined = false;
        announcer.update();
        vi.advanceTimersByTime(2000);
        state.joined = true;
        announcer.update();
        announcer.stop();
        vi.advanceTimersByTime(2000);
        expect(sent).toEqual([]);
    });

    it("tells someone who left and came back again", () => {
        const { state, sent, announcer } = setup();
        for (const members of [[bob], [], [bob]]) {
            state.members = members;
            announcer.update();
            vi.advanceTimersByTime(1000);
        }
        expect(sent).toHaveLength(2);
    });
});
