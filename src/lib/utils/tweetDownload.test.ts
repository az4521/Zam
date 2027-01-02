import { describe, expect, it } from "vitest";
import {
    tweetMediaDownloadUrl,
    tweetMediaFileName,
    tweetStatusId,
} from "./tweetDownload";

const m3u8 = "https://video.twimg.com/amplify_video/1/pl/playlist.m3u8?tag=16";
const mp4 = "https://video.twimg.com/amplify_video/1/vid/720x1280/a.mp4";
const hiMp4 = "https://video.twimg.com/amplify_video/1/vid/1080x1920/b.mp4";

describe("tweetMediaDownloadUrl", () => {
    it("saves a photo as its original", () => {
        const url = "https://pbs.twimg.com/media/abc.jpg?name=orig";
        expect(tweetMediaDownloadUrl({ kind: "photo", url })).toBe(url);
    });

    it("saves an mp4 video as is", () => {
        expect(tweetMediaDownloadUrl({ kind: "video", url: mp4 })).toBe(mp4);
    });

    it("never returns the playlist, and takes the highest-bitrate mp4", () => {
        const formats = [
            { container: "m3u8" as const, url: m3u8 },
            { container: "mp4" as const, url: mp4, bitrate: 800000 },
            { container: "mp4" as const, url: hiMp4, bitrate: 9000000 },
        ];
        expect(
            tweetMediaDownloadUrl({ kind: "video", url: m3u8, formats }),
        ).toBe(hiMp4);
    });

    it("returns null for an HLS-only video", () => {
        const formats = [{ container: "m3u8" as const, url: m3u8 }];
        expect(
            tweetMediaDownloadUrl({ kind: "video", url: m3u8, formats }),
        ).toBeNull();
        expect(tweetMediaDownloadUrl({ kind: "video", url: m3u8 })).toBeNull();
    });

    it("saves a GIF as its mp4", () => {
        expect(tweetMediaDownloadUrl({ kind: "gif", url: mp4 })).toBe(mp4);
    });
});

describe("tweetStatusId", () => {
    it("reads the id from a post link", () => {
        expect(
            tweetStatusId("https://x.com/someone/status/1234567890123456789"),
        ).toBe("1234567890123456789");
        expect(tweetStatusId("https://x.com/someone")).toBe("tweet");
        expect(
            tweetStatusId(
                "https://bsky.app/profile/bsky.app/post/3n2m24be4e223",
            ),
        ).toBe("3n2m24be4e223");
    });
});

describe("tweetMediaFileName", () => {
    const base = { handle: "someone", statusId: "42", index: 1 };

    it("names the file handle, status and position", () => {
        expect(
            tweetMediaFileName({
                ...base,
                index: 3,
                kind: "photo",
                url: "https://pbs.twimg.com/media/abc.png",
            }),
        ).toBe("someone_42_3.png");
    });

    it("keeps the letters of a Bluesky post's id", () => {
        expect(
            tweetMediaFileName({
                handle: "bsky.app",
                statusId: "3n2m24be4e223",
                index: 1,
                kind: "photo",
                url: "https://cdn.bsky.app/img/feed_fullsize/plain/did:plc:a/b",
            }),
        ).toBe("bskyapp_3n2m24be4e223_1.jpg");
    });

    it("takes the extension from a format query", () => {
        expect(
            tweetMediaFileName({
                ...base,
                kind: "photo",
                url: "https://pbs.twimg.com/media/abc?format=webp&name=orig",
            }),
        ).toBe("someone_42_1.webp");
    });

    it("maps jpeg to jpg", () => {
        expect(
            tweetMediaFileName({
                ...base,
                kind: "photo",
                url: "https://pbs.twimg.com/media/abc.JPEG",
            }),
        ).toBe("someone_42_1.jpg");
    });

    it("falls back to the kind's default extension", () => {
        expect(
            tweetMediaFileName({
                ...base,
                kind: "photo",
                url: "https://pbs.twimg.com/media/abc",
            }),
        ).toBe("someone_42_1.jpg");
        expect(tweetMediaFileName({ ...base, kind: "video", url: mp4 })).toBe(
            "someone_42_1.mp4",
        );
        expect(
            tweetMediaFileName({ ...base, kind: "gif", url: "not a url" }),
        ).toBe("someone_42_1.mp4");
    });

    it("keeps only safe characters in the handle and id", () => {
        expect(
            tweetMediaFileName({
                handle: "a/b..c",
                statusId: "-",
                index: 2,
                kind: "photo",
                url: "https://pbs.twimg.com/media/abc.jpg",
            }),
        ).toBe("abc_tweet_2.jpg");
    });
});
