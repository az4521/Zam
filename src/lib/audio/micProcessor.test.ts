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
            destroy,
        } satisfies MicChain;
    }),
}));

vi.mock("./keepContextRunning", () => ({
    keepContextRunning: vi.fn(() => vi.fn()),
}));

import { createMicProcessor } from "./micProcessor";

class FakeAudioContext {
    state: AudioContextState = "running";
    sampleRate = 48000;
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

describe("createMicProcessor.reconfigure", () => {
    beforeEach(() => {
        createdChains.length = 0;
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
});
