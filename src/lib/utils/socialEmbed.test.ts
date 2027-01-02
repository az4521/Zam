import { describe, expect, it } from "vitest";
import { parseSocialEmbed } from "./socialEmbed";

const player = (url: string) => parseSocialEmbed(url)?.playerUrl ?? null;

describe("parseSocialEmbed", () => {
    it("reads Instagram posts and reels", () => {
        const post = "https://www.instagram.com/p/Cabc_-12345/embed/";
        const reel = "https://www.instagram.com/reel/Cabc_-12345/embed/";
        expect(player("https://www.instagram.com/p/Cabc_-12345/?igsh=x")).toBe(
            post,
        );
        expect(player("https://instagram.com/someone/p/Cabc_-12345/")).toBe(
            post,
        );
        expect(player("https://www.instagram.com/tv/Cabc_-12345")).toBe(post);
        expect(player("https://instagram.com/reels/Cabc_-12345/")).toBe(reel);
        expect(player("https://instagr.am/someone/reel/Cabc_-12345")).toBe(
            reel,
        );
    });

    it("reads TikTok videos and picture posts", () => {
        const want =
            "https://www.tiktok.com/player/v1/7301234567890123456?autoplay=1";
        for (const kind of ["video", "photo"])
            expect(
                player(
                    `https://www.tiktok.com/@a.b/${kind}/7301234567890123456?lang=en`,
                ),
            ).toBe(want);
    });

    it("leaves everything else to the ordinary preview", () => {
        for (const url of [
            "https://www.instagram.com/someone/",
            "https://www.instagram.com/reels/",
            "https://www.instagram.com/stories/someone/123456789/",
            "https://www.instagram.com/p/a%2F..%2Fb/",
            "https://instagram.com.evil.example/p/Cabc_-12345/",
            "https://vm.tiktok.com/ZMabc123/",
            "https://www.tiktok.com/@a/video/not-a-number",
            "https://www.tiktok.com/@a",
            "javascript:alert(1)",
            "nonsense",
        ])
            expect(player(url), url).toBeNull();
    });
});
