// What a tweet's photo, GIF or video is saved as. A saved file is always a
// progressive one: an HLS playlist (m3u8) is for playback, never a download.

import type { TweetMedia } from "./tweetEmbed";
import { bestMp4 } from "./tweetVideo";

const FILE_EXTENSIONS = new Set([
    "jpg",
    "jpeg",
    "png",
    "gif",
    "webp",
    "mp4",
    "webm",
]);

/** The file to save for a media item, or null when it has none (HLS only). */
export function tweetMediaDownloadUrl(
    item: Pick<TweetMedia, "kind" | "url" | "formats">,
): string | null {
    if (item.kind === "photo") return item.url;
    return bestMp4(item);
}

/** The id in a post's link, on X or Bluesky, or "tweet" when the link has none. */
export function tweetStatusId(url: string): string {
    return (
        (/\/status\/(\d+)/.exec(url) ?? /\/post\/([^/?#]+)/.exec(url))?.[1] ??
        "tweet"
    );
}

/** `<handle>_<statusId>_<n>.<ext>`. The extension comes from the file's URL
 *  (its path, else a `format` query), else a default for the kind. */
export function tweetMediaFileName(opts: {
    handle: string;
    statusId: string;
    /** 1-based position of the item in its post. */
    index: number;
    kind: TweetMedia["kind"];
    /** The URL from `tweetMediaDownloadUrl`. */
    url: string;
}): string {
    const handle = opts.handle.replace(/[^A-Za-z0-9_]/g, "") || "tweet";
    const statusId = opts.statusId.replace(/[^A-Za-z0-9]/g, "") || "tweet";
    return `${handle}_${statusId}_${opts.index}.${extensionFor(opts.url, opts.kind)}`;
}

function extensionFor(url: string, kind: TweetMedia["kind"]): string {
    let ext: string | undefined;
    try {
        const u = new URL(url);
        const last = u.pathname.split("/").pop() ?? "";
        ext = /\.([a-z0-9]+)$/i.exec(last)?.[1]?.toLowerCase();
        if (!ext || !FILE_EXTENSIONS.has(ext)) {
            ext = u.searchParams.get("format")?.toLowerCase() ?? undefined;
        }
    } catch {
        ext = undefined;
    }
    if (ext && FILE_EXTENSIONS.has(ext)) return ext === "jpeg" ? "jpg" : ext;
    return kind === "photo" ? "jpg" : "mp4";
}
