import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createCallAudioGraph } from "./callAudioGraph";

interface FakeParam {
    value: number;
    setTargetAtTime: ReturnType<typeof vi.fn>;
}

function makeParam(initial = 1): FakeParam {
    return {
        value: initial,
        setTargetAtTime: vi.fn(),
    };
}

interface FakeNode {
    connect: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
}

function makeNode(): FakeNode {
    return {
        connect: vi.fn(),
        disconnect: vi.fn(),
    };
}

class FakeAudioContext {
    state: AudioContextState = "running";
    currentTime = 1;
    destination = makeNode();
    onstatechange: (() => void) | null = null;
    setSinkId = vi.fn(() => Promise.resolve());
    addEventListener = vi.fn();
    removeEventListener = vi.fn();
    resume = vi.fn(() => Promise.resolve());
    close = vi.fn(() => {
        this.state = "closed";
        return Promise.resolve();
    });
    gains: Array<FakeNode & { gain: FakeParam }> = [];
    analysers: Array<
        FakeNode & {
            fftSize: number;
            getFloatTimeDomainData: ReturnType<typeof vi.fn>;
        }
    > = [];
    sources: FakeNode[] = [];
    biquads: Array<
        FakeNode & {
            type: string;
            frequency: FakeParam;
            Q: FakeParam;
            gain: FakeParam;
        }
    > = [];
    bufferSources: Array<
        FakeNode & {
            buffer: AudioBuffer | null;
            onended: (() => void) | null;
            start: ReturnType<typeof vi.fn>;
            stop: ReturnType<typeof vi.fn>;
        }
    > = [];

    createGain() {
        const g = { ...makeNode(), gain: makeParam(1) };
        this.gains.push(g);
        return g;
    }
    createWaveShaper() {
        return { ...makeNode(), curve: null, oversample: "none" };
    }
    createAnalyser() {
        const a = {
            ...makeNode(),
            fftSize: 2048,
            getFloatTimeDomainData: vi.fn((buf: Float32Array) => {
                buf.fill(0.2);
            }),
        };
        this.analysers.push(a);
        return a;
    }
    createMediaStreamSource() {
        const s = makeNode();
        this.sources.push(s);
        return s;
    }
    createBiquadFilter() {
        const b = {
            ...makeNode(),
            type: "peaking",
            frequency: makeParam(1000),
            Q: makeParam(1),
            gain: makeParam(0),
        };
        this.biquads.push(b);
        return b;
    }
    createBufferSource() {
        const src = {
            ...makeNode(),
            buffer: null as AudioBuffer | null,
            onended: null as (() => void) | null,
            start: vi.fn(),
            stop: vi.fn(),
        };
        this.bufferSources.push(src);
        return src;
    }
}

class FakeMediaStream {}

describe("createCallAudioGraph", () => {
    let lastCtx: FakeAudioContext;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal(
            "AudioContext",
            class extends FakeAudioContext {
                constructor() {
                    super();
                    lastCtx = this;
                }
            },
        );
        vi.stubGlobal("MediaStream", FakeMediaStream);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    it("disconnects source, analyser, norm, gain, and vocal-cut filters on remove()", () => {
        const graph = createCallAudioGraph({
            sinkId: null,
            muted: false,
            normalize: false,
            normalizeSounds: false,
            onSuspendedChange: vi.fn(),
        })!;
        const el = {
            srcObject: new FakeMediaStream(),
        } as unknown as HTMLAudioElement;
        expect(graph.route(el, "@a:b", { vocalCut: true })).toBe(true);

        const src = lastCtx.sources[0];
        const analyser = lastCtx.analysers[0];
        // Gains created during setup: clipper.input (0), deafen (1); then route: norm (2), gain (3).
        const norm = lastCtx.gains[2];
        const gain = lastCtx.gains[3];
        const filters = [...lastCtx.biquads];
        expect(filters.length).toBeGreaterThan(0);

        graph.remove(el);

        expect(src.disconnect).toHaveBeenCalledTimes(1);
        expect(analyser.disconnect).toHaveBeenCalledTimes(1);
        expect(norm.disconnect).toHaveBeenCalledTimes(1);
        expect(gain.disconnect).toHaveBeenCalledTimes(1);
        for (const f of filters) {
            expect(f.disconnect).toHaveBeenCalledTimes(1);
        }

        graph.close();
    });

    it("skips setTargetAtTime while suspended and sets values directly", () => {
        const graph = createCallAudioGraph({
            sinkId: null,
            muted: false,
            normalize: true,
            normalizeSounds: false,
            onSuspendedChange: vi.fn(),
        })!;
        lastCtx.state = "suspended";

        const el = {
            srcObject: new FakeMediaStream(),
        } as unknown as HTMLAudioElement;
        expect(graph.route(el, "@a:b", { vocalCut: true })).toBe(true);

        const norm = lastCtx.gains[2];
        const gain = lastCtx.gains[3];
        const filters = [...lastCtx.biquads];

        // Normalization ticks while suspended must not queue automation events.
        vi.advanceTimersByTime(500);
        expect(norm.gain.setTargetAtTime).not.toHaveBeenCalled();

        // Vocal cut depth change while suspended sets .value directly instead of setTargetAtTime.
        graph.setVocalCutMode("always");
        for (const f of filters) {
            expect(f.gain.setTargetAtTime).not.toHaveBeenCalled();
            expect(f.gain.value).toBeLessThan(0);
        }

        // setGain while suspended sets .value directly.
        graph.setGain(el, 1.5);
        expect(gain.gain.setTargetAtTime).not.toHaveBeenCalled();
        expect(gain.gain.value).toBe(1.5);

        graph.close();
    });

    it("cleans up playBuffer soundCuts and fires onEnd when suspended or closed", () => {
        const graph = createCallAudioGraph({
            sinkId: null,
            muted: false,
            normalize: false,
            normalizeSounds: false,
            onSuspendedChange: vi.fn(),
        })!;
        lastCtx.state = "suspended";

        const onEnd1 = vi.fn();
        const buf = { duration: 1 } as AudioBuffer;
        expect(graph.playBuffer(buf, 0.8, onEnd1)).not.toBeNull();
        expect(graph.hasVocalCut).toBe(true);

        // Stays suspended past duration (1s) + grace (5s): cleans up automatically.
        vi.advanceTimersByTime(6000);
        expect(onEnd1).toHaveBeenCalledTimes(1);
        expect(graph.hasVocalCut).toBe(false);

        // Active buffer when close() is called also cleans up and fires onEnd once.
        const onEnd2 = vi.fn();
        expect(graph.playBuffer(buf, 0.8, onEnd2)).not.toBeNull();
        expect(graph.hasVocalCut).toBe(true);
        graph.close();
        expect(onEnd2).toHaveBeenCalledTimes(1);
        expect(graph.hasVocalCut).toBe(false);
    });
});
