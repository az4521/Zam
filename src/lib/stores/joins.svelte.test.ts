import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { JoinPhase } from "$lib/utils/joinProgress";

// The SDK boundary, navigation and toasts are mocked; the store's decisions
// and the real session-teardown registry run.
const h = vi.hoisted(() => ({
    joinRoomByAlias: vi.fn<
        (
            address: string,
            opts?: {
                via?: string[];
                onPhase?: (phase: JoinPhase) => void;
            },
        ) => Promise<string>
    >(),
    joinRoom:
        vi.fn<
            (
                roomId: string,
                via?: string[],
                onPhase?: (phase: JoinPhase) => void,
            ) => Promise<void>
        >(),
    isJoinedOnServer: vi.fn<(roomId: string) => Promise<boolean>>(),
    getRoomPreview: vi.fn<
        (roomIdOrAlias: string) => Promise<{
            isSpace: boolean;
            name: string | null;
            roomId?: string;
            avatarMxc?: string | null;
            memberCount?: number | null;
        } | null>
    >(),
    getRoomIdForAlias:
        vi.fn<
            (alias: string) => Promise<{ roomId: string; servers: string[] }>
        >(),
    getOwnUserId: vi.fn<() => string | null>(),
    getRoom: vi.fn<(roomId: string) => { isSpaceRoom: () => boolean } | null>(),
    markRoomPendingArrival: vi.fn<(roomId: string) => void>(),
    navigateToRoom: vi.fn<(roomId: string) => void>(),
    setActiveSpace: vi.fn<(spaceId: string | null) => void>(),
    showToast: vi.fn<
        (
            message: string,
            opts?: {
                tone?: string;
                action?: { label: string; run: () => void };
            },
        ) => number
    >(),
    retireToast: vi.fn<(id: number) => void>(),
}));

vi.mock("$lib/matrix/client", () => ({
    joinRoomByAlias: h.joinRoomByAlias,
    joinRoom: h.joinRoom,
    isJoinedOnServer: h.isJoinedOnServer,
    getRoomPreview: h.getRoomPreview,
    getRoomIdForAlias: h.getRoomIdForAlias,
    getOwnUserId: h.getOwnUserId,
    getRoom: h.getRoom,
    markRoomPendingArrival: h.markRoomPendingArrival,
}));

vi.mock("$lib/stores/rooms.svelte", () => ({
    navigateToRoom: h.navigateToRoom,
    setActiveSpace: h.setActiveSpace,
}));

vi.mock("$lib/stores/toasts.svelte", () => ({
    showToast: h.showToast,
    retireToast: h.retireToast,
}));

import {
    detachJoin,
    dismissJoin,
    joinsState,
    landInJoinedRoom,
    retryJoin,
    startJoin,
} from "./joins.svelte";
import { runSessionTeardown } from "$lib/utils/sessionCleanup";

const HQ = "#matrix:matrix.org";
const HQ_ID = "!hq:matrix.org";

/** matrix-js-sdk's ConnectionError: what a dropped request turns into. */
class ConnectionError extends Error {
    get name(): string {
        return "ConnectionError";
    }
}

function forbidden(error: string) {
    return Object.assign(new Error(error), {
        httpStatus: 403,
        errcode: "M_FORBIDDEN",
        data: { errcode: "M_FORBIDDEN", error },
    });
}

const entry = (key = HQ) => joinsState.entries.find((e) => e.key === key);

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    // Empties the store, as an account change does.
    runSessionTeardown();
    vi.clearAllMocks();
    h.getOwnUserId.mockReturnValue("@me:server");
    h.getRoom.mockReturnValue(null);
    h.getRoomPreview.mockResolvedValue(null);
    h.showToast.mockReturnValue(7);
});

afterEach(() => {
    runSessionTeardown();
    vi.useRealTimers();
});

describe("joins store", () => {
    it("tracks an attached join through its phases and lands nothing itself", async () => {
        const join = Promise.withResolvers<string>();
        let onPhase: ((phase: JoinPhase) => void) | undefined;
        h.joinRoomByAlias.mockImplementation((_address, opts) => {
            onPhase = opts?.onPhase;
            return join.promise;
        });

        const outcome = startJoin({
            address: HQ,
            label: "Matrix HQ",
            memberCount: 8243,
            roomId: HQ_ID,
            isSpace: false,
            attached: true,
        });
        expect(entry()).toMatchObject({
            label: "Matrix HQ",
            phase: "joining",
            status: "running",
            attached: true,
            startedAt: 0,
            userId: "@me:server",
        });
        onPhase?.("loading");
        expect(entry()?.phase).toBe("loading");

        join.resolve(HQ_ID);
        await expect(outcome).resolves.toEqual({
            status: "joined",
            roomId: HQ_ID,
            isSpace: false,
            attached: true,
        });
        expect(joinsState.entries).toEqual([]);
        expect(h.showToast).not.toHaveBeenCalled();
        expect(h.navigateToRoom).not.toHaveBeenCalled();
    });

    it("toasts a detached success with Open, which lands in the room", async () => {
        const join = Promise.withResolvers<string>();
        h.joinRoomByAlias.mockReturnValue(join.promise);

        const outcome = startJoin({
            address: HQ,
            label: "Matrix HQ",
            attached: true,
        });
        detachJoin(HQ);
        join.resolve(HQ_ID);
        await expect(outcome).resolves.toMatchObject({
            status: "joined",
            attached: false,
        });

        expect(h.navigateToRoom).not.toHaveBeenCalled();
        expect(h.showToast).toHaveBeenCalledTimes(1);
        const [message, opts] = h.showToast.mock.calls[0];
        expect(message).toBe("Joined Matrix HQ");
        expect(opts?.tone).toBe("accent");
        expect(opts?.action?.label).toBe("Open");
        opts?.action?.run();
        expect(h.navigateToRoom).toHaveBeenCalledWith(HQ_ID);
    });

    it("names a /join row from the room summary while it joins", async () => {
        const join = Promise.withResolvers<string>();
        h.joinRoomByAlias.mockReturnValue(join.promise);
        h.getRoomPreview.mockResolvedValue({
            roomId: HQ_ID,
            name: "Matrix HQ",
            avatarMxc: "mxc://matrix.org/hq",
            memberCount: 8243,
            isSpace: false,
        });

        const outcome = startJoin({ address: HQ, attached: false });
        expect(entry()?.label).toBe(HQ);
        await vi.waitFor(() => expect(entry()?.label).toBe("Matrix HQ"));
        expect(entry()).toMatchObject({
            avatarMxc: "mxc://matrix.org/hq",
            memberCount: 8243,
            roomId: HQ_ID,
            isSpace: false,
        });
        join.resolve(HQ_ID);
        await outcome;
    });

    it("asks the summary after a join started without a preview", async () => {
        // /join (or a dialog submit before the preview loaded) knows neither
        // the type nor the name; right after /join the SDK Room may still
        // lack its create event and call a space a room.
        // The summary only answers once the account is in (a private space).
        h.joinRoomByAlias.mockResolvedValue("!space:matrix.org");
        h.getRoomPreview.mockImplementation(async (id) =>
            id === "!space:matrix.org"
                ? { isSpace: true, name: "Matrix Community" }
                : null,
        );
        h.getRoom.mockReturnValue({ isSpaceRoom: () => false });

        const outcome = startJoin({
            address: "#community:matrix.org",
            attached: false,
        });
        await expect(outcome).resolves.toMatchObject({
            status: "joined",
            isSpace: true,
        });
        expect(h.getRoomPreview).toHaveBeenCalledWith("!space:matrix.org");
        const [message, opts] = h.showToast.mock.calls[0];
        expect(message).toBe("Joined Matrix Community");
        opts?.action?.run();
        expect(h.setActiveSpace).toHaveBeenCalledWith("!space:matrix.org");
        expect(h.navigateToRoom).not.toHaveBeenCalled();
    });

    it("keeps a detached failure, and Retry runs it again from a fresh start", async () => {
        h.joinRoomByAlias.mockRejectedValueOnce(
            forbidden("You are banned from this room"),
        );

        const first = startJoin({
            address: HQ,
            via: ["matrix.org"],
            attached: false,
        });
        await expect(first).resolves.toMatchObject({
            status: "failed",
            message: "You are banned from this room",
            attached: false,
        });
        expect(entry()).toMatchObject({
            status: "failed",
            error: "You are banned from this room",
            label: HQ,
        });
        expect(vi.getTimerCount()).toBe(0);

        vi.setSystemTime(60_000);
        const join = Promise.withResolvers<string>();
        h.joinRoomByAlias.mockReturnValueOnce(join.promise);
        const again = retryJoin(HQ);
        expect(entry()).toMatchObject({
            status: "running",
            phase: "joining",
            error: null,
            startedAt: 60_000,
        });
        expect(h.joinRoomByAlias).toHaveBeenLastCalledWith(
            HQ,
            expect.objectContaining({ via: ["matrix.org"] }),
        );

        join.resolve(HQ_ID);
        await expect(again).resolves.toMatchObject({ status: "joined" });
        expect(joinsState.entries).toEqual([]);
        expect(h.showToast).toHaveBeenCalledWith(
            `Joined ${HQ}`,
            expect.objectContaining({ tone: "accent" }),
        );
    });

    it("dismisses a failed entry", async () => {
        h.joinRoomByAlias.mockRejectedValueOnce(forbidden("No"));
        await startJoin({ address: HQ, attached: false });
        dismissJoin(HQ);
        expect(joinsState.entries).toEqual([]);
    });

    it("hands an attached failure to the dialog and drops the entry", async () => {
        const err = forbidden("You are not invited");
        h.joinRoomByAlias.mockRejectedValueOnce(err);

        await expect(
            startJoin({ address: HQ, attached: true }),
        ).resolves.toEqual({
            status: "failed",
            error: err,
            message: "You are not invited",
            attached: true,
        });
        expect(joinsState.entries).toEqual([]);
        expect(h.isJoinedOnServer).not.toHaveBeenCalled();
    });

    it("treats a timed-out join the server finished as a success", async () => {
        h.joinRoomByAlias.mockRejectedValueOnce(
            new ConnectionError("fetch failed: Failed to fetch"),
        );
        h.isJoinedOnServer.mockResolvedValueOnce(true);
        h.joinRoom.mockResolvedValueOnce(undefined);

        await expect(
            startJoin({ address: HQ, roomId: HQ_ID, attached: true }),
        ).resolves.toMatchObject({ status: "joined", roomId: HQ_ID });
        expect(h.isJoinedOnServer).toHaveBeenCalledWith(HQ_ID);
        expect(h.joinRoom).toHaveBeenCalledWith(
            HQ_ID,
            undefined,
            expect.any(Function),
        );
        expect(h.getRoomIdForAlias).not.toHaveBeenCalled();
    });

    it("resolves the alias to check a timed-out join without a known room id", async () => {
        h.joinRoomByAlias.mockRejectedValueOnce(
            Object.assign(new Error("Gateway Timeout"), { httpStatus: 504 }),
        );
        h.getRoomIdForAlias.mockResolvedValueOnce({
            roomId: HQ_ID,
            servers: [],
        });
        h.isJoinedOnServer.mockResolvedValueOnce(true);
        h.joinRoom.mockResolvedValueOnce(undefined);

        await expect(
            startJoin({ address: HQ, attached: false }),
        ).resolves.toMatchObject({ status: "joined", roomId: HQ_ID });
        expect(h.getRoomIdForAlias).toHaveBeenCalledWith(HQ);
    });

    it("explains a timeout the server did not finish", async () => {
        const join = Promise.withResolvers<string>();
        h.joinRoomByAlias.mockReturnValueOnce(join.promise);
        h.isJoinedOnServer.mockResolvedValueOnce(false);

        const outcome = startJoin({ address: HQ_ID, attached: false });
        vi.setSystemTime(180_000);
        join.reject(new ConnectionError("fetch failed: Failed to fetch"));
        await expect(outcome).resolves.toMatchObject({
            status: "failed",
            message:
                "Your server stopped the join after 3:00. Large rooms can take longer than your server allows. Try again.",
        });
        expect(h.isJoinedOnServer).toHaveBeenCalledWith(HQ_ID);
        expect(h.joinRoom).not.toHaveBeenCalled();
        expect(entry(HQ_ID)?.status).toBe("failed");
    });

    it("runs one join per address and re-attaches a resubmitted one", async () => {
        const join = Promise.withResolvers<string>();
        h.joinRoomByAlias.mockReturnValue(join.promise);

        const first = startJoin({ address: HQ, attached: true });
        detachJoin(HQ);
        expect(entry()?.attached).toBe(false);
        const second = startJoin({ address: `  ${HQ} `, attached: true });

        expect(second).toBe(first);
        expect(h.joinRoomByAlias).toHaveBeenCalledTimes(1);
        expect(joinsState.entries).toHaveLength(1);
        expect(entry()?.attached).toBe(true);
        // A /join of the same address leaves the dialog's claim alone.
        expect(startJoin({ address: HQ, attached: false })).toBe(first);
        expect(entry()?.attached).toBe(true);

        join.resolve(HQ_ID);
        await first;
    });

    it("drops a completion that arrives after the account changed", async () => {
        const join = Promise.withResolvers<string>();
        h.joinRoomByAlias.mockReturnValue(join.promise);

        const outcome = startJoin({ address: HQ, attached: false });
        runSessionTeardown();
        expect(joinsState.entries).toEqual([]);

        join.resolve(HQ_ID);
        await expect(outcome).resolves.toEqual({ status: "abandoned" });
        expect(h.showToast).not.toHaveBeenCalled();
        expect(h.navigateToRoom).not.toHaveBeenCalled();
        expect(h.setActiveSpace).not.toHaveBeenCalled();
    });

    it("drops a completion once another account owns the client", async () => {
        const join = Promise.withResolvers<string>();
        h.joinRoomByAlias.mockReturnValue(join.promise);

        const outcome = startJoin({ address: HQ, attached: false });
        h.getOwnUserId.mockReturnValue("@other:server");
        join.resolve(HQ_ID);
        await expect(outcome).resolves.toEqual({ status: "abandoned" });
        expect(h.showToast).not.toHaveBeenCalled();
    });

    it("retires its toasts when the account changes", async () => {
        h.joinRoomByAlias.mockResolvedValueOnce(HQ_ID);
        await startJoin({ address: HQ, attached: false });
        expect(h.showToast).toHaveBeenCalledTimes(1);

        runSessionTeardown();
        expect(h.retireToast).toHaveBeenCalledWith(7);
    });

    it("ticks one shared clock only while a join runs", async () => {
        const a = Promise.withResolvers<string>();
        const b = Promise.withResolvers<string>();
        h.joinRoomByAlias
            .mockReturnValueOnce(a.promise)
            .mockReturnValueOnce(b.promise);
        expect(vi.getTimerCount()).toBe(0);

        const first = startJoin({ address: HQ, attached: false });
        const second = startJoin({ address: "#other:server", attached: false });
        expect(vi.getTimerCount()).toBe(1);
        vi.advanceTimersByTime(2_000);
        expect(joinsState.now).toBe(2_000);

        a.resolve(HQ_ID);
        await first;
        expect(vi.getTimerCount()).toBe(1);
        b.resolve("!other:server");
        await second;
        expect(vi.getTimerCount()).toBe(0);
        vi.advanceTimersByTime(5_000);
        expect(joinsState.now).toBe(2_000);
    });
});

describe("landInJoinedRoom", () => {
    beforeEach(() => vi.clearAllMocks());

    it("switches to a space the preview said is one", () => {
        landInJoinedRoom("!space:server", true);
        expect(h.markRoomPendingArrival).toHaveBeenCalledWith("!space:server");
        expect(h.setActiveSpace).toHaveBeenCalledWith("!space:server");
        expect(h.navigateToRoom).not.toHaveBeenCalled();
    });

    it("asks the joined room when the type is unknown", () => {
        h.getRoom.mockReturnValue({ isSpaceRoom: () => true });
        landInJoinedRoom("!space:server", null);
        expect(h.setActiveSpace).toHaveBeenCalledWith("!space:server");

        h.getRoom.mockReturnValue({ isSpaceRoom: () => false });
        landInJoinedRoom("!room:server", null);
        expect(h.navigateToRoom).toHaveBeenCalledWith("!room:server");
    });

    it("opens a room through navigateToRoom, which picks the sidebar", () => {
        h.getRoom.mockReturnValue(null);
        landInJoinedRoom("!room:server", false);
        landInJoinedRoom("!other:server", null);
        expect(h.navigateToRoom).toHaveBeenNthCalledWith(1, "!room:server");
        expect(h.navigateToRoom).toHaveBeenNthCalledWith(2, "!other:server");
        expect(h.setActiveSpace).not.toHaveBeenCalled();
        expect(h.markRoomPendingArrival).not.toHaveBeenCalled();
    });
});
