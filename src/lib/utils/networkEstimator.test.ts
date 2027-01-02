import { beforeEach, describe, expect, it } from "vitest";
import {
    hlsStartBandwidth,
    NetworkEstimator,
    type NetworkEstimate,
} from "./networkEstimator";

const CDN = "https://cdn.example";
const MINUTE = 60_000;

let net: NetworkEstimator;
beforeEach(() => {
    net = new NetworkEstimator();
});

/** A finished download whose first byte took 100 ms unless said. */
function down(
    url: string,
    bytes: number,
    bodyMs: number,
    firstByteMs = 100,
    now = 0,
) {
    net.record(url, "down", { bytes, bodyMs, firstByteMs }, now);
}

const estimate = (now = 0) => net.get(`${CDN}/any`, "down", now);

describe("NetworkEstimator", () => {
    it("follows a falling rate quickly", () => {
        down(`${CDN}/a`, 1_000_000, 1000);
        expect(estimate()).toMatchObject({ bps: 8_000_000, firstByteMs: 100 });
        expect(estimate()!.confidence).toBeCloseTo(1 / 3);
        down(`${CDN}/b`, 250_000, 1000);
        expect(estimate()!.bps).toBe(5_000_000);
    });

    it("follows a rising rate slowly", () => {
        down(`${CDN}/a`, 250_000, 1000);
        down(`${CDN}/b`, 1_000_000, 1000);
        expect(estimate()!.bps).toBeCloseTo(3_200_000);
    });

    it("averages the time to the first byte", () => {
        down(`${CDN}/a`, 1_000_000, 1000, 100);
        down(`${CDN}/b`, 1_000_000, 1000, 200);
        expect(estimate()!.firstByteMs).toBeCloseTo(130);
    });

    it("ignores an answer from the browser cache", () => {
        down(`${CDN}/a`, 1_000_000, 1000, 2);
        expect(estimate()).toBeNull();
    });

    it("ignores a resource it has seen, whatever its query", () => {
        down(`${CDN}/a?session_id=1`, 1_000_000, 1000);
        down(`${CDN}/a?session_id=2`, 1_000_000, 2, 150);
        expect(estimate()).toMatchObject({ bps: 8_000_000, firstByteMs: 100 });
        expect(estimate()!.confidence).toBeCloseTo(1 / 3);
    });

    it("counts two byte ranges of one file", () => {
        down(`${CDN}/a#0`, 1_000_000, 1000);
        down(`${CDN}/a#1000`, 1_000_000, 1000);
        expect(estimate()!.confidence).toBeCloseTo(2 / 3);
    });

    it("forgets the oldest resource past 500", () => {
        for (let i = 0; i <= 500; i++) down(`${CDN}/${i}`, 10_000, 1);
        down(`${CDN}/500`, 1_000_000, 1000);
        expect(estimate()!.bps).toBeNull();
        down(`${CDN}/0`, 1_000_000, 1000);
        expect(estimate()!.bps).toBe(8_000_000);
    });

    it("takes only the latency from a small body", () => {
        down(`${CDN}/a`, 10_000, 1);
        expect(estimate()).toMatchObject({ bps: null, firstByteMs: 100 });
    });

    it("keeps the rate within its bounds", () => {
        down(`${CDN}/a`, 5_000_000, 1);
        expect(estimate()!.bps).toBe(50_000_000);
        net.reset();
        down(`${CDN}/a`, 70_000, 60_000);
        expect(estimate()!.bps).toBe(100_000);
    });

    it("loses confidence with age and then expires", () => {
        for (const p of ["a", "b", "c"]) down(`${CDN}/${p}`, 1_000_000, 1000);
        expect(estimate()!.confidence).toBe(1);
        const later = estimate(5 * MINUTE)!;
        expect(later.confidence).toBeCloseTo(0.5);
        expect(later.ageMs).toBe(5 * MINUTE);
        expect(estimate(31 * MINUTE)).toBeNull();
    });

    it("keeps origins and directions apart, and resets them all", () => {
        down(`${CDN}/a`, 1_000_000, 1000);
        net.record(
            `${CDN}/up`,
            "up",
            { bytes: 250_000, bodyMs: 1000, firstByteMs: 100 },
            0,
        );
        expect(net.get("https://other.example/a", "down", 0)).toBeNull();
        expect(estimate()!.bps).toBe(8_000_000);
        expect(net.get(CDN, "up", 0)!.bps).toBe(2_000_000);
        net.reset();
        expect(estimate()).toBeNull();
        expect(net.get(CDN, "up", 0)).toBeNull();
        // A reset also forgets what was loaded.
        down(`${CDN}/a`, 1_000_000, 1000);
        expect(estimate()!.bps).toBe(8_000_000);
    });

    it("ignores an invalid URL or number", () => {
        down("not a url", 1_000_000, 1000);
        down(`${CDN}/a`, Number.NaN, 1000);
        down(`${CDN}/a`, 1_000_000, -1);
        down(`${CDN}/a`, 1_000_000, 1000, Number.POSITIVE_INFINITY);
        expect(estimate()).toBeNull();
        expect(net.get("not a url", "down", 0)).toBeNull();
        // None of these marks the resource as loaded.
        down(`${CDN}/a`, 1_000_000, 1000);
        expect(estimate()!.bps).toBe(8_000_000);
    });
});

describe("hlsStartBandwidth", () => {
    const at = (bps: number | null, confidence: number): NetworkEstimate => ({
        bps,
        confidence,
        firstByteMs: 100,
        ageMs: 0,
    });

    it("assumes 2 Mbps without a measured rate", () => {
        expect(hlsStartBandwidth(null)).toBe(2_000_000);
        expect(hlsStartBandwidth(at(null, 0))).toBe(2_000_000);
    });

    it("goes above the default only as far as it is sure", () => {
        expect(hlsStartBandwidth(at(8_000_000, 1))).toBe(8_000_000);
        expect(hlsStartBandwidth(at(8_000_000, 1 / 3))).toBeCloseTo(4_000_000);
    });

    it("believes a slow rate at once", () => {
        expect(hlsStartBandwidth(at(1_000_000, 0.1))).toBe(1_000_000);
    });
});
