import { describe, expect, it } from "vitest";
import { GIF_VIDEO_INFO_FLAGS, isGifVideoInfo } from "./gifVideo";

describe("isGifVideoInfo", () => {
    it("is true for fi.mau.gif or fi.mau.autoplay", () => {
        expect(isGifVideoInfo({ "fi.mau.gif": true })).toBe(true);
        expect(isGifVideoInfo({ "fi.mau.autoplay": true })).toBe(true);
    });

    it("is false for a plain video or a non-true flag", () => {
        expect(isGifVideoInfo({ mimetype: "video/mp4" })).toBe(false);
        expect(isGifVideoInfo({ "fi.mau.gif": "true" })).toBe(false);
    });

    it("is false for missing or non-object info", () => {
        expect(isGifVideoInfo(undefined)).toBe(false);
        expect(isGifVideoInfo(null)).toBe(false);
        expect(isGifVideoInfo("fi.mau.gif")).toBe(false);
    });

    it("the flags a sender writes are all recognised", () => {
        expect(Object.keys(GIF_VIDEO_INFO_FLAGS)).toHaveLength(5);
        expect(isGifVideoInfo(GIF_VIDEO_INFO_FLAGS)).toBe(true);
    });
});
