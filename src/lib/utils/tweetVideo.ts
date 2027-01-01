// Which stream a tweet video plays. FxTwitter lists each video's encodings
// in `formats`; the top-level `url` is normally the largest mp4, or an HLS
// playlist (m3u8) for a video that was only transcoded to HLS.
//
// Policy: HLS wins whenever it is listed, because it adapts to the
// connection. The top mp4 is a fixed ~10 Mbps at 1080p and stalls on
// anything slower. The best mp4 rides along as the fallback for an engine or
// network where HLS fails. GIFs are short silent loops and stay mp4.

import type { TweetMedia } from "./tweetEmbed";

export type VideoSource =
    | { kind: "mp4"; url: string }
    | { kind: "hls"; url: string; fallback: string | null };

/** True for an HLS playlist URL (the path ends in .m3u8, query ignored). */
export function isHlsUrl(url: string): boolean {
    try {
        return new URL(url).pathname.toLowerCase().endsWith(".m3u8");
    } catch {
        return false;
    }
}

/** The progressive mp4 for an item, never an HLS playlist; null when there is none. */
export function bestMp4(
    item: Pick<TweetMedia, "url" | "formats">,
): string | null {
    if (!isHlsUrl(item.url)) return item.url;
    const mp4 = (item.formats ?? [])
        .filter((f) => f.container === "mp4")
        .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0];
    return mp4?.url ?? null;
}

/** The stream to play for a video or GIF media item. */
export function pickVideoSource(
    item: Pick<TweetMedia, "kind" | "url" | "formats">,
): VideoSource {
    const mp4 = bestMp4(item);
    if (item.kind === "gif" && mp4) return { kind: "mp4", url: mp4 };
    const hls = isHlsUrl(item.url)
        ? item.url
        : item.formats?.find((f) => f.container === "m3u8")?.url;
    if (hls) return { kind: "hls", url: hls, fallback: mp4 };
    return { kind: "mp4", url: item.url };
}
