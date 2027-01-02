import { describe, expect, it, vi } from "vitest";
import {
    buildStateQuery,
    createStateReader,
    parseStateAnswer,
    stateSelector,
    type ServerStateEvent,
    type StateSelector,
} from "./widgetStateQuery";

const ROOM = "!room:example.org";
const OTHER = "!other:example.org";
const BOARD = "net.nordeck.whiteboard";

type Wants = ReadonlyMap<string, readonly StateSelector[]>;

interface Subscription {
    timeline_limit: number;
    required_state: string[][];
}

function st(type: string, stateKey = "", content: object = {}) {
    return {
        type,
        state_key: stateKey,
        event_id: `$${type}|${stateKey}`,
        sender: "@a:example.org",
        origin_server_ts: 1,
        content,
    } as ServerStateEvent;
}

const create = st("m.room.create");

/** A server answer with the given state per room. */
function answer(rooms: Record<string, unknown[]>) {
    return {
        pos: "1",
        rooms: Object.fromEntries(
            Object.entries(rooms).map(([id, required_state]) => [
                id,
                { required_state },
            ]),
        ),
    };
}

/** Answers every asked room with its create event and one event per type. */
const answerAll = (wants: Wants) =>
    answer(
        Object.fromEntries(
            [...wants].map(([id, selectors]) => [
                id,
                [create, ...selectors.map(([type]) => st(type, "k"))],
            ]),
        ),
    );

function setup(
    overrides: {
        fetchFiltered?: (wants: Wants) => Promise<unknown>;
        fetchFull?: (roomId: string) => Promise<ServerStateEvent[]>;
        isUnsupported?: (err: unknown) => boolean;
    } = {},
) {
    const clock = { t: 0 };
    const fetchFiltered = vi.fn(
        overrides.fetchFiltered ?? (async (wants: Wants) => answerAll(wants)),
    );
    const fetchFull = vi.fn(
        overrides.fetchFull ?? (async () => [create, st("full")]),
    );
    const reader = createStateReader({
        fetchFiltered,
        fetchFull,
        isUnsupported: overrides.isUnsupported ?? (() => false),
        ttlMs: 2000,
        now: () => clock.t,
    });
    return { clock, fetchFiltered, fetchFull, reader };
}

/** A promise settled from outside. */
function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (err: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

/** Lets every queued microtask run. */
const settle = () => new Promise((r) => setTimeout(r, 0));

describe("stateSelector", () => {
    it("asks for one member by key and for other types by wildcard", () => {
        expect(stateSelector("m.room.member", "@u:example.org")).toEqual([
            "m.room.member",
            "@u:example.org",
        ]);
        expect(stateSelector("m.room.member", undefined)).toEqual([
            "m.room.member",
            "*",
        ]);
        expect(stateSelector(BOARD, "board")).toEqual([BOARD, "*"]);
        expect(stateSelector(BOARD, "")).toEqual([BOARD, "*"]);
        expect(stateSelector(BOARD, undefined)).toEqual([BOARD, "*"]);
    });
});

describe("buildStateQuery", () => {
    const body = buildStateQuery(
        new Map<string, StateSelector[]>([
            [ROOM, [[BOARD, "*"]]],
            [OTHER, []],
        ]),
    ) as {
        conn_id: string;
        lists: object;
        room_subscriptions: Record<string, Subscription>;
    };

    it("always asks for the create event", () => {
        expect(body.room_subscriptions[ROOM].required_state).toEqual([
            ["m.room.create", ""],
            [BOARD, "*"],
        ]);
        expect(body.room_subscriptions[OTHER].required_state).toEqual([
            ["m.room.create", ""],
        ]);
    });

    it("never asks for extensions", () => {
        // Asking for to_device here would delete room keys on the server.
        expect(Object.keys(body).sort()).toEqual([
            "conn_id",
            "lists",
            "room_subscriptions",
        ]);
        expect(body.conn_id).toBe("zam-widget-state");
        expect(body.lists).toEqual({});
    });

    it("sets timeline_limit 0", () => {
        for (const sub of Object.values(body.room_subscriptions))
            expect(sub.timeline_limit).toBe(0);
    });
});

describe("parseStateAnswer", () => {
    it("treats an answer without the create event as unknown", () => {
        for (const response of [
            undefined,
            null,
            {},
            { rooms: {} },
            { rooms: { [ROOM]: {} } },
            answer({ [ROOM]: [] }),
            answer({ [ROOM]: [st(BOARD, "board")] }),
            answer({ [OTHER]: [create] }),
            // A create event that carries no content proves nothing.
            answer({ [ROOM]: [{ type: "m.room.create", state_key: "" }] }),
        ])
            expect(parseStateAnswer(response, ROOM)).toBeNull();
    });

    it("leaves out deleted state stubs", () => {
        const events = parseStateAnswer(
            answer({
                [ROOM]: [
                    create,
                    { type: BOARD, state_key: "gone" },
                    st(BOARD, "board"),
                ],
            }),
            ROOM,
        );
        expect(events?.map((e) => e.state_key)).toEqual(["", "board"]);
    });

    it("returns an event once that the server sent for a key and for *", () => {
        const member = st("m.room.member", "@u:example.org");
        expect(
            parseStateAnswer(
                answer({ [ROOM]: [create, member, create, member] }),
                ROOM,
            ),
        ).toEqual([create, member]);
    });
});

describe("createStateReader", () => {
    it("returns an empty list when only the create event came back", async () => {
        const { reader, fetchFull } = setup({
            fetchFiltered: async () => answer({ [ROOM]: [create] }),
        });
        const events = await reader.read(ROOM, BOARD, undefined);
        expect(events.filter((e) => e.type === BOARD)).toEqual([]);
        expect(fetchFull).not.toHaveBeenCalled();
    });

    it("sends five types read in one tick as one request", async () => {
        const { reader, fetchFiltered } = setup();
        const types = ["a", "b", "c", "d", "e"];
        const all = await Promise.all(
            types.map((type) => reader.read(ROOM, type, undefined)),
        );
        expect(fetchFiltered).toHaveBeenCalledTimes(1);
        expect(fetchFiltered.mock.calls[0][0].get(ROOM)).toEqual(
            types.map((type) => [type, "*"]),
        );
        all.forEach((events, i) =>
            expect(events.some((e) => e.type === types[i])).toBe(true),
        );
    });

    it("asks again once the share window has passed", async () => {
        const { reader, fetchFiltered, clock } = setup();
        await reader.read(ROOM, BOARD, "one");
        clock.t = 1999;
        await reader.read(ROOM, BOARD, "two");
        expect(fetchFiltered).toHaveBeenCalledTimes(1);
        clock.t = 2000;
        await reader.read(ROOM, BOARD, "one");
        expect(fetchFiltered).toHaveBeenCalledTimes(2);
    });

    it("joins a read that is still in flight after the share window", async () => {
        const held = deferred<unknown>();
        const { reader, fetchFiltered, clock } = setup({
            fetchFiltered: () => held.promise,
        });
        const first = reader.read(ROOM, BOARD, undefined);
        await settle();
        clock.t = 5000;
        const second = reader.read(ROOM, BOARD, undefined);
        await settle();
        held.resolve(answer({ [ROOM]: [create, st(BOARD, "board")] }));
        expect(await second).toBe(await first);
        expect(fetchFiltered).toHaveBeenCalledTimes(1);
    });

    it("sends one request at a time and batches what arrives meanwhile", async () => {
        const held = deferred<void>();
        let inFlight = 0;
        let peak = 0;
        const { reader, fetchFiltered } = setup({
            fetchFiltered: async (wants) => {
                peak = Math.max(peak, ++inFlight);
                await held.promise;
                inFlight--;
                return answerAll(wants);
            },
        });
        const reads = [reader.read(ROOM, "a", undefined)];
        await settle();
        reads.push(reader.read(ROOM, "b", undefined));
        await settle();
        reads.push(reader.read(OTHER, "a", undefined));
        await settle();
        reads.push(reader.read(OTHER, "b", undefined));
        await settle();
        expect(fetchFiltered).toHaveBeenCalledTimes(1);
        held.resolve();
        await Promise.all(reads);
        expect(fetchFiltered).toHaveBeenCalledTimes(2);
        expect([...fetchFiltered.mock.calls[1][0]]).toEqual([
            [ROOM, [["b", "*"]]],
            [
                OTHER,
                [
                    ["a", "*"],
                    ["b", "*"],
                ],
            ],
        ]);
        expect(peak).toBe(1);
    });

    it("asks for at most 50 rooms in one request", async () => {
        const { reader, fetchFiltered } = setup();
        const ids = Array.from({ length: 120 }, (_, i) => `!r${i}:example.org`);
        // Two passes, so a room's second type must ride with its first.
        await Promise.all(
            ["a", "b"].flatMap((type) =>
                ids.map((id) => reader.read(id, type, undefined)),
            ),
        );
        expect(fetchFiltered.mock.calls.map(([w]) => w.size)).toEqual([
            50, 50, 20,
        ]);
        expect(
            fetchFiltered.mock.calls.every(([w]) =>
                [...w.values()].every((s) => s.length === 2),
            ),
        ).toBe(true);
    });

    it("falls back to the full state for the room that is missing only", async () => {
        const { reader, fetchFull } = setup({
            fetchFiltered: async () =>
                answer({ [ROOM]: [create, st(BOARD, "board")], [OTHER]: [] }),
        });
        const [room, otherA, otherB] = await Promise.all([
            reader.read(ROOM, BOARD, undefined),
            reader.read(OTHER, BOARD, undefined),
            reader.read(OTHER, "b", undefined),
        ]);
        expect(room.some((e) => e.type === BOARD)).toBe(true);
        expect(otherA.some((e) => e.type === "full")).toBe(true);
        expect(otherB).toBe(otherA);
        expect(fetchFull.mock.calls).toEqual([[OTHER]]);
    });

    it("stops asking after an unsupported answer", async () => {
        const { reader, fetchFiltered, fetchFull, clock } = setup({
            fetchFiltered: async () => {
                throw new Error("unrecognized");
            },
            isUnsupported: () => true,
        });
        await reader.read(ROOM, BOARD, undefined);
        clock.t = 5000;
        await reader.read(ROOM, BOARD, undefined);
        expect(fetchFiltered).toHaveBeenCalledTimes(1);
        expect(fetchFull).toHaveBeenCalledTimes(2);
    });

    it("shares one full read between types on a server without the request", async () => {
        const { reader, fetchFull } = setup({
            fetchFiltered: async () => {
                throw new Error("unrecognized");
            },
            isUnsupported: () => true,
        });
        await reader.read(ROOM, "a", undefined);
        await reader.read(ROOM, "b", undefined);
        await reader.read(ROOM, "c", undefined);
        expect(fetchFull).toHaveBeenCalledTimes(1);
    });

    it("a network error falls back once and tries the filtered request again next time", async () => {
        const { reader, fetchFiltered, fetchFull, clock } = setup();
        fetchFiltered.mockRejectedValueOnce(new Error("offline"));
        const first = await reader.read(ROOM, BOARD, undefined);
        expect(first.some((e) => e.type === "full")).toBe(true);
        clock.t = 2000;
        const second = await reader.read(ROOM, BOARD, undefined);
        expect(second.some((e) => e.type === BOARD)).toBe(true);
        expect(fetchFiltered).toHaveBeenCalledTimes(2);
        expect(fetchFull).toHaveBeenCalledTimes(1);
    });

    it("forgets a failed read at once", async () => {
        const { reader, fetchFiltered, fetchFull } = setup();
        fetchFiltered.mockRejectedValueOnce(new Error("offline"));
        fetchFull.mockRejectedValueOnce(new Error("offline"));
        await expect(reader.read(ROOM, BOARD, undefined)).rejects.toThrow(
            "offline",
        );
        const again = await reader.read(ROOM, BOARD, undefined);
        expect(again.some((e) => e.type === BOARD)).toBe(true);
    });

    it("forget makes the next read ask again", async () => {
        const { reader, fetchFiltered } = setup();
        await reader.read(ROOM, BOARD, undefined);
        await reader.read(OTHER, BOARD, undefined);
        reader.forget(ROOM);
        await reader.read(ROOM, BOARD, undefined);
        await reader.read(OTHER, BOARD, undefined);
        expect(fetchFiltered).toHaveBeenCalledTimes(3);
    });

    it("forget during a request leaves its callers their answer", async () => {
        const held = deferred<unknown>();
        const { reader, fetchFiltered } = setup();
        fetchFiltered.mockReturnValueOnce(held.promise);
        const before = reader.read(ROOM, BOARD, undefined);
        await settle();
        reader.forget(ROOM);
        const after = reader.read(ROOM, BOARD, undefined);
        held.resolve(answer({ [ROOM]: [create, st(BOARD, "old")] }));
        expect((await before).at(-1)?.state_key).toBe("old");
        expect((await after).at(-1)?.state_key).toBe("k");
        expect(fetchFiltered).toHaveBeenCalledTimes(2);
    });

    it("forget also drops a full read in flight", async () => {
        const held = deferred<ServerStateEvent[]>();
        const { reader, fetchFull } = setup({
            fetchFiltered: async () => {
                throw new Error("unrecognized");
            },
            isUnsupported: () => true,
        });
        fetchFull.mockReturnValueOnce(held.promise);
        const before = reader.read(ROOM, BOARD, undefined);
        await settle();
        reader.forget(ROOM);
        const after = await reader.read(ROOM, BOARD, undefined);
        expect(after.some((e) => e.type === "full")).toBe(true);
        held.resolve([create]);
        expect(await before).toEqual([create]);
        expect(fetchFull).toHaveBeenCalledTimes(2);
    });

    it("a read that fails after forget leaves the newer one shared", async () => {
        const old = deferred<ServerStateEvent[]>();
        const newer = deferred<ServerStateEvent[]>();
        const { reader, fetchFull } = setup({
            fetchFiltered: async () => {
                throw new Error("unrecognized");
            },
            isUnsupported: () => true,
        });
        fetchFull.mockReturnValueOnce(old.promise);
        fetchFull.mockReturnValueOnce(newer.promise);
        const first = reader.read(ROOM, BOARD, undefined);
        await settle();
        reader.forget(ROOM);
        const second = reader.read(ROOM, BOARD, undefined);
        old.reject(new Error("offline"));
        await expect(first).rejects.toThrow("offline");
        const third = reader.read(ROOM, BOARD, undefined);
        newer.resolve([create]);
        expect(await third).toBe(await second);
        expect(fetchFull).toHaveBeenCalledTimes(2);
    });
});
