import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const made: { node: object; close: ReturnType<typeof vi.fn> }[] = [];
vi.mock("./voiceDenoiser", () => ({
    createVoiceDenoiser: vi.fn(async () => {
        const d = { node: fakeNode(), close: vi.fn() };
        made.push(d);
        return d;
    }),
}));

import { createCallAudioGraph } from "./callAudioGraph";

function fakeNode() {
    return {
        connect: vi.fn(),
        disconnect: vi.fn(),
        gain: { value: 1, setTargetAtTime: vi.fn() },
    };
}

class FakeStream {}
const sources: ReturnType<typeof fakeNode>[] = [];

class FakeContext {
    state = "running";
    currentTime = 0;
    destination = fakeNode();
    setSinkId = () => Promise.resolve();
    addEventListener() {}
    removeEventListener() {}
    resume = () => Promise.resolve();
    close = () => Promise.resolve();
    createGain = fakeNode;
    createWaveShaper = fakeNode;
    createAnalyser = fakeNode;
    createMediaStreamSource() {
        const s = fakeNode();
        sources.push(s);
        return s;
    }
}

const settle = () => new Promise((r) => setTimeout(r, 0));

describe("setDenoise", () => {
    beforeEach(() => {
        made.length = 0;
        sources.length = 0;
        vi.stubGlobal("AudioContext", FakeContext);
        vi.stubGlobal("MediaStream", FakeStream);
    });
    afterEach(() => vi.unstubAllGlobals());

    const setup = () => {
        const graph = createCallAudioGraph({
            sinkId: null,
            muted: false,
            normalize: false,
            normalizeSounds: false,
            onSuspendedChange: () => {},
        })!;
        const el = {
            srcObject: new FakeStream(),
        } as unknown as HTMLAudioElement;
        graph.route(el);
        return { graph, el, source: sources[0] };
    };

    it("puts the filter after the source and takes it out again", async () => {
        const { graph, el, source } = setup();
        graph.setDenoise(el, true);
        graph.setDenoise(el, true);
        await settle();
        expect(made).toHaveLength(1);
        expect(source.connect).toHaveBeenLastCalledWith(made[0].node);

        graph.setDenoise(el, false);
        expect(made[0].close).toHaveBeenCalledTimes(1);
        expect(source.connect).not.toHaveBeenLastCalledWith(made[0].node);
    });

    it("drops a filter that loads after it was turned off", async () => {
        const { graph, el, source } = setup();
        graph.setDenoise(el, true);
        graph.setDenoise(el, false);
        await settle();
        expect(made[0].close).toHaveBeenCalledTimes(1);
        expect(source.connect).not.toHaveBeenCalledWith(made[0].node);
    });

    it("keeps one filter when switched off and on while loading", async () => {
        const { graph, el } = setup();
        graph.setDenoise(el, true);
        graph.setDenoise(el, false);
        graph.setDenoise(el, true);
        await settle();
        expect(made.filter((d) => !d.close.mock.calls.length)).toHaveLength(1);
    });

    it("closes the filter when the voice goes or the call ends", async () => {
        const a = setup();
        a.graph.setDenoise(a.el, true);
        await settle();
        a.graph.remove(a.el);
        expect(made[0].close).toHaveBeenCalledTimes(1);

        const b = setup();
        b.graph.setDenoise(b.el, true);
        await settle();
        b.graph.close();
        expect(made[1].close).toHaveBeenCalledTimes(1);
    });
});
