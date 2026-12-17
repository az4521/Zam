import { describe, expect, it } from "vitest";
import { ShareLayerHold } from "./shareLayerHold";
import { SHARE_LAYER_MEMORY_MS, ShareLayerMemory } from "./shareLayerMemory";

const ok = { loss: 0, stalled: false };
const bad = { loss: 0.3, stalled: false };
const stuck = { loss: 0.01, stalled: true };
const keyframeWait = { loss: 0, stalled: true };

describe("ShareLayerHold", () => {
    it("stays high while the share arrives fine", () => {
        const h = new ShareLayerHold();
        for (let t = 1000; t < 60_000; t += 1000)
            expect(h.sample(ok, t)).toBeNull();
        expect(h.current()).toBe("high");
    });

    it("rides out a blip of a second or two", () => {
        const h = new ShareLayerHold();
        let t = 0;
        for (const s of [ok, bad, bad, ok, ok, ok, stuck, ok, ok, ok])
            expect(h.sample(s, (t += 1000))).toBeNull();
        expect(h.holdingLow()).toBe(false);
    });

    it("drops to low after three struggling seconds out of five", () => {
        const h = new ShareLayerHold();
        expect(h.sample(bad, 1000)).toBeNull();
        expect(h.sample(ok, 2000)).toBeNull();
        expect(h.sample(stuck, 3000)).toBeNull();
        expect(h.sample(bad, 4000)).toBe("low");
        expect(h.heldLowFor(10_000)).toBe(6000);
    });

    it("doesn't drop for a keyframe wait (the server's switch up)", () => {
        const h = new ShareLayerHold();
        for (let t = 1000; t <= 5000; t += 1000)
            expect(h.sample(keyframeWait, t)).toBeNull();
        expect(h.current()).toBe("high");
    });

    it("never probes back up: no visible freeze from a failed probe", () => {
        const h = new ShareLayerHold();
        h.sample(bad, 1000);
        h.sample(bad, 2000);
        h.sample(bad, 3000);
        for (let t = 4000; t < 3_600_000; t += 1000)
            expect(h.sample(ok, t)).toBeNull();
        expect(h.current()).toBe("low");
    });
});

describe("ShareLayerHold seeded start", () => {
    it("starts on a seeded low layer and reports it as held from the start", () => {
        const h = new ShareLayerHold("low", 5000);
        expect(h.holdingLow()).toBe(true);
        expect(h.heldLowFor(9000)).toBe(4000);
        expect(h.sample(ok, 6000)).toBeNull();
        expect(h.current()).toBe("low");
    });
});

describe("ShareLayerMemory", () => {
    it("recalls the layer last remembered for a share, without forgetting it", () => {
        const m = new ShareLayerMemory();
        m.remember("a\0screen", "low", 0);
        expect(m.recall("a\0screen", 1)).toBe("low");
        expect(m.recall("a\0screen", 2)).toBe("low");
    });

    it("keeps the latest layer per share", () => {
        const m = new ShareLayerMemory();
        m.remember("a\0screen", "low", 0);
        m.remember("a\0screen", "high", 1);
        expect(m.recall("a\0screen", 2)).toBe("high");
        expect(m.recall("b\0screen", 2)).toBeNull();
    });

    it("expires after the memory window", () => {
        const m = new ShareLayerMemory();
        m.remember("a\0screen", "low", 0);
        expect(m.recall("a\0screen", SHARE_LAYER_MEMORY_MS + 1)).toBeNull();
    });

    it("stays bounded, dropping the oldest", () => {
        const m = new ShareLayerMemory();
        for (let i = 0; i < 40; i++) m.remember(`k${i}`, "low", 0);
        expect(m.recall("k0", 1)).toBeNull();
        expect(m.recall("k39", 1)).toBe("low");
    });

    it("forgets a remembered layer when cleared explicitly", () => {
        const m = new ShareLayerMemory();
        m.remember("a\0screen", "low", 0);
        expect(m.recall("a\0screen", 1)).toBe("low");
        m.forget("a\0screen");
        expect(m.recall("a\0screen", 1)).toBeNull();
    });
});
