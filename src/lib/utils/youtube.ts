// Pure YouTube link helpers: no SDK, no DOM. LinkPreview.svelte builds its
// player and title from these.
import { decodeEntities, parseOpenGraph } from "./bundledPreview";

export interface YoutubeLink {
    id: string;
    /** seconds, 0 if none */
    start: number;
    short: boolean;
}

export interface YoutubeOembedMeta {
    title: string;
    author: string | null;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const WATCH_HOSTS = new Set([
    "youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtube-nocookie.com",
]);
// Path kinds whose video id is the segment right after them.
const ID_PATH_KINDS = new Set(["shorts", "live", "embed", "v"]);

/**
 * Parses a `t` / `start` value: plain seconds ("90"), or "90s", "2m", "1h2m3s".
 * Anything else is 0.
 */
export function parseStartTime(raw: string | null): number {
    if (!raw) return 0;
    const s = raw.trim().toLowerCase();
    if (/^\d+$/.test(s)) return Number(s);
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(s);
    if (!m || (m[1] === undefined && m[2] === undefined && m[3] === undefined))
        return 0;
    return (
        Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)
    );
}

/** The video id, start offset and shortness of a YouTube URL, or null. */
export function parseYoutubeUrl(raw: string): YoutubeLink | null {
    let u: URL;
    try {
        u = new URL(raw.trim());
    } catch {
        return null;
    }
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const segments = u.pathname.split("/").filter((s) => s !== "");

    let id: string | null = null;
    let short = false;
    if (host === "youtu.be") {
        id = segments[0] ?? null;
    } else if (WATCH_HOSTS.has(host)) {
        const first = segments[0];
        if (first === "watch") {
            id = u.searchParams.get("v");
        } else if (first !== undefined && ID_PATH_KINDS.has(first)) {
            id = segments[1] ?? null;
            short = first === "shorts";
        }
    } else {
        return null;
    }
    if (!id || !VIDEO_ID.test(id)) return null;

    const start =
        parseStartTime(u.searchParams.get("t")) ||
        parseStartTime(u.searchParams.get("start"));
    return { id, start, short };
}

export function youtubeWatchUrl(id: string): string {
    return `https://www.youtube.com/watch?v=${id}`;
}

export function youtubeOembedUrl(watchUrl: string): string {
    return `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`;
}

/** Title and channel name from a YouTube oEmbed response, or null if unusable. */
export function parseOembedTitle(json: unknown): YoutubeOembedMeta | null {
    if (!json || typeof json !== "object") return null;
    const o = json as { title?: unknown; author_name?: unknown };
    if (typeof o.title !== "string") return null;
    const title = o.title.trim();
    if (!title) return null;
    const author =
        typeof o.author_name === "string" && o.author_name.trim()
            ? o.author_name.trim()
            : null;
    return { title, author };
}

const GENERIC_YOUTUBE_TITLES = new Set([
    "youtube",
    "before you continue to youtube",
]);

/** Cleans a YouTube title from HTML/OpenGraph/homeserver previews, or returns null if generic/empty. */
export function cleanYoutubeTitle(
    raw: string | null | undefined,
): string | null {
    if (typeof raw !== "string") return null;
    const collapsed = raw.replace(/\s+/g, " ").trim();
    const cleaned = collapsed.replace(/(?:^|\s+)-\s+youtube$/i, "").trim();
    if (!cleaned || GENERIC_YOUTUBE_TITLES.has(cleaned.toLowerCase())) {
        return null;
    }
    return cleaned;
}

/** Builds a YoutubeOembedMeta from a raw title and optional channel name, or null if unusable. */
export function youtubeMetaFromTitle(
    title: string | null | undefined,
    author?: string | null,
): YoutubeOembedMeta | null {
    const cleaned = cleanYoutubeTitle(title);
    if (!cleaned) return null;
    const cleanAuthor =
        typeof author === "string" && author.trim() ? author.trim() : null;
    return { title: cleaned, author: cleanAuthor };
}

/** Extracts title and channel name from a YouTube watch page HTML document, or null if unusable. */
export function parseYoutubeHtmlMeta(html: string): YoutubeOembedMeta | null {
    if (!html) return null;
    const og = parseOpenGraph(html, "https://www.youtube.com/");
    const title = cleanYoutubeTitle(og.title);
    if (!title) return null;

    const headEnd = html.search(/<\/head\s*>|<body[\s>]/i);
    const head = headEnd > 0 ? html.slice(0, headEnd) : html.slice(0, 200000);
    let author: string | null = null;
    const authorSpan =
        /<span\b[^>]*\bitemprop\s*=\s*(?:"author"|'author'|\bauthor\b)[^>]*>([\s\S]{0,600}?)<\/span>/i.exec(
            head,
        );
    if (authorSpan) {
        const nameTag =
            /<(?:link|meta)\b[^>]*\bitemprop\s*=\s*(?:"name"|'name'|\bname\b)[^>]*>/i.exec(
                authorSpan[1],
            );
        if (nameTag) {
            const contentMatch =
                /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(
                    nameTag[0],
                );
            const rawAuthor = contentMatch
                ? (contentMatch[1] ?? contentMatch[2] ?? contentMatch[3])
                : undefined;
            if (rawAuthor !== undefined) {
                const decoded = decodeEntities(rawAuthor).trim();
                if (decoded) author = decoded;
            }
        }
    }

    return { title, author };
}
