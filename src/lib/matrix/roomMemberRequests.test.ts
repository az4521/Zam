import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Room, type MatrixClient } from "matrix-js-sdk";
import { getMemberAvatar, getMemberName, onRoomMembersFetched } from "./client";
import { installClient, releaseClient } from "./runtime";

// A jump view, search hit or pin can show someone who is not among the live
// timeline's senders. In a large room nothing else loads that member.

const getStateEvent = vi.fn();
let client: MatrixClient;

function makeRoom(joined: number): Room {
    const room = new Room("!big:x", client, "@me:x");
    vi.spyOn(room, "getJoinedMemberCount").mockReturnValue(joined);
    vi.spyOn(room, "getMyMembership").mockReturnValue("join");
    return room;
}

beforeEach(() => {
    vi.useFakeTimers();
    getStateEvent.mockReset();
    client = {
        getStateEvent,
        getUserId: () => "@me:x",
        getSafeUserId: () => "@me:x",
        supportsThreads: () => false,
        decryptEventIfNeeded: async () => {},
        mxcUrlToHttp: (url: string) => url,
        on: () => {},
        off: () => {},
    } as unknown as MatrixClient;
    installClient(client);
});

afterEach(() => {
    releaseClient();
    vi.useRealTimers();
});

it("fetches a shown member a large room has not loaded, once", async () => {
    getStateEvent.mockResolvedValue({
        membership: "join",
        displayname: "Emma",
        avatar_url: "mxc://x/emma",
    });
    const room = makeRoom(5000);
    const fetched = vi.fn();
    const off = onRoomMembersFetched(fetched);

    expect(getMemberName(room, "@emma:x")).toBe("@emma:x");
    expect(getMemberAvatar(room, "@emma:x")).toBeNull();
    await vi.advanceTimersByTimeAsync(1000);

    expect(getStateEvent).toHaveBeenCalledExactlyOnceWith(
        "!big:x",
        "m.room.member",
        "@emma:x",
    );
    expect(fetched).toHaveBeenCalledOnce();
    expect(getMemberName(room, "@emma:x")).toBe("Emma");
    expect(room.getMember("@emma:x")?.getMxcAvatarUrl()).toBe("mxc://x/emma");
    off();
});

it("does not ask again for someone who is not a member", async () => {
    getStateEvent.mockRejectedValue({ httpStatus: 404 });
    const room = makeRoom(5000);
    for (let i = 0; i < 3; i++) {
        getMemberName(room, "@gone:x");
        await vi.advanceTimersByTimeAsync(60_000);
    }
    expect(getStateEvent).toHaveBeenCalledOnce();
});

it("waits before retrying a failed fetch", async () => {
    getStateEvent.mockRejectedValue({ httpStatus: 500 });
    const room = makeRoom(5000);
    getMemberName(room, "@emma:x");
    await vi.advanceTimersByTimeAsync(1000);
    getMemberName(room, "@emma:x");
    await vi.advanceTimersByTimeAsync(1000);
    expect(getStateEvent).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(30_000);
    getMemberName(room, "@emma:x");
    await vi.advanceTimersByTimeAsync(1000);
    expect(getStateEvent).toHaveBeenCalledTimes(2);
});

it("leaves small rooms to their full member load", async () => {
    const room = makeRoom(20);
    getMemberName(room, "@emma:x");
    await vi.advanceTimersByTimeAsync(1000);
    expect(getStateEvent).not.toHaveBeenCalled();
});
