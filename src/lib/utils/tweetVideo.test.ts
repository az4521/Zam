import { describe, expect, it } from "vitest";
import { isHlsUrl, pickVideoSource } from "./tweetVideo";

const mp4 = "https://video.twimg.com/tweet_video/b.mp4";
const m3u8 = "https://video.twimg.com/amplify_video/1/pl/playlist.m3u8?tag=16";

describe("isHlsUrl", () => {
    it("recognises playlist URLs regardless of query or case", () => {
        expect(isHlsUrl(m3u8)).toBe(true);
        expect(isHlsUrl("https://video.twimg.com/a/PL.M3U8")).toBe(true);
    });

    it("does not match mp4s or unparseable input", () => {
        expect(isHlsUrl(mp4)).toBe(false);
        expect(isHlsUrl("https://example.com/m3u8/clip.mp4")).toBe(false);
        expect(isHlsUrl("not a url")).toBe(false);
    });
});

describe("pickVideoSource", () => {
    const formats = [
        { container: "m3u8" as const, url: m3u8 },
        {
            container: "mp4" as const,
            url: "https://video.twimg.com/low.mp4",
            bitrate: 320000,
        },
        {
            container: "mp4" as const,
            url: "https://video.twimg.com/high.mp4",
            bitrate: 2176000,
        },
    ];

    it("plays the mp4 when no HLS is listed", () => {
        expect(pickVideoSource({ kind: "video", url: mp4 })).toEqual({
            kind: "mp4",
            url: mp4,
        });
    });

    it("prefers listed HLS, falling back to the top-level mp4", () => {
        expect(pickVideoSource({ kind: "video", url: mp4, formats })).toEqual({
            kind: "hls",
            url: m3u8,
            fallback: mp4,
        });
    });

    it("falls back to the best mp4 when the top-level url is HLS", () => {
        expect(pickVideoSource({ kind: "video", url: m3u8, formats })).toEqual({
            kind: "hls",
            url: m3u8,
            fallback: "https://video.twimg.com/high.mp4",
        });
    });

    it("has no fallback when there is no mp4", () => {
        expect(pickVideoSource({ kind: "video", url: m3u8 })).toEqual({
            kind: "hls",
            url: m3u8,
            fallback: null,
        });
    });

    it("keeps GIFs as mp4", () => {
        expect(pickVideoSource({ kind: "gif", url: mp4, formats })).toEqual({
            kind: "mp4",
            url: mp4,
        });
        expect(pickVideoSource({ kind: "gif", url: m3u8, formats })).toEqual({
            kind: "mp4",
            url: "https://video.twimg.com/high.mp4",
        });
    });
});
