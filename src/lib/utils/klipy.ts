// KLIPY GIF/Meme discovery — pure URL builders + response normalizer.
// The picker rides the app's existing URL-as-text rail (see LinkPreview.svelte),
// so this module produces plain media URLs and never touches matrix-js-sdk.
//
// CONFIRMED against the live KLIPY API:
//   - search query param name (`q`)
//   - paging params (`page`, `per_page`)
//   - the item.file.<size>.<format>.url rendition shape (field is `file`, singular)
//
// The app key defaults to KLIPY's public `web` key, so GIF search works with
// zero config; override it with VITE_KLIPY_API_KEY (build time) or config.json
// `klipy_api_key` (runtime) to use your own registered key (needed for
// memes/clips, which the public `web` key returns empty).

import { runtimeConfig } from "$lib/runtimeConfig";

export type GifKind = "gifs" | "memes";
export type GifTab = "gifs" | "favourites";
/** The site the GIFs tab searches. */
export type GifSite = "klipy" | "tenor";

export interface GifResult {
    id: string;
    url: string; // full-size media rendition (fallback when there is no slug)
    /** klipy.com page for the item: what gets sent, so the message carries a
     *  readable link (klipy.com/gifs/<slug>) instead of a static CDN path. */
    pageUrl?: string;
    previewUrl: string; // small still-or-animated image for favourites / fallback tile
    /** Small mp4 for the picker grid. Animated webp only starts playing once
     *  fully downloaded; video streams, so tiles animate almost immediately. */
    previewVideoUrl?: string;
    /** Still jpg of the grid tile: shown while its video has no decoder
     *  (scrolled away, waiting for a slot, or a Lightbox holds them). */
    previewPosterUrl?: string;
    /** KLIPY's tiny blurred JPEG of the item (`blur_preview`, a data URL):
     *  painted at once under the still while the real one loads. */
    blurPreviewUrl?: string;
    width: number;
    height: number;
}

export interface GifPage {
    items: GifResult[];
    hasNext: boolean;
}

const KLIPY_BASE = "https://api.klipy.com/api/v1";
const PER_PAGE = 24;

/** Build-time key; defaults to KLIPY's public `web` key when unset. */
const BUILD_KLIPY_API_KEY: string = import.meta.env.VITE_KLIPY_API_KEY || "web";

/** The key in effect: config.json `klipy_api_key`, else the build-time one. */
function klipyKey(): string {
    return runtimeConfig().klipyApiKey ?? BUILD_KLIPY_API_KEY;
}

export function trendingUrl(kind: GifKind, page: number): string {
    return `${KLIPY_BASE}/${klipyKey()}/${kind}/trending?page=${page}&per_page=${PER_PAGE}`;
}

export function searchUrl(kind: GifKind, query: string, page: number): string {
    const q = encodeURIComponent(query);
    return `${KLIPY_BASE}/${klipyKey()}/${kind}/search?q=${q}&page=${page}&per_page=${PER_PAGE}`;
}

type Rendition = { url?: string; width?: number; height?: number };
type Fmt = {
    gif?: Rendition;
    webp?: Rendition;
    mp4?: Rendition;
    webm?: Rendition;
    jpg?: Rendition;
};
interface KlipyItem {
    id?: string | number;
    slug?: string;
    file?: Record<string, Fmt | undefined>;
    blur_preview?: unknown;
}

// Inserted URL: full-size, gif-first — broadest compatibility on the
// URL-as-text rail and in other Matrix clients.
const FULL_SIZES = ["hd", "md", "sm", "xs"];
const FULL_FORMATS: (keyof Fmt)[] = ["gif", "webp", "mp4"];
// Grid thumbnail: a mid rendition, webp-first — crisp at tile size yet far
// lighter than the gif (KLIPY webp is ~1/7th the bytes) and still animated.
// Avoids the blurry upscaled `xs` thumbnails.
const PREVIEW_SIZES = ["md", "sm", "hd", "xs"];
const PREVIEW_FORMATS: (keyof Fmt)[] = ["webp", "gif", "mp4"];
// Grid video tile: mp4 is consistently the lightest rendition and, unlike
// animated webp, plays while it is still downloading.
const PREVIEW_VIDEO_SIZES = ["sm", "md", "xs", "hd"];
const PREVIEW_VIDEO_FORMATS: (keyof Fmt)[] = ["mp4"];
// Grid tile poster: a still, so a tile never sits blank before it plays.
const PREVIEW_POSTER_SIZES = ["sm", "md", "xs", "hd"];
const PREVIEW_POSTER_FORMATS: (keyof Fmt)[] = ["jpg"];

const SLUG_RE = /^[A-Za-z0-9_-]+$/;

/** Longest blur preview kept. KLIPY's are under 1 KB; the cap bounds what a
 *  third party can put into an <img src>. */
const MAX_BLUR_PREVIEW_LENGTH = 8192;
const BLUR_PREVIEW_RE =
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

/** KLIPY's `blur_preview` if it is a small inline image, else undefined. The
 *  value is remote content going into an image source, so only a data URL of
 *  a raster image with strict base64 is let through. */
export function safeBlurPreviewUrl(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    if (value.length > MAX_BLUR_PREVIEW_LENGTH) return undefined;
    return BLUR_PREVIEW_RE.test(value) ? value : undefined;
}

/** The klipy.com page for an item, e.g. https://klipy.com/gifs/nukes-true. */
export function klipyPageUrl(kind: GifKind, slug: string): string | undefined {
    return SLUG_RE.test(slug) ? `https://klipy.com/${kind}/${slug}` : undefined;
}

/** What the picker sends (and favourites by): the page link when known. */
export function gifSendUrl(r: Pick<GifResult, "url" | "pageUrl">): string {
    return r.pageUrl ?? r.url;
}

function pickRendition(
    file: Record<string, Fmt | undefined> | undefined,
    sizes: string[],
    formats: (keyof Fmt)[],
): Rendition | null {
    if (!file) return null;
    for (const size of sizes) {
        const fmt = file[size];
        if (!fmt) continue;
        for (const f of formats) {
            const r = fmt[f];
            if (r?.url) return r;
        }
    }
    return null;
}

export function normalizeKlipyItems(
    json: unknown,
    kind: GifKind = "gifs",
): GifPage {
    const data = (json as { data?: { data?: unknown; has_next?: unknown } })
        ?.data;
    const rawItems: KlipyItem[] = Array.isArray(data?.data)
        ? (data?.data as KlipyItem[])
        : [];
    const items: GifResult[] = [];
    for (const it of rawItems) {
        const full = pickRendition(it.file, FULL_SIZES, FULL_FORMATS);
        const small =
            pickRendition(it.file, PREVIEW_SIZES, PREVIEW_FORMATS) ?? full;
        if (!full?.url || !small?.url) continue;
        const video = pickRendition(
            it.file,
            PREVIEW_VIDEO_SIZES,
            PREVIEW_VIDEO_FORMATS,
        );
        const poster = pickRendition(
            it.file,
            PREVIEW_POSTER_SIZES,
            PREVIEW_POSTER_FORMATS,
        );
        const blur = safeBlurPreviewUrl(it.blur_preview);
        const pageUrl =
            typeof it.slug === "string"
                ? klipyPageUrl(kind, it.slug)
                : undefined;
        items.push({
            id: String(it.id ?? it.slug ?? full.url),
            url: full.url,
            ...(pageUrl ? { pageUrl } : {}),
            previewUrl: small.url,
            ...(video?.url ? { previewVideoUrl: video.url } : {}),
            ...(poster?.url ? { previewPosterUrl: poster.url } : {}),
            ...(blur ? { blurPreviewUrl: blur } : {}),
            width: full.width ?? 0,
            height: full.height ?? 0,
        });
    }
    return { items, hasNext: Boolean(data?.has_next) };
}

export async function fetchKlipy(
    url: string,
    kind: GifKind = "gifs",
): Promise<GifPage> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`KLIPY ${res.status}`);
    return normalizeKlipyItems(await res.json(), kind);
}

/** Field names match UrlPreview so a resolved embed renders as a preview. */
export interface KlipyEmbed {
    videoUrl?: string;
    videoThumbnailUrl?: string;
    videoWidth?: number;
    videoHeight?: number;
    imageUrl?: string;
    imageWidth?: number;
    imageHeight?: number;
}

const KLIPY_PAGE_RE = /^\/(gifs|memes)\/([A-Za-z0-9_-]+)\/?$/;

function parseUrl(url: string | null | undefined): URL | null {
    if (!url) return null;
    try {
        return new URL(url);
    } catch {
        return null;
    }
}

function klipyPage(url: string): { kind: GifKind; slug: string } | null {
    const u = parseUrl(url);
    if (!u || u.hostname.replace(/^www\./, "") !== "klipy.com") return null;
    const m = u.pathname.match(KLIPY_PAGE_RE);
    return m ? { kind: m[1] as GifKind, slug: m[2] } : null;
}

/** True for a host KLIPY itself runs: never a lookalike like klipy.com.evil.example. */
export function isKlipyMediaUrl(url: string | null | undefined): boolean {
    const u = parseUrl(url);
    return (
        u?.protocol === "https:" &&
        (u.hostname === "klipy.com" || u.hostname.endsWith(".klipy.com"))
    );
}

/** Whether a message link is a klipy.com page fetchKlipyEmbed can resolve. */
export function isKlipyLink(url: string): boolean {
    return !!klipyPage(url);
}

/** The API lookup for an item by slug. */
export function klipyItemUrl(kind: GifKind, slug: string): string {
    return `${KLIPY_BASE}/${klipyKey()}/${kind}/items?slugs=${encodeURIComponent(slug)}`;
}

// The response is third-party JSON feeding a zero-click <video>/<img>, so a
// rendition is only used when it really lives on KLIPY's own hosts.
function klipyRendition(
    file: Record<string, Fmt | undefined> | undefined,
    formats: (keyof Fmt)[],
): Rendition | null {
    const r = pickRendition(file, FULL_SIZES, formats);
    return isKlipyMediaUrl(r?.url) ? r : null;
}

async function loadKlipyEmbed(url: string): Promise<KlipyEmbed | null> {
    const page = klipyPage(url);
    if (!page) return null;
    const res = await fetch(klipyItemUrl(page.kind, page.slug), {
        referrerPolicy: "no-referrer",
    });
    if (!res.ok) throw new Error(`KLIPY ${res.status}`);
    const json = (await res.json()) as { data?: { data?: unknown } };
    const items = json?.data?.data;
    const item = Array.isArray(items)
        ? (items as KlipyItem[]).find((it) => it.slug === page.slug)
        : undefined;
    const video = klipyRendition(item?.file, ["mp4"]);
    const image = klipyRendition(item?.file, ["webp", "gif"]);
    const poster = klipyRendition(item?.file, ["jpg", "webp", "gif"]);
    if (!video?.url && !image?.url) return null;
    return {
        videoUrl: video?.url,
        videoThumbnailUrl: poster?.url,
        videoWidth: video?.width,
        videoHeight: video?.height,
        imageUrl: image?.url,
        imageWidth: image?.width,
        imageHeight: image?.height,
    };
}

// Rows remount as the timeline scrolls; one lookup per link is enough. Only
// answers are kept, so a failed request can be retried by the next mount.
const MAX_KLIPY_EMBEDS = 500;
const klipyEmbeds = new Map<string, Promise<KlipyEmbed | null>>();

/** Resolve a klipy.com page from KLIPY's API. Null when it has no such item. */
export function fetchKlipyEmbed(url: string): Promise<KlipyEmbed | null> {
    let embed = klipyEmbeds.get(url);
    if (embed) {
        klipyEmbeds.delete(url);
        klipyEmbeds.set(url, embed);
        return embed;
    }
    embed = loadKlipyEmbed(url).catch((err) => {
        if (klipyEmbeds.get(url) === embed) klipyEmbeds.delete(url);
        throw err;
    });
    klipyEmbeds.set(url, embed);
    while (klipyEmbeds.size > MAX_KLIPY_EMBEDS) {
        const oldest = klipyEmbeds.keys().next().value;
        if (oldest === undefined) break;
        klipyEmbeds.delete(oldest);
    }
    return embed;
}

export function normalizeGifTab(v: string | null): GifTab {
    return v === "favourites" ? "favourites" : "gifs";
}

export function normalizeGifSite(v: string | null): GifSite {
    return v === "tenor" ? "tenor" : "klipy";
}
