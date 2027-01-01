import { describe, expect, it } from "vitest";
import {
    keyframeAtOrBefore,
    lastAtOrBefore,
    soundButtonAction,
} from "./webmMediaPlayer";

describe("lastAtOrBefore", () => {
    const items = [0, 100, 200, 300].map((timestampUs) => ({ timestampUs }));
    it("finds the item at or before the time", () => {
        expect(lastAtOrBefore(items, 0)).toBe(0);
        expect(lastAtOrBefore(items, 99)).toBe(0);
        expect(lastAtOrBefore(items, 100)).toBe(1);
        expect(lastAtOrBefore(items, 250)).toBe(2);
        expect(lastAtOrBefore(items, 9999)).toBe(3);
    });
    it("is 0 before the first item", () => {
        expect(lastAtOrBefore(items, -5)).toBe(0);
    });
});

describe("keyframeAtOrBefore", () => {
    const frames = [true, false, false, true, false].map((key) => ({ key }));
    it("walks back to the nearest keyframe", () => {
        expect(keyframeAtOrBefore(frames, 2)).toBe(0);
        expect(keyframeAtOrBefore(frames, 3)).toBe(3);
        expect(keyframeAtOrBefore(frames, 4)).toBe(3);
    });
    it("clamps an index past the end", () => {
        expect(keyframeAtOrBefore(frames, 99)).toBe(3);
    });
});

describe("soundButtonAction", () => {
    it("unlocks blocked audio instead of muting it", () => {
        expect(soundButtonAction({ audioBlocked: true, muted: false })).toBe(
            "unlock",
        );
        expect(soundButtonAction({ audioBlocked: true, muted: true })).toBe(
            "toggle",
        );
    });
    it("toggles mute when audio is not blocked", () => {
        expect(soundButtonAction({ audioBlocked: false, muted: false })).toBe(
            "toggle",
        );
        expect(soundButtonAction({ audioBlocked: false, muted: true })).toBe(
            "toggle",
        );
    });
});
