// Bluesky link previews, built from Bluesky's public API into the card an X
// post gets (utils/tweetEmbed). getPostThread needs no login, sends CORS
// headers and takes a handle as well as a DID. Everything here is parsed from a
// third-party JSON body, so every field is type-checked and every media URL
// must be https before it is used.

import {
    count,
    httpsUrl,
    num,
    obj,
    str,
    type TweetCardImage,
    type TweetEmbed,
    type TweetMedia,
    type TweetSegment,
} from "./tweetEmbed";

export const BSKY_API =
    "https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread";

// Bluesky itself, and the mirrors people post to get an embed elsewhere.
const BSKY_HOSTS = new Set([
    "bsky.app",
    "fxbsky.app",
    "vxbsky.app",
    "bskyx.app",
]);

const POST_PATH_RE =
    /^\/profile\/(did:(?:plc|web):[a-zA-Z0-9.:%-]+|[a-zA-Z0-9.-]+)\/post\/([A-Za-z0-9._:~-]+)/;
const POST_URI_RE =
    /^at:\/\/[^/]+\/app\.bsky\.feed\.post\/([A-Za-z0-9._:~-]+)$/;
const HANDLE_RE = /^[a-zA-Z0-9.-]+$/;
const DID_RE = /^did:(?:plc|web):[a-zA-Z0-9.:%-]+$/;

/** The API URL for a link to a Bluesky post, or null if it isn't one. */
export function bskyPostApiUrl(rawUrl: string): string | null {
    let u: URL;
    try {
        u = new URL(rawUrl);
    } catch {
        return null;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!BSKY_HOSTS.has(u.hostname.replace(/^www\./, ""))) return null;
    const m = POST_PATH_RE.exec(u.pathname);
    if (!m) return null;
    const uri = `at://${m[1]}/app.bsky.feed.post/${m[2]}`;
    return `${BSKY_API}?depth=0&parentHeight=1&uri=${encodeURIComponent(uri)}`;
}

/** `v` if it is an http or https URL: fit for a link, not for media. */
function linkUrl(v: unknown): string | undefined {
    const s = str(v);
    if (!s) return undefined;
    try {
        return /^https?:$/.test(new URL(s).protocol) ? s : undefined;
    } catch {
        return undefined;
    }
}

function facetTarget(features: unknown): string | undefined {
    if (!Array.isArray(features)) return undefined;
    for (const v of features) {
        const f = obj(v);
        let href: string | undefined;
        if (f?.$type === "app.bsky.richtext.facet#link") {
            href = linkUrl(f.uri);
        } else if (f?.$type === "app.bsky.richtext.facet#mention") {
            const did = str(f.did);
            if (did && DID_RE.test(did))
                href = `https://bsky.app/profile/${did}`;
        } else if (f?.$type === "app.bsky.richtext.facet#tag") {
            const tag = str(f.tag);
            if (tag)
                href = `https://bsky.app/hashtag/${encodeURIComponent(tag)}`;
        }
        if (href) return href;
    }
    return undefined;
}

/** Split post text into plain text and links. A facet says which bytes of the
 *  text, as UTF-8, its link covers. */
export function bskySegments(text: string, facets: unknown): TweetSegment[] {
    const bytes = new TextEncoder().encode(text);
    const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
    // Whether a cut before this byte leaves every character whole.
    const isBoundary = (i: number) =>
        i === bytes.length || (bytes[i] & 0xc0) !== 0x80;
    const links: { start: number; end: number; href: string }[] = [];
    for (const v of Array.isArray(facets) ? facets : []) {
        const facet = obj(v);
        const index = obj(facet?.index);
        const start = num(index?.byteStart);
        const end = num(index?.byteEnd);
        const href = facetTarget(facet?.features);
        if (start === undefined || end === undefined || !href) continue;
        if (!Number.isInteger(start) || !Number.isInteger(end)) continue;
        if (start < 0 || end <= start || end > bytes.length) continue;
        if (isBoundary(start) && isBoundary(end))
            links.push({ start, end, href });
    }
    links.sort((a, b) => a.start - b.start);

    const out: TweetSegment[] = [];
    let last = 0;
    const pushText = (end: number) => {
        if (end > last)
            out.push({
                kind: "text",
                text: decoder.decode(bytes.subarray(last, end)),
            });
    };
    for (const { start, end, href } of links) {
        if (start < last) continue;
        pushText(start);
        out.push({
            kind: "link",
            text: decoder.decode(bytes.subarray(start, end)),
            href,
        });
        last = end;
    }
    pushText(bytes.length);
    return out;
}

/** The size in an `aspectRatio`, in pixels. It may be only a ratio (9 by 16),
 *  which is scaled up: nothing is drawn larger than the size it is given. */
function mediaSize(v: unknown): { width?: number; height?: number } {
    const ratio = obj(v);
    const width = num(ratio?.width);
    const height = num(ratio?.height);
    if (!width || !height || width < 0 || height < 0) return {};
    const longer = Math.max(width, height);
    const scale = longer < 100 ? 1280 / longer : 1;
    return {
        width: Math.round(width * scale),
        height: Math.round(height * scale),
    };
}

function parseImages(v: unknown): TweetMedia[] {
    const out: TweetMedia[] = [];
    for (const item of Array.isArray(v) ? v : []) {
        const image = obj(item);
        const url = httpsUrl(image?.fullsize);
        if (!image || !url) continue;
        out.push({
            kind: "photo",
            url,
            // A gallery has another name for it.
            thumbnail: httpsUrl(image.thumb) ?? httpsUrl(image.thumbnail),
            alt: str(image.alt) || undefined,
            ...mediaSize(image.aspectRatio),
        });
    }
    return out;
}

// The API answers for logged-out readers, and says with these that a post is
// not for them.
const HIDING_LABELS = new Set(["!no-unauthenticated", "!hide"]);
const SENSITIVE_LABELS = new Set([
    "porn",
    "sexual",
    "nudity",
    "sexual-figurative",
    "graphic-media",
    "gore",
    "self-harm",
]);

/** The labels in these lists. One with `neg` takes a label back. */
function labelValues(...lists: unknown[]): string[] {
    return lists
        .flatMap((list) => (Array.isArray(list) ? list : []))
        .map(obj)
        .filter((label) => label && !label.neg)
        .map((label) => str(label?.val) ?? "");
}

function parseQuote(v: unknown): TweetEmbed["quote"] {
    const record = obj(v);
    switch (record?.$type) {
        case "app.bsky.embed.record#viewRecord":
            return parsePost(record, true) ?? { tombstone: "" };
        case "app.bsky.embed.record#viewNotFound":
        case "app.bsky.embed.record#viewBlocked":
        case "app.bsky.embed.record#viewDetached":
            return { tombstone: "" };
        default:
            // A list, a feed or a starter pack.
            return null;
    }
}

/** A profile's address. By DID when the handle no longer names anyone. */
function profileUrl(handle: string, did: unknown): string {
    const id = str(did);
    const who =
        handle === "handle.invalid" && id && DID_RE.test(id) ? id : handle;
    return `https://bsky.app/profile/${who}`;
}

/** A card from a post, or from the record of a quoted one. Null when it can't
 *  be read or must not be shown. */
function parsePost(post: Record<string, unknown>, quoted = false) {
    const author = obj(post.author);
    const handle = str(author?.handle);
    const rkey = POST_URI_RE.exec(str(post.uri) ?? "")?.[1];
    if (!author || !handle || !HANDLE_RE.test(handle) || !rkey) return null;
    const labels = labelValues(post.labels, author.labels);
    if (labels.some((l) => HIDING_LABELS.has(l))) return null;

    const record = obj(quoted ? post.value : post.record);
    let text = str(record?.text) ?? "";
    const segments = bskySegments(text, record?.facets);

    const embed = obj(quoted ? [post.embeds].flat()[0] : post.embed);
    const withMedia = embed?.$type === "app.bsky.embed.recordWithMedia#view";
    const shown = withMedia ? obj(embed.media) : embed;
    let media: TweetMedia[] = [];
    let card: TweetCardImage | undefined;
    let quote: TweetEmbed["quote"] = null;
    if (!quoted) {
        if (withMedia) quote = parseQuote(obj(embed.record)?.record);
        else if (embed?.$type === "app.bsky.embed.record#view")
            quote = parseQuote(embed.record);
    }
    if (shown?.$type === "app.bsky.embed.images#view") {
        media = parseImages(shown.images);
    } else if (shown?.$type === "app.bsky.embed.gallery#view") {
        media = parseImages(shown.items);
    } else if (shown?.$type === "app.bsky.embed.video#view") {
        const url = httpsUrl(shown.playlist);
        if (url)
            media = [
                {
                    kind: "video",
                    url,
                    thumbnail: httpsUrl(shown.thumbnail),
                    alt: str(shown.alt) || undefined,
                    ...mediaSize(shown.aspectRatio),
                },
            ];
    } else if (shown?.$type === "app.bsky.embed.external#view") {
        const external = obj(shown.external);
        const url = linkUrl(external?.uri);
        const image = httpsUrl(external?.thumb);
        const title = str(external?.title)?.trim() || undefined;
        if (url && image) {
            // The API gives no size. Most of these are the usual og:image
            // shape, so its box is held until the picture is in.
            card = {
                image,
                width: 1200,
                height: 630,
                title,
                url,
                external: true,
            };
        } else if (url) {
            const label = title ?? url;
            if (text) {
                const end = segments[segments.length - 1];
                if (end.kind === "text") end.text += "\n";
                else segments.push({ kind: "text", text: "\n" });
                text += "\n";
            }
            text += label;
            segments.push({ kind: "link", text: label, href: url });
        }
    }

    const created = Date.parse(str(record?.createdAt) ?? "");
    const authorUrl = profileUrl(handle, author.did);
    const result: TweetEmbed = {
        source: "bluesky",
        url: `${authorUrl}/post/${rkey}`,
        authorName: str(author.displayName)?.trim() || handle,
        authorHandle: handle,
        authorUrl,
        avatarUrl: httpsUrl(author.avatar),
        text,
        segments,
        media,
        replyingTo: null,
        poll: null,
        quote,
        communityNote: null,
        translation: null,
        ...(card ? { card } : {}),
        ...(labels.some((l) => SENSITIVE_LABELS.has(l))
            ? { sensitive: true }
            : {}),
        replies: count(post.replyCount),
        reposts: count(post.repostCount),
        likes: count(post.likeCount),
        createdAt: Number.isFinite(created) ? created : null,
    };
    return result;
}

/** A getPostThread response body to a card. Null when it holds no post, or one
 *  that is not for logged-out people. */
export function parseBskyThreadResponse(body: unknown): TweetEmbed | null {
    const thread = obj(obj(body)?.thread);
    const post = obj(thread?.post);
    const embed = post ? parsePost(post) : null;
    if (!embed) return null;
    const parent = obj(obj(obj(thread?.parent)?.post)?.author);
    const handle = str(parent?.handle);
    if (handle && HANDLE_RE.test(handle))
        embed.replyingTo = {
            handle,
            url: profileUrl(handle, parent?.did),
        };
    return embed;
}
