import { describe, it, expect } from "vitest";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { createRequire } from "module";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { parseSinkInputs, groupPulseApps, wantedInputs, PcmMixer } = require(
    join(__dirname, "../../../electron/pulseAudio.cjs"),
);

const self = {
    pids: new Set([2, 7]),
    names: new Set(["Zam"]),
    binary: "zam",
};
const LIST = `Sink Input #12
\tDriver: protocol-native.c
\tOwner Module: 9
\tCorked: no
\tVolume: front-left: 65536 / 100% / 0.00 dB
\tProperties:
\t\tmedia.name = "A \\"quoted\\" video"
\t\tapplication.name = "Waterfox"
\t\tapplication.process.id = "2"
\t\tapplication.process.binary = "waterfox"

Sink Input #13
\tDriver: protocol-native.c
\tProperties:
\t\tapplication.name = "Zam"
\t\tapplication.process.id = "2"
\t\tapplication.process.binary = "zam"

Sink Input #14
\tDriver: module-loopback.c
\tProperties:
\t\tmedia.name = "Loopback from Microphone"

Sink Input #15
\tDriver: protocol-native.c
\tProperties:
\t\tapplication.process.binary = "game.x86_64"
`;

describe("parseSinkInputs", () => {
    it("reads each stream's index, driver and properties", () => {
        const inputs = parseSinkInputs(LIST);
        expect(inputs.map((i: { index: number }) => i.index)).toEqual([
            12, 13, 14, 15,
        ]);
        expect(inputs[0].props["media.name"]).toBe('A "quoted" video');
        expect(inputs[2].driver).toBe("module-loopback.c");
    });
    it("gives nothing for empty output", () => {
        expect(parseSinkInputs("")).toEqual([]);
        expect(parseSinkInputs(undefined)).toEqual([]);
    });
});

describe("choosing streams", () => {
    const inputs = parseSinkInputs(LIST);
    it("lists apps, but not Zam or loopbacks", () => {
        expect(
            groupPulseApps(inputs, self).map((a: { name: string }) => a.name),
        ).toEqual(["game.x86_64", "Waterfox"]);
    });
    it("takes everything but Zam, even with an equal pid", () => {
        expect(wantedInputs(inputs, { app: null }, self)).toEqual([12, 15]);
    });
    it("takes only the picked app", () => {
        const [game] = groupPulseApps(inputs, self);
        expect(wantedInputs(inputs, game.target, self)).toEqual([15]);
    });
});

describe("PcmMixer", () => {
    const bytes = (frames: number, value: number) =>
        Buffer.from(new Float32Array(frames * 2).fill(value).buffer);

    it("adds streams up, and keeps within full scale", () => {
        const m = new PcmMixer();
        m.add(1);
        m.add(2);
        m.push(1, bytes(2000, 0.25));
        m.push(2, bytes(2000, 0.5));
        expect([...m.pull(4)]).toEqual(new Array(8).fill(0.75));
        m.add(3);
        m.push(3, bytes(2000, 0.75));
        expect(m.pull(4)[0]).toBe(1);
    });
    it("waits for a little audio first, and again after running dry", () => {
        const m = new PcmMixer();
        m.add(1);
        m.push(1, bytes(480, 0.5));
        expect(m.pull(480)[0]).toBe(0);
        m.push(1, bytes(960, 0.5));
        expect(m.pull(1440)[2879]).toBe(0.5);
        expect(m.pull(10)[0]).toBe(0);
        m.push(1, bytes(480, 0.5));
        expect(m.pull(480)[0]).toBe(0);
    });
    it("joins frames split between chunks", () => {
        const m = new PcmMixer();
        m.add(1);
        const all = bytes(1500, 0.5);
        m.push(1, all.subarray(0, 4001));
        m.push(1, all.subarray(4001));
        const out = m.pull(1500);
        expect(out.every((v: number) => v === 0.5)).toBe(true);
    });
    it("cuts a backlog short instead of falling behind", () => {
        const m = new PcmMixer();
        m.add(1);
        for (let i = 0; i < 20; i++) m.push(1, bytes(960, 0.5));
        expect(m.sources.get(1).frames).toBeLessThanOrEqual(7200);
    });
    it("ignores audio of a stream that is gone", () => {
        const m = new PcmMixer();
        m.add(1);
        m.remove(1);
        m.push(1, bytes(2000, 0.5));
        expect(m.pull(4)[0]).toBe(0);
    });
});
