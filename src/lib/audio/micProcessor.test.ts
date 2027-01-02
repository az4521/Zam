import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MicChain, MicChainOptions } from "./micChain";

const createdChains: Array<{
    opts: MicChainOptions;
    destroy: ReturnType<typeof vi.fn>;
    outputConnect: ReturnType<typeof vi.fn>;
}> = [];

vi.mock("./micChain", () => ({
    createMicChain: vi.fn((_ctx: AudioContext, opts: MicChainOptions) => {
        const destroy = vi.fn();
        const outputConnect = vi.fn();
        createdChains.push({ opts, destroy, outputConnect });
        return {
            input: {} as AudioNode,
            output: { connect: outputConnect } as unknown as AudioNode,
            denoiseReady: Promise.resolve(opts.denoise),
            get engine() {
                return opts.denoise;
            },
            get backend() {
                return opts.denoise ? ("cpu" as const) : null;
            },
            destroy,
        } satisfies MicChain;
    }),
}));

vi.mock("./keepContextRunning", () => ({
    keepContextRunning: vi.fn(() => vi.fn()),
}));

import { createMicProcessor } from "./micProcessor";

const contexts: FakeAudioContext[] = [];
class FakeAudioContext {
    state: AudioContextState = "running";
    sampleRate = 48000;
    currentTime = 0;
    constructor() {
        contexts.push(this);
    }
    resume = vi.fn(() => Promise.resolve());
    close = vi.fn(() => {
        this.state = "closed";
        return Promise.resolve();
    });
    createMediaStreamDestination = vi.fn(() => ({
        stream: {
            getAudioTracks: () => [{ id: "processed-track" }],
            getTracks: () => [{ stop: vi.fn() }],
        },
    }));
    createMediaStreamSource = vi.fn(() => ({
        connect: vi.fn(),
        disconnect: vi.fn(),
    }));
}

describe("createMicProcessor", () => {
    beforeEach(() => {
        createdChains.length = 0;
        contexts.length = 0;
        vi.stubGlobal("AudioContext", FakeAudioContext);
        vi.stubGlobal(
            "MediaStream",
            class {
                tracks: unknown[];
                constructor(tracks: unknown[]) {
                    this.tracks = tracks;
                }
            },
        );
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    it("rebuilds the mic chain when feGpu toggles", async () => {
        const initial: MicChainOptions = {
            denoise: "fastenhancer",
            level: "agc2",
            pauseGate: false,
            attenuationDb: 25,
            feGpu: true,
        };
        const proc = createMicProcessor(initial);
        await proc.init({
            track: {} as MediaStreamTrack,
        } as Parameters<typeof proc.init>[0]);

        expect(createdChains).toHaveLength(1);
        expect(createdChains[0].opts.feGpu).toBe(true);

        // Toggling feGpu off must rebuild the chain and destroy the old one.
        await proc.reconfigure({ ...initial, feGpu: false });
        expect(createdChains).toHaveLength(2);
        expect(createdChains[1].opts.feGpu).toBe(false);
        expect(createdChains[0].destroy).toHaveBeenCalledTimes(1);
        expect(createdChains[1].outputConnect).toHaveBeenCalledTimes(1);

        // Calling reconfigure with the same effective options (false vs undefined) is a no-op.
        await proc.reconfigure({
            denoise: "fastenhancer",
            level: "agc2",
            pauseGate: false,
            attenuationDb: 25,
        });
        expect(createdChains).toHaveLength(2);

        // Toggling feGpu back on rebuilds again.
        await proc.reconfigure({ ...initial, feGpu: true });
        expect(createdChains).toHaveLength(3);
        expect(createdChains[2].opts.feGpu).toBe(true);
        expect(createdChains[1].destroy).toHaveBeenCalledTimes(1);

        await proc.destroy();
    });

    const config: MicChainOptions = {
        denoise: "fastenhancer",
        level: "agc2",
        pauseGate: false,
        attenuationDb: 25,
    };
    const start = async (onBehind?: () => void) => {
        const proc = createMicProcessor(config, onBehind);
        await proc.init({
            track: {} as MediaStreamTrack,
        } as Parameters<typeof proc.init>[0]);
        return proc;
    };

    it("stops the chain being sent when one reconfigure overtakes another", async () => {
        const proc = await start();
        // A game starts while the filter steps down.
        await Promise.all([
            proc.reconfigure({ ...config, feGpu: true }),
            proc.reconfigure({ ...config, denoise: "fastenhancer-tiny" }),
        ]);
        const [first, overtaken, last] = createdChains;
        expect(first.destroy).toHaveBeenCalled();
        expect(overtaken.destroy).toHaveBeenCalled();
        expect(overtaken.outputConnect).not.toHaveBeenCalled();
        expect(last.destroy).not.toHaveBeenCalled();
        expect(last.outputConnect).toHaveBeenCalledTimes(1);
        expect(proc.debug().engine).toBe("fastenhancer-tiny");
        await proc.destroy();
    });

    /** Let `seconds` pass with the audio clock at `speed`. */
    const pass = (seconds: number, speed: number) => {
        for (let i = 0; i < seconds; i++) {
            contexts[0].currentTime += speed;
            vi.advanceTimersByTime(1000);
        }
    };

    it("reports a chain that is too slow, once until it changes", async () => {
        vi.useFakeTimers();
        const onBehind = vi.fn();
        const proc = await start(onBehind);
        pass(30, 1);
        expect(proc.debug()).toEqual({
            engine: "fastenhancer",
            backend: "cpu",
            ratio: expect.closeTo(1, 3),
        });
        expect(onBehind).not.toHaveBeenCalled();
        pass(30, 0.8);
        expect(onBehind).toHaveBeenCalledTimes(1);
        expect(proc.debug().ratio).toBeCloseTo(0.8, 2);

        await proc.reconfigure({ ...config, denoise: "fastenhancer-tiny" });
        pass(30, 0.8);
        expect(onBehind).toHaveBeenCalledTimes(2);
        await proc.destroy();
    });

    it("does not take a suspended context for a slow one", async () => {
        vi.useFakeTimers();
        const onBehind = vi.fn();
        const proc = await start(onBehind);
        pass(10, 1);
        contexts[0].state = "suspended";
        pass(30, 0.5);
        expect(onBehind).not.toHaveBeenCalled();
        await proc.destroy();
    });

    it("stops watching when it is destroyed", async () => {
        vi.useFakeTimers();
        const onBehind = vi.fn();
        const proc = await start(onBehind);
        vi.advanceTimersByTime(3000);
        expect(vi.getTimerCount()).toBe(1);
        await proc.destroy();
        expect(vi.getTimerCount()).toBe(0);
        expect(proc.debug()).toEqual({
            engine: null,
            backend: null,
            ratio: null,
        });
    });
});
