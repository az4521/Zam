import { beforeEach, describe, expect, it } from "vitest";
import {
    nextPlaybackSpeed,
    readPlaybackSpeed,
    setPlaybackSpeed,
    voicePlayback,
} from "./playbackSpeed.svelte";

describe("playback speed", () => {
    beforeEach(() => localStorage.clear());

    it("cycles 1, 1.5, 2 and back", () => {
        expect(nextPlaybackSpeed(1)).toBe(1.5);
        expect(nextPlaybackSpeed(1.5)).toBe(2);
        expect(nextPlaybackSpeed(2)).toBe(1);
        expect(nextPlaybackSpeed(7)).toBe(1);
    });

    it("remembers the speed and ignores a bad saved value", () => {
        expect(readPlaybackSpeed()).toBe(1);
        setPlaybackSpeed(1.5);
        expect(voicePlayback.speed).toBe(1.5);
        expect(readPlaybackSpeed()).toBe(1.5);
        localStorage.setItem("settings:voicePlaybackSpeed", "0");
        expect(readPlaybackSpeed()).toBe(1);
    });
});
