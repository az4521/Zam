import { describe, it, expect } from "vitest";
import { micNeedsRecovery, MIC_RECOVERY_DELAYS_MS } from "./micRecovery";

const healthy = {
    wantSending: true,
    lkMuted: false,
    readyState: "live",
    trackMuted: false,
    visible: true,
};

describe("micNeedsRecovery", () => {
    it("is false for a healthy, wanted, visible mic", () => {
        expect(micNeedsRecovery(healthy)).toBe(false);
    });

    it("is true when LiveKit muted a mic the user wants on", () => {
        expect(micNeedsRecovery({ ...healthy, lkMuted: true })).toBe(true);
    });

    it("is true when the raw track has ended", () => {
        expect(micNeedsRecovery({ ...healthy, readyState: "ended" })).toBe(
            true,
        );
    });

    it("is true when the OS holds the raw track muted", () => {
        expect(micNeedsRecovery({ ...healthy, trackMuted: true })).toBe(true);
    });

    it("is false when the user muted on purpose, whatever the track is", () => {
        expect(
            micNeedsRecovery({
                ...healthy,
                wantSending: false,
                lkMuted: true,
                readyState: "ended",
                trackMuted: true,
            }),
        ).toBe(false);
    });

    it("is false while the page is in the background", () => {
        expect(
            micNeedsRecovery({
                ...healthy,
                visible: false,
                lkMuted: true,
            }),
        ).toBe(false);
    });

    it("ignores the push-to-talk gate: a live, unmuted track needs nothing", () => {
        // The gate is not an input here, so a shut gate on a live track
        // cannot ask for a recovery.
        expect(micNeedsRecovery(healthy)).toBe(false);
    });
});

describe("MIC_RECOVERY_DELAYS_MS", () => {
    it("starts with a delay that lets LiveKit's own visibility restart run first", () => {
        expect(MIC_RECOVERY_DELAYS_MS[0]).toBeGreaterThanOrEqual(1000);
    });

    it("backs off, each delay longer than the last", () => {
        for (let i = 1; i < MIC_RECOVERY_DELAYS_MS.length; i++)
            expect(MIC_RECOVERY_DELAYS_MS[i]).toBeGreaterThan(
                MIC_RECOVERY_DELAYS_MS[i - 1],
            );
    });
});
