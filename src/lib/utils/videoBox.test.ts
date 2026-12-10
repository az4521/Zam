import { describe, it, expect } from "vitest";
import {
    DEFAULT_VIDEO_ASPECT,
    videoBoxAspect,
    videoBoxStyle,
} from "./videoBox";

describe("videoBoxAspect", () => {
    it("uses the decoded size over the sender's info when they disagree", () => {
        // A phone clip whose info describes the coded landscape frame but is
        // shown portrait: the decoded 9:16 is what the box must match.
        expect(videoBoxAspect({ width: 1080, height: 1920 }, 1920, 1080)).toBe(
            "1080 / 1920",
        );
    });

    it("uses the sender's info when nothing has been decoded yet", () => {
        expect(videoBoxAspect(null, 1280, 720)).toBe("1280 / 720");
        expect(videoBoxAspect(undefined, "640", "480")).toBe("640 / 480");
    });

    it("falls back to 16:9 when neither measured nor info is usable", () => {
        expect(videoBoxAspect(null, undefined, undefined)).toBe(
            DEFAULT_VIDEO_ASPECT,
        );
        expect(videoBoxAspect(null, 1920, undefined)).toBe(
            DEFAULT_VIDEO_ASPECT,
        );
    });

    it("ignores a zero or malformed measurement and uses info", () => {
        expect(videoBoxAspect({ width: 0, height: 0 }, 800, 600)).toBe(
            "800 / 600",
        );
        expect(videoBoxAspect({ width: NaN, height: 720 }, 800, 600)).toBe(
            "800 / 600",
        );
    });

    it("never lets hostile info values through unchecked", () => {
        const aspect = videoBoxAspect(
            null,
            "1px;background:url(https://tracker/x)",
            "9",
        );
        expect(aspect).toBe(DEFAULT_VIDEO_ASPECT);
    });

    it("clamps an extreme decoded size to 1:30", () => {
        expect(videoBoxAspect({ width: 1, height: 10000 }, 1920, 1080)).toBe(
            "1 / 30",
        );
    });

    it("clamps an extreme sender info size to 30:1", () => {
        expect(videoBoxAspect(null, 10000, 1)).toBe("30 / 1");
    });

    it("leaves exactly 30:1 and 1:30 unchanged", () => {
        expect(videoBoxAspect(null, 30, 1)).toBe("30 / 1");
        expect(
            videoBoxAspect({ width: 1, height: 30 }, undefined, undefined),
        ).toBe("1 / 30");
    });

    it("leaves a normal 1920x1080 video unchanged", () => {
        expect(videoBoxAspect(null, 1920, 1080)).toBe("1920 / 1080");
    });
});

describe("videoBoxStyle", () => {
    it("keeps the ratio under the column and height caps", () => {
        const style = videoBoxStyle("9 / 16");
        expect(style).toContain("aspect-ratio: 9 / 16;");
        expect(style).toContain(
            "width: min(100%, 32rem, calc(24rem * 9 / 16));",
        );
        expect(style).toContain("max-height: 24rem;");
    });

    it("draws a malformed aspect as the default instead of raw text", () => {
        const style = videoBoxStyle("1px;background:red");
        expect(style).toBe(videoBoxStyle(DEFAULT_VIDEO_ASPECT));
        expect(style).not.toContain("background");
    });

    it("clamps an aspect beyond the limit", () => {
        const style = videoBoxStyle("1 / 1000");
        expect(style).toContain("aspect-ratio: 1 / 30;");
        expect(style).toContain(
            "width: min(100%, 32rem, calc(24rem * 1 / 30));",
        );
    });
});
