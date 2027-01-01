import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    startInactiveAccountNotifier,
    type AccountNotice,
} from "./inactiveAccountNotifier";
import type { StoredAccount } from "$lib/utils/accounts";

const refreshMock = vi.hoisted(() => vi.fn());
vi.mock("$lib/inactiveAccountTokens", () => ({
    refreshInactiveAccount: refreshMock,
}));

const alice: StoredAccount = {
    userId: "@alice:hs",
    accessToken: "tokA",
    deviceId: "DEVA",
    homeserverUrl: "https://hs.example",
};
const bob: StoredAccount = {
    userId: "@bob:hs",
    accessToken: "tokB",
    deviceId: "DEVB",
    homeserverUrl: "https://hs.example",
    pushTag: "bobs-push-tag-000",
};

const note = (id: string, ts: number) => ({
    actions: ["notify", { set_tweak: "sound", value: "default" }],
    event: {
        event_id: id,
        type: "m.room.message",
        sender: "@carol:hs",
        content: { msgtype: "m.text", body: `text of ${id}` },
    },
    read: false,
    room_id: "!room:hs",
    ts,
});

let serverNotifications: unknown[] = [];
let status = 200;
let events: Record<string, unknown> = {};
let sendPush: (message: string) => void = () => {};
const requests: { url: string; token: string }[] = [];

function json(body: unknown, code = 200) {
    return new Response(JSON.stringify(body), {
        status: code,
        headers: { "Content-Type": "application/json" },
    });
}

beforeEach(() => {
    vi.useFakeTimers();
    serverNotifications = [];
    status = 200;
    events = {};
    requests.length = 0;
    vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string, init?: RequestInit) => {
            const token = String(
                (init?.headers as Record<string, string>)?.Authorization,
            ).replace("Bearer ", "");
            requests.push({ url, token });
            if (url.includes("/notifications"))
                return status === 200
                    ? json({ notifications: serverNotifications })
                    : json({ errcode: "M_UNKNOWN_TOKEN" }, status);
            const eventId = /\/event\/([^/]+)$/.exec(url)?.[1];
            if (eventId) {
                const event = events[decodeURIComponent(eventId)];
                if (event === "offline") throw new TypeError("network");
                return event ? json(event) : json({}, 404);
            }
            if (url.includes("/state/m.room.name/"))
                return json({ name: "Bob's room" });
            if (url.includes("/state/m.room.member/"))
                return json({ displayname: "Carol" });
            return json({}, 404);
        }),
    );
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

function start(posted: AccountNotice[]) {
    return startInactiveAccountNotifier({
        accounts: () => [alice, bob],
        activeUserId: () => alice.userId,
        post: (n) => posted.push(n),
        onPush: (cb) => {
            sendPush = cb;
            return () => (sendPush = () => {});
        },
        intervalMs: 30_000,
    });
}

const push = (eventId: string, tag = "bobs-push-tag-000", more = {}) =>
    JSON.stringify({
        notification: {
            event_id: eventId,
            room_id: "!room:hs",
            devices: [{ data: { default_payload: { zam_tag: tag } } }],
            ...more,
        },
    });

describe("inactive account notifier", () => {
    it("polls only the inactive account, with its own token", async () => {
        const stop = start([]);
        await vi.advanceTimersByTimeAsync(1);
        expect(requests.length).toBeGreaterThan(0);
        expect(requests.every((r) => r.token === "tokB")).toBe(true);
        stop();
    });

    it("posts nothing for the backlog, then each new notification once", async () => {
        const posted: AccountNotice[] = [];
        serverNotifications = [note("$old", 100)];
        const stop = start(posted);
        await vi.advanceTimersByTimeAsync(1);
        expect(posted).toEqual([]);

        serverNotifications = [note("$new", 200), note("$old", 100)];
        await vi.advanceTimersByTimeAsync(35_000);
        expect(posted).toEqual([
            {
                userId: "@bob:hs",
                roomId: "!room:hs",
                eventId: "$new",
                title: "Bob's room",
                sender: "Carol",
                body: "text of $new",
                loud: true,
            },
        ]);

        // The same list again: nothing new.
        await vi.advanceTimersByTimeAsync(35_000);
        expect(posted).toHaveLength(1);
        stop();
    });

    it("posts a custom event only when it mentions the account", async () => {
        const posted: AccountNotice[] = [];
        const custom = (id: string, ts: number, mentions: unknown) => ({
            ...note(id, ts),
            event: {
                event_id: id,
                type: "moe.crafty.eightball",
                sender: "@carol:hs",
                content: { body: `move ${id}`, "m.mentions": mentions },
            },
        });
        const stop = start(posted);
        await vi.advanceTimersByTimeAsync(1);

        serverNotifications = [
            custom("$quiet", 300, {}),
            custom("$turn", 301, { user_ids: ["@bob:hs"] }),
        ];
        await vi.advanceTimersByTimeAsync(35_000);
        expect(posted.map((n) => [n.eventId, n.body, n.custom])).toEqual([
            ["$turn", "move $turn", true],
        ]);
        stop();
    });

    it("shows a push at once, and the poll does not repeat it", async () => {
        const posted: AccountNotice[] = [];
        const stop = start(posted);
        await vi.advanceTimersByTimeAsync(1);
        events.$p = { ...note("$p", 1).event, origin_server_ts: Date.now() };
        sendPush(push("$p"));
        sendPush(push("$p"));
        await vi.advanceTimersByTimeAsync(1);
        expect(posted).toEqual([
            {
                userId: "@bob:hs",
                roomId: "!room:hs",
                eventId: "$p",
                title: "Bob's room",
                sender: "Carol",
                body: "text of $p",
                loud: true,
            },
        ]);
        serverNotifications = [note("$p", 200)];
        await vi.advanceTimersByTimeAsync(35_000);
        expect(posted).toHaveLength(1);
        stop();
    });

    it("shows a push it cannot read, without the text", async () => {
        const posted: AccountNotice[] = [];
        const stop = start(posted);
        await vi.advanceTimersByTimeAsync(1);
        events.$p = "offline";
        sendPush(push("$p", undefined, { prio: "low" }));
        await vi.advanceTimersByTimeAsync(1);
        expect(posted.map((n) => [n.eventId, n.body, n.loud])).toEqual([
            ["$p", "", false],
        ]);
        stop();
    });

    it("leaves out pushes for the open account, old ones and its own", async () => {
        const posted: AccountNotice[] = [];
        const stop = start(posted);
        await vi.advanceTimersByTimeAsync(1);
        events.$old = {
            ...note("$old", 1).event,
            origin_server_ts: Date.now() - 3_600_000,
        };
        events.$own = { ...note("$own", 1).event, sender: "@bob:hs" };
        events.$a = note("$a", 1).event;
        sendPush(push("$old"));
        sendPush(push("$own"));
        sendPush(push("$a", "@alice:hs"));
        sendPush(push("$a", "nobody-here-000000"));
        sendPush("not json");
        await vi.advanceTimersByTimeAsync(1);
        expect(posted).toEqual([]);
        stop();
    });

    it("asks the server's list when the event itself is refused", async () => {
        const posted: AccountNotice[] = [];
        const stop = start(posted);
        await vi.advanceTimersByTimeAsync(1);
        serverNotifications = [note("$invite", 200)];
        sendPush(push("$invite"));
        await vi.advanceTimersByTimeAsync(10);
        expect(posted.map((n) => n.eventId)).toEqual(["$invite"]);
        stop();
    });

    it("stops polling an account whose token is refused", async () => {
        status = 401;
        const stop = start([]);
        await vi.advanceTimersByTimeAsync(1);
        const after = requests.length;
        await vi.advanceTimersByTimeAsync(120_000);
        expect(requests.length).toBe(after);
        stop();
    });

    it("follows a switch of the active account, without spinning", async () => {
        let active = alice.userId;
        const stop = startInactiveAccountNotifier({
            accounts: () => [alice, bob],
            activeUserId: () => active,
            post: () => {},
            intervalMs: 30_000,
        });
        await vi.advanceTimersByTimeAsync(1);
        // Bob was polled and is now due again; switching to him must not
        // keep firing on his stale due time.
        active = bob.userId;
        await vi.advanceTimersByTimeAsync(35_000);
        const tokens = requests
            .filter((r) => r.url.includes("/notifications"))
            .map((r) => r.token);
        expect(tokens).toEqual(["tokB", "tokA"]);
        expect(vi.getTimerCount()).toBe(1);
        stop();
        expect(vi.getTimerCount()).toBe(0);
    });

    it("does nothing once stopped", async () => {
        const stop = start([]);
        await vi.advanceTimersByTimeAsync(1);
        stop();
        const after = requests.length;
        await vi.advanceTimersByTimeAsync(120_000);
        expect(requests.length).toBe(after);
    });

    it("refreshes an expired OAuth token and misses nothing", async () => {
        const posted: AccountNotice[] = [];
        let oauthBob: StoredAccount = {
            ...bob,
            refreshToken: "r1",
            oauth: { clientId: "c", issuer: "https://auth.example" },
        };
        refreshMock.mockImplementation(async () => {
            status = 200;
            oauthBob = { ...oauthBob, accessToken: "tokB2" };
            return { accessToken: "tokB2" };
        });
        serverNotifications = [note("$old", 100)];
        const stop = startInactiveAccountNotifier({
            accounts: () => [alice, oauthBob],
            activeUserId: () => alice.userId,
            post: (n) => posted.push(n),
            intervalMs: 30_000,
        });
        await vi.advanceTimersByTimeAsync(1);
        // The token expires, and a message arrives before the next poll.
        status = 401;
        serverNotifications = [note("$new", 200), note("$old", 100)];
        await vi.advanceTimersByTimeAsync(35_000);
        expect(refreshMock).toHaveBeenCalledWith("@bob:hs", "tokB");
        expect(posted.map((n) => n.eventId)).toEqual(["$new"]);

        // A refresh elsewhere between two polls keeps the cursor as well.
        oauthBob = { ...oauthBob, accessToken: "tokB3" };
        serverNotifications = [note("$newer", 300), ...serverNotifications];
        await vi.advanceTimersByTimeAsync(35_000);
        expect(posted.map((n) => n.eventId)).toEqual(["$new", "$newer"]);
        stop();
    });

    it("says what a pushed reply answers", async () => {
        const posted: AccountNotice[] = [];
        const stop = start(posted);
        await vi.advanceTimersByTimeAsync(1);
        events.$parent = {
            type: "m.room.message",
            sender: "@bob:hs",
            content: { msgtype: "m.text", body: "a question" },
        };
        events.$reply = {
            ...note("$reply", 1).event,
            origin_server_ts: Date.now(),
            content: {
                msgtype: "m.text",
                body: "an answer",
                "m.relates_to": { "m.in_reply_to": { event_id: "$parent" } },
            },
        };
        sendPush(push("$reply"));
        await vi.advanceTimersByTimeAsync(1);
        expect(posted[0].quote).toEqual({ sender: null, text: "a question" });
        stop();
    });
});
