import {
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";

interface FakePlayer {
    config: Record<string, unknown>;
    sources: string[];
    destroyed: boolean;
    fail(fatal: boolean): void;
}

const fake = vi.hoisted(() => ({
    players: [] as FakePlayer[],
    supported: true,
}));

vi.mock("hls.js", () => ({
    default: class {
        static Events = { ERROR: "error", FRAG_LOADED: "fragLoaded" };
        static isSupported = () => fake.supported;
        sources: string[] = [];
        destroyed = false;
        handlers: ((event: string, data: unknown) => void)[] = [];
        constructor(public config: Record<string, unknown>) {
            fake.players.push(this);
        }
        on(event: string, handler: (event: string, data: unknown) => void) {
            if (event === "error") this.handlers.push(handler);
        }
        loadSource(url: string) {
            this.sources.push(url);
        }
        destroy() {
            this.destroyed = true;
        }
        fail(fatal: boolean) {
            for (const h of this.handlers) h("error", { fatal });
        }
    },
}));

import {
    dropWarmPlayer,
    openPlayer,
    primePlaylist,
    warmPlayer,
} from "./hlsPlayer";

const A = "https://video.example/a.m3u8";
const B = "https://video.example/b.m3u8";
const { players } = fake;

/** Lets a pending import of hls.js and what follows it finish. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

beforeAll(async () => {
    await import("hls.js");
});

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    players.length = 0;
    fake.supported = true;
});

afterEach(async () => {
    dropWarmPlayer(A);
    dropWarmPlayer(B);
    await settle();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("warmPlayer and openPlayer", () => {
    it("hands over the player that was warmed", async () => {
        warmPlayer(A);
        warmPlayer(A);
        await settle();
        expect(players).toHaveLength(1);
        expect(players[0].sources).toEqual([A]);
        expect(players[0].config).toMatchObject({
            enableWorker: false,
            startFragPrefetch: true,
            abrEwmaDefaultEstimate: 2_000_000,
        });
        expect(await openPlayer(A)).toBe(players[0]);
        expect(players).toHaveLength(1);
        expect(players[0].destroyed).toBe(false);
    });

    it("keeps the warm player when another video opens", async () => {
        warmPlayer(A);
        await settle();
        const b = await openPlayer(B);
        expect(players).toHaveLength(2);
        expect(b).toBe(players[1]);
        expect(players[0].destroyed).toBe(false);
        expect(await openPlayer(A)).toBe(players[0]);
    });

    it("gives a second player to a second element with the same video", async () => {
        warmPlayer(A);
        // Not before: two imports of a mocked module at the same moment give
        // the second one the real module.
        await settle();
        const [one, two] = await Promise.all([openPlayer(A), openPlayer(A)]);
        expect([one, two]).toEqual(players);
        expect(players.map((p) => p.destroyed)).toEqual([false, false]);
    });

    it("holds one video at a time", async () => {
        warmPlayer(A);
        await settle();
        warmPlayer(B);
        await settle();
        expect(players.map((p) => p.destroyed)).toEqual([true, false]);
    });

    it("drops a warm player nobody used for 30 seconds", async () => {
        warmPlayer(A);
        await settle();
        vi.advanceTimersByTime(29_999);
        await settle();
        expect(players[0].destroyed).toBe(false);
        vi.advanceTimersByTime(1);
        await settle();
        expect(players[0].destroyed).toBe(true);
    });

    it("leaves a player alone once it was handed over", async () => {
        warmPlayer(A);
        const player = await openPlayer(A);
        vi.advanceTimersByTime(60_000);
        dropWarmPlayer(A);
        await settle();
        expect(player).toBe(players[0]);
        expect(players[0].destroyed).toBe(false);
    });

    it("shares the player when the press comes before hls.js has loaded", async () => {
        warmPlayer(A);
        const opening = openPlayer(A);
        expect(players).toHaveLength(0);
        expect(await opening).toBe(players[0]);
        expect(players).toHaveLength(1);
    });

    it("destroys a player that was dropped before hls.js had loaded", async () => {
        warmPlayer(A);
        dropWarmPlayer(B);
        dropWarmPlayer(A);
        expect(players).toHaveLength(0);
        await settle();
        expect(players.map((p) => p.destroyed)).toEqual([true]);
    });

    it("starts over after a fatal error while warm", async () => {
        warmPlayer(A);
        await settle();
        players[0].fail(false);
        await settle();
        expect(players[0].destroyed).toBe(false);
        players[0].fail(true);
        await settle();
        expect(players[0].destroyed).toBe(true);
        expect(await openPlayer(A)).toBe(players[1]);
    });

    it("leaves errors to the new owner once handed over", async () => {
        warmPlayer(A);
        await openPlayer(A);
        warmPlayer(A);
        await settle();
        players[0].fail(true);
        await settle();
        expect(players.map((p) => p.destroyed)).toEqual([false, false]);
    });

    it("does not keep a failed start", async () => {
        fake.supported = false;
        warmPlayer(A);
        await settle();
        fake.supported = true;
        const player = await openPlayer(A);
        expect(player).not.toBeNull();
        expect(player).toBe(players[0]);
    });

    it("gives null where hls.js cannot play", async () => {
        fake.supported = false;
        expect(await openPlayer(A)).toBeNull();
        warmPlayer(A);
        expect(await openPlayer(A)).toBeNull();
        expect(players).toHaveLength(0);
    });
});

describe("primePlaylist", () => {
    // Each test needs an address of its own: one is remembered for the session.
    it("fetches a playlist once, without a referrer", async () => {
        const text = vi.fn(async () => "#EXTM3U");
        const fetch = vi.fn(async () => ({ ok: true, text }));
        vi.stubGlobal("fetch", fetch);
        primePlaylist(A);
        primePlaylist(A);
        await settle();
        primePlaylist(A);
        await settle();
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch).toHaveBeenCalledWith(A, {
            credentials: "omit",
            referrerPolicy: "no-referrer",
        });
        expect(text).toHaveBeenCalledTimes(1);
    });

    it("tries again after a failure, and logs nothing", async () => {
        const warn = vi.spyOn(console, "warn");
        const fetch = vi
            .fn()
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce({ ok: false, text: async () => "" })
            .mockResolvedValue({ ok: true, text: async () => "#EXTM3U" });
        vi.stubGlobal("fetch", fetch);
        for (let i = 0; i < 4; i++) {
            primePlaylist(B);
            await settle();
        }
        expect(fetch).toHaveBeenCalledTimes(3);
        expect(warn).not.toHaveBeenCalled();
        warn.mockRestore();
    });

    it("loads nothing where hls.js cannot play", async () => {
        fake.supported = false;
        const fetch = vi.fn();
        vi.stubGlobal("fetch", fetch);
        primePlaylist("https://video.example/c.m3u8");
        await settle();
        expect(fetch).not.toHaveBeenCalled();
    });
});
