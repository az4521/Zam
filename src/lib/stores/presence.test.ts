import {
    afterAll,
    afterEach,
    beforeAll,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import { flushSync, mount, unmount } from "svelte";

// Each presence reader subscribes to its own user only: an event for a user
// nobody renders must not re-render anything, and a reader that mounts or
// unmounts must start or stop watching exactly its users.
const h = vi.hoisted(() => ({
    presence: new Map<
        string,
        { presence: string; currentlyActive: boolean; statusMsg?: string }
    >(),
    presenceCallback: null as ((userId: string) => void) | null,
}));

vi.mock("$lib/matrix/client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/matrix/client")>()),
    getUserPresence: (userId: string) => h.presence.get(userId) ?? null,
    refreshUserPresence: vi.fn(),
    onPresenceEvent: (callback: (userId: string) => void) => {
        h.presenceCallback = callback;
        return () => {};
    },
    isUsingSlidingSync: () => true,
    onSlidingSyncActiveChange: () => () => {},
    setOwnPresence: vi.fn(() => Promise.resolve("online" as const)),
    setOwnProfileField: vi.fn(() => Promise.resolve()),
    getPresence: vi.fn(() => Promise.resolve(null)),
    supportsBusyPresence: () => Promise.resolve(false),
    fetchOwnExtendedProfile: () => Promise.resolve(null),
    setAccountNotificationsDisabled: vi.fn(),
}));

vi.mock("$lib/stores/profileFields.svelte", async (importOriginal) => {
    const original =
        await importOriginal<
            typeof import("$lib/stores/profileFields.svelte")
        >();
    return {
        ...original,
        requestProfile: vi.fn(original.requestProfile),
    };
});

import {
    getPresence,
    refreshUserPresence,
    setOwnProfileField,
} from "$lib/matrix/client";
import { auth } from "$lib/stores/auth.svelte";
import { settingsState } from "$lib/stores/settings.svelte";
import {
    changeShareProfilePresence,
    initPresence,
    presenceFor,
    watchedPresenceUsers,
} from "$lib/stores/presence.svelte";
import {
    requestProfile,
    requestVisibleProfiles,
    setCachedProfile,
} from "$lib/stores/profileFields.svelte";
import PresenceProbe from "./__fixtures__/PresenceProbe.svelte";

const refreshMock = vi.mocked(refreshUserPresence);
const getPresenceMock = vi.mocked(getPresence);
const setProfileFieldMock = vi.mocked(setOwnProfileField);

let instance: Record<string, unknown> | null = null;
let host: HTMLElement | null = null;

beforeAll(() => {
    initPresence();
});

afterAll(() => {
    h.presenceCallback = null;
});

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    host?.remove();
    host = null;
    h.presence.clear();
    refreshMock.mockClear();
});

function mountProbe(
    ids: string[],
    onRender: (id: string) => void,
    viaDerived = false,
) {
    host = document.createElement("div");
    document.body.appendChild(host);
    instance = mount(PresenceProbe, {
        target: host,
        props: { ids, onRender, viaDerived },
    });
    flushSync();
}

// Past the 300 ms a watched row waits before its presence is fetched.
const settle = () => new Promise((r) => setTimeout(r, 350));

describe("presence watching", () => {
    it("watches each rendered user and asks for their presence", async () => {
        mountProbe(["@a:x", "@b:x"], () => {});
        expect([...watchedPresenceUsers()].sort()).toEqual(["@a:x", "@b:x"]);
        expect(refreshMock).not.toHaveBeenCalled();
        await settle();
        expect(refreshMock).toHaveBeenCalledWith("@a:x");
        expect(refreshMock).toHaveBeenCalledWith("@b:x");
    });

    it("does not fetch for a row that only flashed past", async () => {
        mountProbe(["@a:x"], () => {});
        if (instance) unmount(instance);
        instance = null;
        await settle();
        expect(refreshMock).not.toHaveBeenCalled();
    });

    it("leaves a visible member list row in the droppable lane", async () => {
        requestVisibleProfiles(["@row:x"], 60_000);
        mountProbe(["@row:x", "@dm:x"], () => {});
        await vi.waitFor(
            () =>
                expect(
                    vi
                        .mocked(requestProfile)
                        .mock.calls.filter(([id]) => /^@(row|dm):x$/.test(id))
                        .map(([id, , lane]) => [id, lane]),
                ).toEqual([
                    ["@row:x", "row"],
                    ["@dm:x", "normal"],
                ]),
            4_000,
        );
        requestVisibleProfiles([], 60_000);
    });

    it("re-renders only the user whose presence changed", () => {
        const onRender = vi.fn();
        mountProbe(["@a:x", "@b:x"], onRender);
        onRender.mockClear();

        h.presenceCallback?.("@zzz:x");
        flushSync();
        expect(onRender).not.toHaveBeenCalled();

        h.presence.set("@a:x", { presence: "online", currentlyActive: true });
        h.presenceCallback?.("@a:x");
        flushSync();

        expect(onRender.mock.calls.map((call) => call[0])).toEqual(["@a:x"]);
        const span = host?.querySelector('[data-id="@a:x"]');
        expect(span?.textContent).toBe("online");
    });

    it("stops watching a user once its last reader unmounts", async () => {
        mountProbe(["@a:x", "@b:x"], () => {});
        expect(watchedPresenceUsers().length).toBe(2);

        if (instance) unmount(instance);
        instance = null;
        await Promise.resolve();
        await Promise.resolve();

        expect(watchedPresenceUsers()).toEqual([]);
    });

    it("watches users read through a $derived, and updates it", async () => {
        const onRender = vi.fn();
        mountProbe(["@a:x", "@b:x"], onRender, true);
        expect([...watchedPresenceUsers()].sort()).toEqual(["@a:x", "@b:x"]);

        onRender.mockClear();
        h.presenceCallback?.("@zzz:x");
        flushSync();
        expect(onRender).not.toHaveBeenCalled();

        h.presence.set("@b:x", { presence: "online", currentlyActive: true });
        h.presenceCallback?.("@b:x");
        flushSync();
        const span = host?.querySelector('[data-id="@b:x"]');
        expect(span?.textContent).toBe("online");

        // Re-running the derived must not drop and re-add the subscriptions
        // for good: after it settles both users are still watched once.
        await settle();
        expect([...watchedPresenceUsers()].sort()).toEqual(["@a:x", "@b:x"]);
        expect(
            refreshMock.mock.calls.filter((c) => c[0] === "@a:x").length,
        ).toBe(1);
    });

    it("does not watch a user read outside a reactive context", () => {
        presenceFor("@outside:x");
        expect(watchedPresenceUsers()).not.toContain("@outside:x");
    });

    it("falls back to profile presence when a remote user reports offline", () => {
        h.presence.set("@remote:matrix.org", {
            presence: "offline",
            currentlyActive: false,
        });
        setCachedProfile("@remote:matrix.org", {
            "moe.crafty.zam.presence": {
                presence: "online",
                ts: Date.now() - 5000,
            },
        });
        expect(presenceFor("@remote:matrix.org")).toMatchObject({
            state: "online",
            currentlyActive: true,
        });
    });
});

describe("profile presence resilience", () => {
    afterEach(() => {
        vi.useRealTimers();
        auth.userId = null;
        settingsState.presenceUnsupported = false;
        settingsState.shareProfilePresence = true;
        setProfileFieldMock.mockReset();
        setProfileFieldMock.mockImplementation(() => Promise.resolve());
        getPresenceMock.mockReset();
        getPresenceMock.mockImplementation(() => Promise.resolve(null));
    });

    it("retries presence probe after a transient failure and publishes once confirmed", async () => {
        vi.useFakeTimers();
        auth.userId = "@alice:matrix.org";
        settingsState.presenceUnsupported = false;
        settingsState.shareProfilePresence = true;
        getPresenceMock.mockResolvedValueOnce(null).mockResolvedValueOnce({
            presence: "offline",
            currentlyActive: false,
        });
        const stop = initPresence();

        // First probe at 4s returns null (transient failure); must retry at 4s + 10s.
        await vi.advanceTimersByTimeAsync(4_000);
        expect(settingsState.presenceUnsupported).toBe(false);

        await vi.advanceTimersByTimeAsync(10_000);
        expect(settingsState.presenceUnsupported).toBe(true);
        expect(setProfileFieldMock).toHaveBeenCalledTimes(1);
        stop();
    });

    it("keeps retrying profile presence after transient 429 errors without locking out the session", async () => {
        vi.useFakeTimers();
        auth.userId = "@alice:matrix.org";
        settingsState.presenceUnsupported = true;
        settingsState.shareProfilePresence = true;
        setProfileFieldMock
            .mockRejectedValueOnce({
                errcode: "M_LIMIT_EXCEEDED",
                httpStatus: 429,
                data: { retry_after_ms: 5_000 },
            })
            .mockResolvedValueOnce(undefined);

        const stop = initPresence();
        changeShareProfilePresence(true);
        await Promise.resolve();
        expect(setProfileFieldMock).toHaveBeenCalledTimes(1);

        // Next 30s check runs after the 15s min retry backoff and succeeds.
        await vi.advanceTimersByTimeAsync(30_000);
        expect(setProfileFieldMock).toHaveBeenCalledTimes(2);
        stop();
    });
});
