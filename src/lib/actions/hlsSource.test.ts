import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (event: string, data: unknown) => void;

const players = vi.hoisted(() => [] as FakePlayer[]);

interface FakePlayer {
    config: { abrEwmaDefaultEstimate: number };
    handlers: Map<string, Handler>;
    attached: boolean;
    destroyed: boolean;
}

vi.mock("hls.js", () => ({
    default: class {
        static Events = { ERROR: "error", FRAG_LOADED: "fragLoaded" };
        static isSupported = () => true;
        handlers = new Map<string, Handler>();
        attached = false;
        destroyed = false;
        constructor(public config: FakePlayer["config"]) {
            players.push(this);
        }
        on(event: string, handler: Handler) {
            this.handlers.set(event, handler);
        }
        loadSource() {}
        attachMedia() {
            this.attached = true;
        }
        destroy() {
            this.destroyed = true;
        }
    },
}));

import { resetNetworkEstimates } from "$lib/stores/networkEstimate";
import { warmPlayer } from "$lib/utils/hlsPlayer";
import { hlsSource } from "./hlsSource";

const CDN = "https://video.example";
let mounted: { destroy(): void }[] = [];

/** Mounts a video and waits for its hls.js player. */
async function play(name: string, fallback: string | null = null) {
    const node = document.createElement("video");
    const count = players.length;
    const action = hlsSource(node, { url: `${CDN}/${name}.m3u8`, fallback });
    mounted.push(action);
    await vi.waitFor(() => expect(players.length).toBe(count + 1), {
        timeout: 30_000,
    });
    return { node, action, player: players[count] };
}

interface Frag {
    type: string;
    sn: number | "initSegment";
    url: string;
    byteRange: number[];
}

/** Reports a segment of 1 MB that took 100 ms to start and 200 ms to load. */
function loaded(
    player: FakePlayer,
    frag: Partial<Frag>,
    responseURL = frag.url ?? `${CDN}/1.ts`,
) {
    player.handlers.get("fragLoaded")!("fragLoaded", {
        frag: {
            type: "main",
            sn: 1,
            url: `${CDN}/1.ts`,
            byteRange: [],
            stats: {
                loaded: 1_000_000,
                loading: { start: 50, first: 150, end: 350 },
            },
            ...frag,
        },
        networkDetails: { responseURL },
    });
}

beforeEach(() => {
    players.length = 0;
    resetNetworkEstimates();
});

afterEach(() => {
    for (const action of mounted) action.destroy();
    mounted = [];
    vi.restoreAllMocks();
});

describe("hlsSource", () => {
    it("opens the next video with what a player still on screen measured", async () => {
        const first = await play("one");
        expect(first.player.config.abrEwmaDefaultEstimate).toBe(2_000_000);
        for (const n of [1, 2, 3])
            loaded(first.player, { sn: n, url: `${CDN}/${n}.ts` });

        const second = await play("two");
        expect(first.player.destroyed).toBe(false);
        expect(
            second.player.config.abrEwmaDefaultEstimate / 40_000_000,
        ).toBeCloseTo(1, 2);
    });

    it("counts each byte range of a single file", async () => {
        const first = await play("one");
        for (const start of [0, 1000, 2000])
            loaded(first.player, { byteRange: [start, start + 1000] });
        const second = await play("two");
        expect(
            second.player.config.abrEwmaDefaultEstimate / 40_000_000,
        ).toBeCloseTo(1, 2);
    });

    it("does not measure audio and init segments", async () => {
        const first = await play("one");
        loaded(first.player, { type: "audio" });
        loaded(first.player, { sn: "initSegment", url: `${CDN}/init.mp4` });
        const second = await play("two");
        expect(second.player.config.abrEwmaDefaultEstimate).toBe(2_000_000);
    });

    it("does not measure a segment that came through a redirect", async () => {
        const first = await play("one");
        loaded(
            first.player,
            { url: `${CDN}/1.ts?session_id=a` },
            "https://cdn.example/1.ts",
        );
        const second = await play("two");
        expect(second.player.config.abrEwmaDefaultEstimate).toBe(2_000_000);
    });

    it("keeps one player alive when the video comes back at once", async () => {
        const node = document.createElement("video");
        const source = { url: `${CDN}/one.m3u8`, fallback: null };
        warmPlayer(source.url);
        await vi.waitFor(() => expect(players.length).toBe(1));
        hlsSource(node, source).destroy();
        mounted.push(hlsSource(node, source));
        await vi.waitFor(() => expect(players.length).toBe(2));
        await vi.waitFor(() =>
            expect(players.map((p) => p.destroyed)).toEqual([true, false]),
        );
        expect(players[0].attached).toBe(false);
        expect(players[1].attached).toBe(true);
    });

    it("plays the plain file after a fatal error", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const { node, player } = await play("one", `${CDN}/one.mp4`);
        player.handlers.get("error")!("error", { fatal: false });
        expect(node.getAttribute("src")).toBeNull();
        player.handlers.get("error")!("error", { fatal: true });
        expect(player.destroyed).toBe(true);
        expect(node.getAttribute("src")).toBe(`${CDN}/one.mp4`);
    });
});
