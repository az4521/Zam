// Tenor GIF search for the picker: URL builders, response normalizer, paging.
//
// Google closed Tenor's API to other apps on 2026-06-30. It still answers
// tenor.com's own key and client name, which every visitor's browser is given,
// so those are used here. Google can change them at any time: the search then
// fails with the picker's ordinary error, and config.json `tenor_api_key: null`
// takes the tab away without a new build.

import { runtimeConfig } from "$lib/runtimeConfig";
import type { GifPage, GifResult } from "$lib/utils/klipy";

const TENOR_BASE = "https://tenor.googleapis.com/v2";
const TENOR_WEB_KEY = "AIzaSyCZt6SSh5VgVPzD9fhyzG1DprdPRhtoaR4";
// Any other name is refused with "Tenor API is discontinued".
const CLIENT_KEY = "tenor_web";
const PER_PAGE = 24;
const FORMATS = [
    "gif",
    "mediumgif",
    "tinygif",
    "mp4",
    "tinymp4",
    "gifpreview",
    "tinygifpreview",
];

/** Build-time key; defaults to tenor.com's own when unset. */
const BUILD_TENOR_API_KEY: string =
    import.meta.env.VITE_TENOR_API_KEY || TENOR_WEB_KEY;

/** The key in effect, or null when this deployment turned Tenor off. */
function tenorKey(): string | null {
    const configured = runtimeConfig().tenorApiKey;
    return configured === undefined ? BUILD_TENOR_API_KEY : configured;
}

export function tenorEnabled(): boolean {
    return tenorKey() !== null;
}

/** An empty query asks for what is featured. `pos` is the previous page's `next`. */
export function tenorUrl(key: string, query: string, pos = ""): string {
    const q = query.trim();
    const params = new URLSearchParams({
        key,
        client_key: CLIENT_KEY,
        limit: String(PER_PAGE),
        contentfilter: "medium",
        media_filter: FORMATS.join(","),
        ...(q ? { q } : {}),
        ...(pos ? { pos } : {}),
    });
    return `${TENOR_BASE}/${q ? "search" : "featured"}?${params}`;
}

interface Rendition {
    url: string;
    width: number;
    height: number;
}

/** The URL if it is https on one of Tenor's own hosts: these are remote values
 *  that go into <img>/<video> and into messages. */
function tenorUrlOrNull(value: unknown): string | null {
    if (typeof value !== "string") return null;
    try {
        const u = new URL(value);
        const own =
            u.hostname === "tenor.com" || /\.tenor\.com$/.test(u.hostname);
        return u.protocol === "https:" && own ? u.href : null;
    } catch {
        return null;
    }
}

const size = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;

function rendition(formats: unknown, names: string[]): Rendition | null {
    const all = (formats ?? {}) as Record<
        string,
        { url?: unknown; dims?: unknown } | undefined
    >;
    for (const name of names) {
        const url = tenorUrlOrNull(all[name]?.url);
        if (!url) continue;
        const dims = all[name]?.dims;
        const [w, h] = Array.isArray(dims) ? dims : [];
        return { url, width: size(w), height: size(h) };
    }
    return null;
}

export function normalizeTenorItems(json: unknown): {
    items: GifResult[];
    next: string;
} {
    const r = (json ?? {}) as { results?: unknown; next?: unknown };
    const items: GifResult[] = [];
    for (const it of Array.isArray(r.results) ? r.results : []) {
        const full = rendition(it?.media_formats, ["gif", "mediumgif"]);
        const small =
            rendition(it?.media_formats, ["tinygif", "mediumgif"]) ?? full;
        if (!full || !small) continue;
        const video = rendition(it.media_formats, ["tinymp4", "mp4"]);
        const poster = rendition(it.media_formats, [
            "tinygifpreview",
            "gifpreview",
        ]);
        const pageUrl = tenorUrlOrNull(it.itemurl);
        items.push({
            id: String(it.id ?? full.url),
            url: full.url,
            ...(pageUrl ? { pageUrl } : {}),
            previewUrl: small.url,
            ...(video ? { previewVideoUrl: video.url } : {}),
            ...(poster ? { previewPosterUrl: poster.url } : {}),
            width: full.width,
            height: full.height,
        });
    }
    return { items, next: typeof r.next === "string" ? r.next : "" };
}

// The picker asks for pages by number, Tenor hands out a cursor with each page.
// Only the newest query's cursors are kept.
let cursorQuery: string | null = null;
let cursors: string[] = [];

export async function fetchTenor(
    query: string,
    page: number,
): Promise<GifPage> {
    const key = tenorKey();
    if (!key) throw new Error("Tenor is turned off");
    const q = query.trim();
    if (page <= 1) {
        cursorQuery = q;
        cursors = [];
    }
    const pos = page <= 1 ? "" : cursorQuery === q ? cursors[page] : undefined;
    // No cursor: there is no such page.
    if (pos === undefined) return { items: [], hasNext: false };
    const res = await fetch(tenorUrl(key, q, pos), {
        referrerPolicy: "no-referrer",
    });
    if (!res.ok) throw new Error(`Tenor ${res.status}`);
    const { items, next } = normalizeTenorItems(await res.json());
    const hasNext = !!next && items.length > 0;
    if (hasNext && cursorQuery === q) cursors[page + 1] = next;
    return { items, hasNext };
}
