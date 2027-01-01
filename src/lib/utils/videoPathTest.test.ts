import { describe, expect, it } from "vitest";
import {
    TEST_CLIPS,
    clipPassed,
    describeResult,
    judgeBars,
} from "./videoPathTest";

describe("judgeBars", () => {
    it("accepts red, green and blue in any shade", () => {
        expect(
            judgeBars([
                [250, 10, 5],
                [90, 220, 100],
                [20, 30, 160],
            ]),
        ).toBe("ok");
    });

    it("tells black from wrong colours", () => {
        expect(
            judgeBars([
                [0, 0, 0],
                [2, 1, 0],
                [0, 0, 16],
            ]),
        ).toBe("black");
        // Red and blue swapped, all grey, all green.
        expect(
            judgeBars([
                [0, 0, 255],
                [0, 255, 0],
                [255, 0, 0],
            ]),
        ).toBe("wrong");
        expect(
            judgeBars([
                [128, 128, 128],
                [128, 128, 128],
                [128, 128, 128],
            ]),
        ).toBe("wrong");
        expect(
            judgeBars([
                [0, 135, 0],
                [0, 135, 0],
                [0, 135, 0],
            ]),
        ).toBe("wrong");
    });
});

it("fails a clip that stops part way with a good picture", () => {
    const clip = TEST_CLIPS[1];
    const good = {
        error: null,
        picture: "ok" as const,
        bars: [],
        frames: 90,
        dropped: 0,
    };
    expect(clipPassed(clip, good)).toBe(true);
    expect(clipPassed(clip, { ...good, frames: 32 })).toBe(false);
    expect(describeResult(clip, { ...good, frames: 32, error: "x" })).toBe(
        "FAILED; 32 frames, 0 dropped; picture ok; x",
    );
});
