import { untrack } from "svelte";
import { getActiveAccount } from "$lib/stores/accounts.svelte";
import { accountFetch, accountsAreIsolated } from "$lib/accountFetch";
import { withUsableToken } from "$lib/inactiveAccountTokens";
import { hasNativeJxl, jxlFallbackUrl, maybeDecodeJxl } from "$lib/utils/jxl";
import { heifFallbackUrl, maybeDecodeHeif } from "$lib/utils/heif";
import { logSync } from "$lib/matrix/syncLog";
import {
    MAX_VIDEO_IMAGE_BYTES,
    maybeDecodeVideoImage,
} from "$lib/utils/videoImage";
import { isSvgMimeType, safeMediaBlob } from "$lib/utils/attachmentMime";
import { downscaleImage } from "$lib/utils/tileImage";
import { BlobUrlCache } from "$lib/utils/blobUrlCache";
import { fetchLaneBlob } from "$lib/matrix/mediaLane";
import { fetchVideoHead } from "$lib/matrix/videoHead";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import { parseRetryAfter } from "$lib/utils/usageLimits";
import { BLANK_GIF, DEFERRED_SRC_ATTR } from "$lib/utils/sanitizeHtml";

class SessionBlobUrlCache extends BlobUrlCache {
    private inner: BlobUrlCache;
    private readonly liveUrls = new Set<string>();
    private readonly activeHolds = new Map<string, number>();
    private readonly deferredRevoke = new Set<string>();
    private readonly maxSize: number;
    private readonly inUseCheck: (url: string) => boolean;

    constructor(max: number, inUse: (url: string) => boolean = () => false) {
        super(0);
        this.maxSize = max;
        this.inUseCheck = inUse;
        this.inner = this.makeInner();
    }

    private makeInner(): BlobUrlCache {
        return new BlobUrlCache(this.maxSize, this.inUseCheck, (url) => {
            this.liveUrls.delete(url);
            this.deferredRevoke.delete(url);
            URL.revokeObjectURL(url);
        });
    }

    override get size(): number {
        return this.inner.size;
    }

    override get(
        key: string,
        make: () => Promise<string | null>,
    ): Promise<string | null> {
        const inner = this.inner;
        return inner.get(key, async () => {
            const url = await make();
            if (url) {
                if (this.inner !== inner) {
                    // Session tore down while this fetch was in flight.
                    URL.revokeObjectURL(url);
                    throw new Error("session torn down");
                }
                this.liveUrls.add(url);
            }
            return url;
        });
    }

    override peek(key: string): string | undefined {
        return this.inner.peek(key);
    }

    override hold(url: string | null | undefined): () => void {
        if (!url) return () => {};
        this.activeHolds.set(url, (this.activeHolds.get(url) ?? 0) + 1);
        const releaseInner = this.inner.hold(url);
        let released = false;
        return () => {
            if (released) return;
            released = true;
            const n = (this.activeHolds.get(url) ?? 1) - 1;
            if (n > 0) this.activeHolds.set(url, n);
            else this.activeHolds.delete(url);
            releaseInner();
            if (n <= 0 && this.deferredRevoke.delete(url)) {
                this.liveUrls.delete(url);
                URL.revokeObjectURL(url);
            }
        };
    }

    clear(): void {
        const prev = [...this.liveUrls];
        this.liveUrls.clear();
        this.inner = this.makeInner();
        for (const url of prev) {
            if ((this.activeHolds.get(url) ?? 0) > 0) {
                this.deferredRevoke.add(url);
            } else {
                URL.revokeObjectURL(url);
            }
        }
    }
}

/**
 * Authenticated Matrix media (`/_matrix/client/v1/media/...`) needs an
 * `Authorization` header that an `<img>` can't send. Normally the media service
 * worker injects it — but a HARD reload loads the page UNCONTROLLED (the browser
 * bypasses the SW for the navigation, and an already-active SW never re-claims),
 * so those `<img>`s 401 and stay broken until a full normal reload ("horrible
 * UX", user report). Nothing SW-based can help an uncontrolled page.
 *
 * So heal media WITHOUT the SW: fetch it with the token directly and swap the
 * `<img>` to a blob URL. Verified against the homeserver — an authed fetch
 * returns the image bytes where a plain `<img>` request 401s.
 */

function mediaCreds(): { token: string; origin: string } | null {
    const a = getActiveAccount();
    if (!a?.accessToken || !a.homeserverUrl) return null;
    try {
        return {
            token: a.accessToken,
            origin: new URL(a.homeserverUrl).origin,
        };
    } catch {
        return null;
    }
}

/** Only OUR homeserver's authed media endpoints, and only when we hold a token. */
export function isAuthedMediaUrl(src: string): boolean {
    if (!src.includes("/_matrix/client/v1/media/")) return false;
    const c = mediaCreds();
    if (!c) return false;
    try {
        return new URL(src, location.href).origin === c.origin;
    } catch {
        return false;
    }
}

const DOWNLOAD_PATH = "/_matrix/client/v1/media/download/";
const THUMBNAIL_PATH = "/_matrix/client/v1/media/thumbnail/";

/**
 * The original download URL for an authenticated media thumbnail URL, or null
 * when `src` is not a thumbnail URL.
 */
export function downloadUrlForThumbnail(src: string): string | null {
    const at = src.indexOf(THUMBNAIL_PATH);
    if (at < 0) return null;
    const id = src.slice(at + THUMBNAIL_PATH.length).split(/[?#]/)[0];
    if (!id) return null;
    return `${src.slice(0, at)}${DOWNLOAD_PATH}${id}`;
}

/**
 * The server-thumbnail form of an authed media download URL, asking for an
 * animated thumbnail where the server supports it (MSC2705). Anything that
 * isn't a download URL is returned as is.
 */
export function thumbnailUrl(
    src: string,
    width: number,
    height: number,
    method: "crop" | "scale" = "crop",
): string {
    const at = src.indexOf(DOWNLOAD_PATH);
    if (at < 0) return src;
    const id = src.slice(at + DOWNLOAD_PATH.length).split(/[?#]/)[0];
    return `${src.slice(0, at)}/_matrix/client/v1/media/thumbnail/${id}?width=${width}&height=${height}&method=${method}&animated=true`;
}

/**
 * Whether a failed media fetch with this HTTP status is worth trying again:
 * server errors, rate limiting and timeouts. A 401/403/404 is permanent.
 */
export function isTransientMediaStatus(status: number): boolean {
    return status === 408 || status === 429 || status >= 500;
}

/**
 * Result of an authed media fetch: the object URL, or why it failed.
 * `transient` failures (network error, 5xx, 429, 408) may succeed later;
 * `rateLimited` marks a 429, and `retryAfterMs` is how long the server asked
 * us to wait, when it said.
 */
export type MediaBlobResult = { url: string } | ({ url: null } & MediaFailure);

/** Why an authed media fetch failed. */
export interface MediaFailure {
    transient: boolean;
    rateLimited?: boolean;
    retryAfterMs?: number;
}

// `original`: `raw` is the original file, fetched because its thumbnail failed.
type FetchedMediaBlob =
    | { ok: true; raw: Blob; original?: boolean }
    | ({ ok: false } & MediaFailure);

/**
 * How long a 429 or 503 asked us to wait: the Retry-After header, else a
 * Matrix 429 body's `retry_after_ms`. Undefined when the server didn't say.
 */
async function serverRetryAfterMs(res: Response): Promise<number | undefined> {
    if (res.status !== 429 && res.status !== 503) return undefined;
    const fromHeader = parseRetryAfter(res.headers?.get?.("retry-after"));
    if (fromHeader !== undefined) return fromHeader;
    if (res.status !== 429 || typeof res.json !== "function") return undefined;
    try {
        const body: unknown = await res.json();
        const ms =
            body && typeof body === "object"
                ? (body as { retry_after_ms?: unknown }).retry_after_ms
                : undefined;
        return typeof ms === "number" && Number.isFinite(ms) && ms >= 0
            ? ms
            : undefined;
    } catch {
        return undefined;
    }
}

async function failedFetch(res: Response): Promise<FetchedMediaBlob> {
    if (!isTransientMediaStatus(res.status)) {
        return { ok: false, transient: false };
    }
    const failure: { ok: false } & MediaFailure = {
        ok: false,
        transient: true,
    };
    if (res.status === 429) failure.rateLimited = true;
    const retryAfterMs = await serverRetryAfterMs(res);
    if (retryAfterMs !== undefined) failure.retryAfterMs = retryAfterMs;
    return failure;
}

async function fetchAuthedOrDownloadFallback(
    src: string,
    token: string,
    fetchFn?: typeof fetch,
): Promise<FetchedMediaBlob> {
    const headers = { Authorization: `Bearer ${token}` };
    let res: Response;
    let raw: Blob | null;
    try {
        ({ res, raw } = await fetchLaneBlob(src, headers, undefined, fetchFn));
    } catch {
        // Offline, or the connection dropped while the body was arriving.
        return { ok: false, transient: true };
    }
    if (res.ok && raw) return { ok: true, raw };
    if (
        res.status !== 401 &&
        res.status !== 403 &&
        res.status !== 408 &&
        res.status !== 429
    ) {
        const fallback = downloadUrlForThumbnail(src);
        if (fallback) {
            let second: { res: Response; raw: Blob | null };
            try {
                second = await fetchLaneBlob(
                    fallback,
                    headers,
                    undefined,
                    fetchFn,
                );
            } catch {
                return { ok: false, transient: true };
            }
            if (second.res.ok && second.raw) {
                const ct = (
                    second.raw.type ||
                    second.res.headers?.get?.("content-type") ||
                    ""
                )
                    .split(";")[0]
                    .trim()
                    .toLowerCase();
                // A small video may be an emoji or sticker (utils/videoImage).
                if (
                    ct.startsWith("audio/") ||
                    (ct.startsWith("video/") &&
                        second.raw.size > MAX_VIDEO_IMAGE_BYTES)
                ) {
                    return { ok: false, transient: false };
                }
                return { ok: true, raw: second.raw, original: true };
            }
            return failedFetch(second.res);
        }
    }
    return failedFetch(res);
}

async function maybeDecodeFallbackImage(blob: Blob): Promise<Blob> {
    return (
        (await maybeDecodeJxl(blob)) ??
        (await maybeDecodeHeif(blob)) ??
        (await shrinkSlot(() => maybeDecodeVideoImage(blob))) ??
        blob
    );
}

/** An object URL an `<img>` can show for a fetched file, or a permanent
 *  failure when it turns out to be a video that isn't an emoji or sticker. */
async function fetchedImageResult(
    fetched: { raw: Blob; original?: boolean },
    mimetype = fetched.raw.type,
): Promise<MediaBlobResult> {
    const image = await maybeDecodeFallbackImage(
        await safeMediaBlob(fetched.raw, mimetype),
    );
    if (fetched.original && image.type.startsWith("video/"))
        return { url: null, transient: false };
    return { url: URL.createObjectURL(image) };
}

/** As fallbackDecodedUrl, for a short video. */
async function videoFallbackUrl(
    src: string,
    init?: RequestInit,
): Promise<string | null> {
    try {
        const res = await fetch(src, init);
        if (!res.ok) return null;
        const blob = await res.blob();
        const image = await shrinkSlot(() => maybeDecodeVideoImage(blob));
        return image ? URL.createObjectURL(image) : null;
    } catch {
        return null;
    }
}

/**
 * Re-fetch a local or plain image URL that `<img>` failed to decode and
 * transcode it if it is JXL, HEIF/HEIC or a short video. The caller owns the
 * returned URL.
 */
export async function fallbackDecodedUrl(
    src: string,
    init?: RequestInit,
): Promise<string | null> {
    return (
        (await jxlFallbackUrl(src, init)) ??
        (await heifFallbackUrl(src, init)) ??
        (await videoFallbackUrl(src, init))
    );
}

/**
 * Fetch authed media with the token → object URL, or why it isn't available.
 * JXL and HEIF/HEIC bytes are transcoded where the engine can't decode them,
 * since that is also why such an `<img>` errors in the first place. So are
 * short videos, unless the URL is for a `<video>` or `<audio>` (`player`).
 */
export async function authedMediaBlobResult(
    src: string,
    mimeHint?: string,
    player = false,
): Promise<MediaBlobResult> {
    const c = mediaCreds();
    if (!c || !isAuthedMediaUrl(src)) return { url: null, transient: false };
    const fetched = await fetchAuthedOrDownloadFallback(src, c.token);
    if (!fetched.ok) {
        const { ok: _ok, ...failure } = fetched;
        return { url: null, ...failure };
    }
    const { raw } = fetched;
    try {
        // Retyped like any attachment: these URLs sit in an <img>, where
        // "Open image in new tab" would run an unsanitized SVG in our origin.
        // Servers often send SVG as octet-stream; the event's declared type
        // then decides, still through the same sanitizer.
        const untyped = !raw.type || raw.type === "application/octet-stream";
        const mimetype = untyped && mimeHint ? mimeHint : raw.type;
        if (player) {
            const blob = await safeMediaBlob(raw, mimetype);
            return { url: URL.createObjectURL(blob) };
        }
        return await fetchedImageResult(fetched, mimetype);
    } catch {
        return { url: null, transient: false };
    }
}

/** Fetch authed media with the token → object URL, or null if unavailable. */
export async function authedMediaBlobUrl(
    src: string,
    mimeHint?: string,
): Promise<string | null> {
    return (await authedMediaBlobResult(src, mimeHint)).url;
}

/**
 * Verify `src` is an authed Matrix media URL on `expectedOrigin` and rewrite
 * its origin to `targetOrigin` (preserving pathname and query). Returns null
 * if `src` is invalid, on another origin, or not an authed media download/thumb
 * path, so tokens can never leak onto arbitrary endpoints.
 */
export function rewriteAuthedMediaOrigin(
    src: string,
    expectedOrigin: string,
    targetOrigin: string,
): string | null {
    try {
        const url = new URL(src);
        if (url.origin !== expectedOrigin) return null;
        if (
            !url.pathname.startsWith(THUMBNAIL_PATH) &&
            !url.pathname.startsWith(DOWNLOAD_PATH)
        ) {
            return null;
        }
        return `${targetOrigin}${url.pathname}${url.search}`;
    } catch {
        return null;
    }
}

/**
 * Fetch an inactive signed-in account's avatar with its own token against its
 * homeserver, falling back to the active account's homeserver + token if the
 * inactive account's token is missing/expired (e.g. an unrefreshed OAuth
 * session) or fails. Not with separate Tor circuits per account: asking as the
 * active account would tie the two together. Returns failure details so callers can retry transient
 * errors.
 */
export async function accountMediaBlobResult(
    src: string,
    account: { userId: string; accessToken: string; homeserverUrl: string },
): Promise<MediaBlobResult> {
    let accountOrigin: string;
    try {
        accountOrigin = new URL(account.homeserverUrl).origin;
    } catch {
        return { url: null, transient: false };
    }
    const validForAccount = rewriteAuthedMediaOrigin(
        src,
        accountOrigin,
        accountOrigin,
    );
    if (!validForAccount) return { url: null, transient: false };

    let lastFailure: MediaFailure = { transient: false };
    let fetched: FetchedMediaBlob | null = null;
    if (account.accessToken) {
        const primary = await fetchAuthedOrDownloadFallback(
            validForAccount,
            account.accessToken,
            accountFetch(account.userId),
        );
        if (primary.ok) fetched = primary;
        else lastFailure = primary;
    }

    if (!fetched && !(await accountsAreIsolated())) {
        const active = mediaCreds();
        if (active) {
            const rewritten = rewriteAuthedMediaOrigin(
                src,
                accountOrigin,
                active.origin,
            );
            if (rewritten) {
                const fallback = await fetchAuthedOrDownloadFallback(
                    rewritten,
                    active.token,
                );
                if (fallback.ok) fetched = fallback;
                else lastFailure = fallback;
            }
        }
    }

    if (!fetched || !fetched.ok) {
        return {
            url: null,
            transient: lastFailure.transient,
            rateLimited: lastFailure.rateLimited,
            retryAfterMs: lastFailure.retryAfterMs,
        };
    }

    try {
        return await fetchedImageResult(fetched);
    } catch {
        return { url: null, transient: false };
    }
}

/**
 * An avatar of a SIGNED-IN account that is not the active one, fetched as that
 * account (with active-account homeserver fallback). Null when unavailable.
 */
export async function accountMediaBlobUrl(
    src: string,
    account: { userId: string; accessToken: string; homeserverUrl: string },
): Promise<string | null> {
    return (await accountMediaBlobResult(src, account)).url;
}

// Small copies of homeserver images, keyed by box and URL. Shared by every
// place that draws the same avatar at the same size. Most are a few KB, but a
// link preview's is up to 1024x768, so only the most recent are kept; one a
// component still shows is held (holdMediaUrl) and outlives the limit.
const shrunk = new SessionBlobUrlCache(300);
// Each shrink decodes a full image: a large room's member list would
// otherwise start hundreds at once.
const SHRINK_CONCURRENCY = 4;
const SHRINK_TIMEOUT_MS = 20_000;
let shrinksRunning = 0;
const shrinkQueue: (() => void)[] = [];
async function shrinkSlot<T>(run: () => Promise<T>): Promise<T> {
    if (shrinksRunning >= SHRINK_CONCURRENCY) {
        await new Promise<void>((r) => shrinkQueue.push(r));
    }
    shrinksRunning++;
    try {
        return await run();
    } finally {
        shrinksRunning--;
        shrinkQueue.shift()?.();
    }
}

/**
 * A blob URL of a copy of the homeserver image `src` no bigger than a
 * `maxW`×`maxH` box needs (`fit` as in tileImage's fitSize), or null when the
 * original should be shown: it isn't our authed media, is already small, may
 * be animated, or couldn't be fetched or decoded.
 */
export function shrunkMediaUrl(
    src: string,
    maxW: number,
    maxH: number,
    fit: "contain" | "cover" = "contain",
): Promise<string | null> {
    const key = `${maxW}x${maxH}:${fit} ${src}`;
    return (
        shrunk
            .get(key, () =>
                shrinkSlot(async () => {
                    const c = mediaCreds();
                    if (!c || !isAuthedMediaUrl(src)) return null;
                    // A stalled fetch or decode would hold one of the few
                    // slots for good, and every avatar queued behind it would
                    // stay blank. Give up (and so retry next time) instead.
                    const abort = new AbortController();
                    let timer = 0;
                    const timeout = new Promise<never>((_, reject) => {
                        timer = window.setTimeout(() => {
                            abort.abort();
                            reject(new Error("shrink timed out"));
                        }, SHRINK_TIMEOUT_MS);
                    });
                    try {
                        return await Promise.race([
                            (async () => {
                                const { res, raw } = await fetchLaneBlob(
                                    src,
                                    { Authorization: `Bearer ${c.token}` },
                                    abort.signal,
                                );
                                if (!res.ok || !raw)
                                    throw new Error(`HTTP ${res.status}`);
                                const small = await downscaleImage(
                                    raw,
                                    maxW,
                                    maxH,
                                    fit,
                                );
                                return small
                                    ? URL.createObjectURL(small)
                                    : null;
                            })(),
                            timeout,
                        ]);
                    } finally {
                        clearTimeout(timer);
                    }
                }),
            )
            // A failed fetch (offline, 401 before login settles) is retried next
            // time; only "keep the original" is remembered.
            .catch(() => null)
    );
}

// Still frames of videos that came with no poster, keyed by URL.
const frames = new SessionBlobUrlCache(50);

/**
 * Keep a URL from shrunkMediaUrl or videoFrameUrl alive while it is shown.
 * Call the returned release when it no longer is (the component unmounts or
 * moves on to another URL); until then the cache won't revoke it.
 */
export function holdMediaUrl(url: string | null | undefined): () => void {
    const a = shrunk.hold(url);
    const b = frames.hold(url);
    return () => {
        a();
        b();
    };
}

const FRAME_TIMEOUT_MS = 15_000;

/**
 * The first frame of a video whose start is `head`, as a blob URL, or null if
 * it doesn't decode or `signal` aborts first. A `<video>` left mounted to show
 * that frame keeps a decoder and its frame buffers in video memory until it is
 * removed, even paused and scrolled far away; this one is emptied as soon as
 * the frame is drawn.
 */
function firstFrameUrl(
    head: Blob,
    maxW: number,
    maxH: number,
    signal: AbortSignal,
): Promise<string | null> {
    return new Promise((resolve) => {
        const video = document.createElement("video");
        const headUrl = URL.createObjectURL(head);
        const finish = (url: string | null) => {
            signal.removeEventListener("abort", giveUp);
            video.onloadeddata = video.onerror = null;
            video.removeAttribute("src");
            video.load();
            URL.revokeObjectURL(headUrl);
            resolve(url);
        };
        const giveUp = () => finish(null);
        signal.addEventListener("abort", giveUp);
        video.onerror = giveUp;
        video.onloadeddata = () => {
            // The frame is there. An error after it, where the file is cut
            // off, must not lose the picture.
            video.onerror = null;
            try {
                const w = video.videoWidth;
                const h = video.videoHeight;
                if (!w || !h) return finish(null);
                const scale = Math.min(1, maxW / w, maxH / h);
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(w * scale));
                canvas.height = Math.max(1, Math.round(h * scale));
                canvas
                    .getContext("2d")!
                    .drawImage(video, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(
                    (blob) =>
                        finish(
                            blob && !signal.aborted
                                ? URL.createObjectURL(blob)
                                : null,
                        ),
                    "image/webp",
                    0.85,
                );
            } catch {
                finish(null);
            }
        };
        video.muted = true;
        video.preload = "auto";
        video.src = headUrl;
    });
}

/**
 * A blob URL of the first frame of the homeserver video at `src`, fitted in a
 * `maxW`×`maxH` box, or null if it can't be had cheaply: only the start of the
 * file is downloaded (see utils/videoHead.ts), so a file with its index at the
 * end gives none. Neither does one that takes longer than 15 s.
 */
export function videoFrameUrl(
    src: string,
    maxW: number,
    maxH: number,
): Promise<string | null> {
    const key = `${maxW}x${maxH} ${src}`;
    return (
        frames
            .get(key, () =>
                shrinkSlot(async () => {
                    if (!isAuthedMediaUrl(src)) return null;
                    const limit = new AbortController();
                    const timer = setTimeout(
                        () => limit.abort(),
                        FRAME_TIMEOUT_MS,
                    );
                    try {
                        const head = await fetchVideoHead(src, limit.signal);
                        return (
                            head &&
                            (await firstFrameUrl(
                                head,
                                maxW,
                                maxH,
                                limit.signal,
                            ))
                        );
                    } finally {
                        clearTimeout(timer);
                    }
                }),
            )
            // A failed download is tried again next time; only "no picture can
            // come from this file" is remembered.
            .catch(() => null)
    );
}

function isLocalUrl(src: string): boolean {
    return src.startsWith("blob:") || src.startsWith("data:");
}

/**
 * Whether the service worker is known to add the token to `<img>` media
 * requests: it controls this page AND holds a token (it said so in reply to
 * GET_MEDIA_AUTH_STATUS, or broadcast MEDIA_AUTH_READY). Until then, media
 * rendered through createMediaRetry is fetched directly with the token rather
 * than left to 401 first. On Android every launch used to send each image
 * token-less, then re-fetch it: three requests apiece, and some never healed.
 * `retryTick` bumps when the worker becomes ready, so media that gave up
 * retries.
 */
export const swMediaAuth = $state({ ready: false, retryTick: 0 });

/** The service worker can now authenticate media: retry what failed. */
export function markSwMediaReady(): void {
    swMediaAuth.ready = true;
    swMediaAuth.retryTick++;
    if (typeof document === "undefined") return;
    for (const img of Array.from(document.images)) {
        if (img.hasAttribute("data-own-retry")) continue;
        if (!img.complete || img.naturalWidth > 0) continue;
        const src = img.currentSrc || img.src;
        if (!isAuthedMediaUrl(src)) continue;
        delete img.dataset.mediaHealed;
        img.src = src;
    }
}

// How many <img>s the healer has had to rescue this session. Logged at a few
// milestones (not per image) so the debug log shows whether media is still
// going out token-less, without flooding it.
let healCount = 0;
function logHeal(): void {
    healCount++;
    if (healCount !== 1 && healCount !== 10 && healCount !== 100) return;
    logSync(
        `media: ${healCount} image(s) failed and were re-fetched with the token` +
            ` (worker ready: ${swMediaAuth.ready}, page controlled:` +
            ` ${!!globalThis.navigator?.serviceWorker?.controller})`,
    );
}

/** Avatar images, shared by every place that draws the same one. */
const avatarBlobsCache = new SessionBlobUrlCache(400);
export const avatarBlobs: BlobUrlCache = avatarBlobsCache;

/**
 * SVG attachments, cleaned (safeMediaBlob). Cleaning a large one blocks the
 * page, and a new URL makes the browser parse it again as well, so a timeline
 * row that scrolls back into view reuses the last one. Few are kept, as an SVG
 * with an animation in it can be many MB.
 */
const svgBlobsCache = new SessionBlobUrlCache(12);

/** Inactive-account switcher avatars, keyed by `${userId} ${src}`. */
const accountAvatarBlobsCache = new SessionBlobUrlCache(64);
const accountAvatarKey = (src: string, userId: string) => `${userId} ${src}`;

/**
 * Pre-warm an authed avatar/banner URL in `avatarBlobs` using the same key and
 * fetch path as `createMediaRetry`, so opening the UI hits synchronously.
 */
export function prefetchAuthedAvatar(src: string | null | undefined): void {
    if (!src || !isAuthedMediaUrl(src) || avatarBlobsCache.peek(src)) return;
    void avatarBlobsCache
        .get(src, async () => {
            const got = await authedMediaBlobResult(src);
            if (got.url !== null) return got.url;
            throw got;
        })
        .catch(() => {});
}

/** Synchronously return a cached blob URL for an inactive account's avatar. */
export function peekAccountMediaBlobUrl(
    src: string,
    userId: string,
): string | undefined {
    return accountAvatarBlobsCache.peek(accountAvatarKey(src, userId));
}

/**
 * Fetch and cache an inactive account's avatar in `accountAvatarBlobsCache`.
 * Failures reject inside the cache so subsequent attempts can retry.
 */
export function cachedAccountMediaBlobUrl(
    src: string,
    account: { userId: string; accessToken: string; homeserverUrl: string },
): Promise<string | null> {
    if (!src || !account.userId || !account.homeserverUrl)
        return Promise.resolve(null);
    return accountAvatarBlobsCache
        .get(accountAvatarKey(src, account.userId), async () => {
            const got = await accountMediaBlobResult(
                src,
                await withUsableToken(account),
            );
            if (got.url !== null) return got.url;
            throw got;
        })
        .catch(() => null);
}

/** Keep an inactive-account cached avatar URL alive while mounted. */
export function holdAccountMediaUrl(
    url: string | null | undefined,
): () => void {
    return accountAvatarBlobsCache.hold(url);
}

/**
 * Reactive avatar loader for inactive accounts in the switcher: reads
 * `accountAvatarBlobsCache` synchronously on mount, falls back through the
 * active homeserver when needed, and retries transient failures with backoff
 * and online/sync recovery.
 */
export function createAccountMediaRetry(
    getSrc: () => string | null | undefined,
    getAccount: () => {
        userId: string;
        accessToken: string;
        homeserverUrl: string;
    },
): { readonly src: string | null } {
    let effective = $state<string | null>(null);
    let release: (() => void) | null = null;
    let gen = 0;
    let attempts = 0;
    let timer = 0;
    let waiting: {
        src: string;
        account: { userId: string; accessToken: string; homeserverUrl: string };
        key: string;
    } | null = null;
    let initialised = false;
    let handledKey: string | null = null;

    function cancelRetry(): void {
        if (timer) clearTimeout(timer);
        timer = 0;
    }

    function start(
        s: string,
        account: { userId: string; accessToken: string; homeserverUrl: string },
        key: string,
        g: number,
    ): void {
        waiting = null;
        accountAvatarBlobsCache
            .get(key, async () => {
                const got = await accountMediaBlobResult(
                    s,
                    await withUsableToken(account),
                );
                if (got.url !== null) return got.url;
                throw got;
            })
            .then(
                (url) => {
                    if (g !== gen || !url) return;
                    release?.();
                    release = accountAvatarBlobsCache.hold(url);
                    effective = url;
                },
                (err: unknown) => {
                    if (g !== gen) return;
                    const failure: MediaFailure =
                        err && typeof err === "object" && "transient" in err
                            ? (err as MediaFailure)
                            : { transient: false };
                    if (failure.transient) {
                        waiting = { src: s, account, key };
                        const delay = mediaRetryDelayMs(attempts, failure);
                        if (delay !== null) {
                            attempts++;
                            timer = window.setTimeout(() => {
                                timer = 0;
                                start(s, account, key, g);
                            }, delay);
                        }
                    }
                },
            );
    }

    $effect(() => {
        const s = getSrc() ?? null;
        const account = getAccount();
        const nextKey =
            s && account.userId && account.homeserverUrl
                ? accountAvatarKey(s, account.userId)
                : null;
        untrack(() => {
            if (initialised && nextKey === handledKey) return;
            initialised = true;
            handledKey = nextKey;
            gen++;
            cancelRetry();
            waiting = null;
            attempts = 0;
            release?.();
            release = null;
            effective = null;
            if (!s || !nextKey) return;
            const hit = accountAvatarBlobsCache.peek(nextKey);
            if (hit) {
                release = accountAvatarBlobsCache.hold(hit);
                effective = hit;
                return;
            }
            start(s, account, nextKey, gen);
        });
    });

    $effect(() => {
        const onOnline = () => {
            const w = waiting;
            if (!w) return;
            cancelRetry();
            attempts = 0;
            start(w.src, w.account, w.key, gen);
        };
        return addOnlineRetryListener(onOnline);
    });

    $effect(() => () => {
        gen++;
        cancelRetry();
        waiting = null;
        release?.();
        release = null;
    });

    return {
        get src() {
            return effective;
        },
    };
}

// Single window `online` listener shared across every active createMediaRetry
// instance so hundreds of mounted avatars/images don't register hundreds of
// listeners on `window`.
const onlineRetryListeners = new Set<() => void>();
function dispatchOnlineRetries(): void {
    for (const cb of [...onlineRetryListeners]) cb();
}
// The connection can come back without an `online` event: a proxy (Tor) that
// was still starting fails every request as a network error while the OS
// reports online the whole time. Sync recovering is the signal there.
let syncWasLive = false;

/**
 * Feed every sync state change here. When sync becomes live again after an
 * error, media waiting on a transient retry is fetched at once rather than at
 * its next backoff step (up to a minute away).
 */
export function noteSyncStateForMedia(state: string | null | undefined): void {
    const live = state === "SYNCING" || state === "PREPARED";
    const recovered = live && !syncWasLive;
    syncWasLive = live;
    if (recovered) dispatchOnlineRetries();
}

function addOnlineRetryListener(cb: () => void): () => void {
    if (onlineRetryListeners.size === 0 && typeof window !== "undefined") {
        window.addEventListener("online", dispatchOnlineRetries);
    }
    onlineRetryListeners.add(cb);
    return () => {
        if (!onlineRetryListeners.delete(cb)) return;
        if (onlineRetryListeners.size === 0 && typeof window !== "undefined") {
            window.removeEventListener("online", dispatchOnlineRetries);
        }
    };
}

/**
 * Exponential backoff before each automatic retry of a transient authed-fetch
 * failure. Other than a 429 it gives up after these; a 429 keeps the last
 * step as its interval and retries until the server lets it through.
 */
export const MEDIA_RETRY_DELAYS_MS = [1_500, 4_000, 10_000, 30_000, 60_000];

/** Floor under a server's Retry-After, so "0" can't spin a request loop. */
export const MEDIA_RETRY_MIN_MS = 1_000;

/**
 * The wait before retry number `attempt` (0-based) after this failure, or
 * null to give up. A 429 is retried without limit, after its Retry-After (or
 * Matrix `retry_after_ms`) when given. Anything else transient gets the
 * backoff schedule once; a 503's Retry-After stands in for that step.
 */
export function mediaRetryDelayMs(
    attempt: number,
    failure: MediaFailure,
): number | null {
    if (!failure.transient) return null;
    if (!failure.rateLimited && attempt >= MEDIA_RETRY_DELAYS_MS.length) {
        return null;
    }
    if (failure.retryAfterMs !== undefined) {
        return Math.max(MEDIA_RETRY_MIN_MS, failure.retryAfterMs);
    }
    return MEDIA_RETRY_DELAYS_MS[
        Math.min(attempt, MEDIA_RETRY_DELAYS_MS.length - 1)
    ];
}

export interface MediaRetry {
    /** The src to bind to the `<img>` — the original URL, or a healed blob URL. */
    readonly src: string | null | undefined;
    /**
     * True once the media is genuinely unavailable: a permanent failure
     * (401/403/404, undecodable), or a transient one other than a 429 that
     * stayed failed through every retry. A 429 keeps retrying.
     */
    readonly failed: boolean;
    /**
     * True while fetching the blob, or waiting to retry it — show a placeholder,
     * not a broken glyph.
     */
    readonly pending: boolean;
    /** Wire to the `<img>`'s `onerror`. */
    onError: () => void;
    /** Try a `failed` image again from the start (a Retry button). */
    retry: () => void;
}

/**
 * Per-`<img>` heal for Svelte-rendered media (avatars, message images). Call
 * once during component init with a getter for the desired src; bind the
 * returned `src` to the `<img>` and `onError` to its `onerror`. On a load
 * failure it fetches the media with auth and swaps to a blob URL — SW-independent,
 * so it works on an uncontrolled (hard-reloaded) page. A transient failure
 * (network, 5xx, 408) is retried on an exponential backoff, then given up; a
 * 429 is retried until it succeeds, after its Retry-After when given. Both are
 * retried at once when the window comes back online or sync recovers. A permanent one (401/403/404) is not retried. If the media
 * is still unavailable → `failed`, so the caller shows a placeholder.
 */
export function createMediaRetry(
    getSrc: () => string | null | undefined,
    getMimeHint?: () => string | undefined,
    // Where blobs are kept for reuse. With it, authed media always goes through
    // the token fetch, and a URL fetched before is shown on the first frame
    // (no placeholder), e.g. an avatar whose row is rebuilt when the saved room
    // is swapped for the live one. Without it each instance owns its blob,
    // except that SVGs are always shared (svgBlobsCache).
    sharedBlobs?: BlobUrlCache,
): MediaRetry {
    let effective = $state<string | null | undefined>(undefined);
    let failed = $state(false);
    let pending = $state(false);
    let blobUrl: string | null = null;
    // The hold on a shared blob while this instance shows it.
    let releaseShared: (() => void) | null = null;
    /** Where the current src's blob is shared, if anywhere. */
    const sharedCache = (): BlobUrlCache | undefined =>
        sharedBlobs ??
        (isSvgMimeType(getMimeHint?.()) ? svgBlobsCache : undefined);
    let tried = false;
    // Bumped when the src changes or the component goes away, so a fetch or
    // timer started for an older state does nothing when it lands.
    let gen = 0;
    // Transient retries spent on the current src.
    let attempts = 0;
    let timer = 0;
    // The authed src that is waiting on a retry, or gave up for a transient
    // reason. `online` retries it straight away.
    let waitingSrc: string | null = null;
    // The src string the follow-src effect last handled. The getter can be
    // re-read with a new object that carries the same string (a parent that
    // rebuilds its items on every layout pass); that must not restart the fetch.
    let initialised = false;
    let handledSrc: string | null | undefined;

    function cancelRetry(): void {
        if (timer) clearTimeout(timer);
        timer = 0;
    }

    function startAuthed(s: string, g: number): void {
        pending = true;
        waitingSrc = null;
        const hint = getMimeHint?.();
        const shared = sharedCache();
        // A failure rejects inside the cache so it is not remembered: the next
        // attempt fetches again.
        const result: Promise<MediaBlobResult> = shared
            ? shared
                  .get(s, async () => {
                      const got = await authedMediaBlobResult(s, hint);
                      if (got.url !== null) return got.url;
                      throw got;
                  })
                  .then(
                      (url) => ({ url: url as string }),
                      (got: unknown): MediaBlobResult =>
                          got && typeof got === "object" && "transient" in got
                              ? (got as MediaBlobResult)
                              : { url: null, transient: true },
                  )
            : authedMediaBlobResult(s, hint);
        void result.then((r) => {
            if (g !== gen) {
                if (r.url !== null && !shared) URL.revokeObjectURL(r.url);
                return;
            }
            if (r.url !== null) {
                if (shared) {
                    releaseShared?.();
                    releaseShared = shared.hold(r.url);
                } else {
                    blobUrl = r.url;
                }
                effective = r.url;
                pending = false;
                return;
            }
            if (r.transient) {
                waitingSrc = s;
                const delay = mediaRetryDelayMs(attempts, r);
                if (delay !== null) {
                    attempts++;
                    // Stays pending: the placeholder shows until the retry.
                    timer = window.setTimeout(() => {
                        timer = 0;
                        startAuthed(s, g);
                    }, delay);
                    return;
                }
            }
            pending = false;
            failed = true;
        });
    }

    // Follow src changes (avatar swap, room switch); revoke any old blob.
    $effect(() => {
        const s = getSrc();
        untrack(() => {
            if (initialised && s === handledSrc) return;
            initialised = true;
            handledSrc = s;
            gen++;
            cancelRetry();
            waitingSrc = null;
            attempts = 0;
            if (blobUrl) {
                URL.revokeObjectURL(blobUrl);
                blobUrl = null;
            }
            releaseShared?.();
            releaseShared = null;
            effective = s;
            failed = false;
            pending = false;
            tried = false;
            const shared = sharedCache();
            // An SVG always goes this way: it is cleaned there, and pictures
            // inside it that this browser can't show are converted. An <img>
            // would leave those blank without any error (see safeMediaBlob).
            if (s && shared && isAuthedMediaUrl(s)) {
                const hit = shared.peek(s);
                if (hit) {
                    releaseShared = shared.hold(hit);
                    effective = hit;
                    tried = true;
                    return;
                }
                effective = undefined;
                tried = true;
                startAuthed(s, gen);
                return;
            }
            // No worker adding the token yet: an <img> would only 401 and
            // land in onError anyway, so go straight to the authed fetch.
            if (s && !swMediaAuth.ready && isAuthedMediaUrl(s)) {
                effective = undefined;
                tried = true;
                startAuthed(s, gen);
            }
        });
    });
    // Media that gave up gets another go once the worker can authenticate it.
    $effect(() => {
        void swMediaAuth.retryTick;
        untrack(() => {
            if (!failed) return;
            failed = false;
            tried = false;
            attempts = 0;
            waitingSrc = null;
            effective = getSrc();
        });
    });
    // A transient failure is retried at once when the network is back.
    $effect(() => {
        const onOnline = () => {
            const s = waitingSrc;
            if (!s) return;
            cancelRetry();
            attempts = 0;
            failed = false;
            startAuthed(s, gen);
        };
        return addOnlineRetryListener(onOnline);
    });
    // Stop and revoke on destroy.
    $effect(() => () => {
        gen++;
        cancelRetry();
        waitingSrc = null;
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        releaseShared?.();
        releaseShared = null;
    });

    return {
        get src() {
            return effective;
        },
        get failed() {
            return failed;
        },
        get pending() {
            return pending;
        },
        retry() {
            // The user asked: start over as if the src had just been set, with
            // the full retry budget. `failed` going false remounts the <img>,
            // so even an unchanged src is requested again.
            gen++;
            cancelRetry();
            waitingSrc = null;
            attempts = 0;
            tried = false;
            pending = false;
            failed = false;
            effective = getSrc();
        },
        async onError() {
            const s = getSrc();
            // A local (decrypted) blob only fails to load if the engine can't
            // decode it, so the one retry worth making there is JXL.
            const local = !!s && isLocalUrl(s);
            if (tried || !s || (!local && !isAuthedMediaUrl(s))) {
                failed = true;
                return;
            }
            tried = true;
            if (!local) {
                startAuthed(s, gen);
                return;
            }
            const g = gen;
            pending = true;
            const url = await fallbackDecodedUrl(s);
            if (g !== gen) {
                if (url) URL.revokeObjectURL(url);
                return;
            }
            pending = false;
            if (url) {
                blobUrl = url;
                effective = url;
            } else {
                failed = true;
            }
        },
    };
}

// Every other authed `<img>` (reaction emotes, picker/pack grids, member
// lists, `{@html}`-injected custom emotes and mx-reply images...) is healed by
// one capture-phase error listener instead (the `error` event doesn't bubble,
// hence capture). That also covers browsers with NO service worker at all:
// Tor Browser disables them, so there every homeserver image lands here.
// `<img>`s driven by createMediaRetry carry `data-own-retry` and are skipped so
// the two don't race. Idempotent so it can be called from every app mount.
//
// Healed blobs are shared per URL (the same emote across many reactions is one
// fetch) in a small LRU. One is only revoked once no <img> on the page shows
// it; a row that comes back later starts from the authed URL and heals again.
let activeImageSrcs: Set<string> | null = null;
function isHealUrlInUse(url: string): boolean {
    if (typeof document === "undefined") return false;
    if (!activeImageSrcs) {
        const srcs = new Set<string>();
        const imgs = document.images;
        for (let i = 0; i < imgs.length; i++) {
            const src = imgs[i].src;
            if (src) srcs.add(src);
        }
        activeImageSrcs = srcs;
        queueMicrotask(() => {
            activeImageSrcs = null;
        });
    }
    return activeImageSrcs.has(url);
}

const healCache = new SessionBlobUrlCache(200, isHealUrlInUse);

onSessionTeardown(() => {
    shrunk.clear();
    avatarBlobsCache.clear();
    svgBlobsCache.clear();
    accountAvatarBlobsCache.clear();
    frames.clear();
    healCache.clear();
    activeImageSrcs = null;
});

// Why the last heal of a URL failed, read by the healer to decide on a retry.
// Set inside the cache loader, which can only throw.
const healFailures = new Map<string, MediaFailure>();

/** Cache key of a healed URL. A short video is turned into an image for an
 *  `<img>` but not for a player, so the two are kept apart. */
const healKey = (src: string, player: boolean) =>
    player ? `player ${src}` : src;

async function healedBlobResult(
    src: string,
    player = false,
): Promise<MediaBlobResult> {
    healFailures.delete(src);
    const url = await healCache
        .get(healKey(src, player), async () => {
            if (isLocalUrl(src)) {
                const local = await fallbackDecodedUrl(src);
                if (!local) {
                    healFailures.set(src, { transient: false });
                    throw new Error("not healable");
                }
                return local;
            }
            const res = await authedMediaBlobResult(src, undefined, player);
            if (res.url !== null) return res.url;
            const { url: _url, ...failure } = res;
            healFailures.set(src, failure);
            // Not remembered, so a later error can try again.
            throw new Error("not healable");
        })
        .catch(() => null);
    if (url) return { url };
    const failure = healFailures.get(src) ?? { transient: true };
    healFailures.delete(src);
    return { url: null, ...failure };
}

/**
 * Whether the healer is still working on this `<img>` (fetching, or waiting to
 * retry). A component's own `onerror` runs after the healer's capture-phase
 * listener, so it can check this and keep its placeholder up instead of
 * showing a broken image.
 */
export function isImageHealing(img: Element): boolean {
    return img instanceof HTMLElement && img.dataset.mediaHealing === "1";
}

let healerInstalled = false;
export function installMediaHealer(): void {
    if (healerInstalled || typeof document === "undefined") return;
    healerInstalled = true;
    void hasNativeJxl();
    document.addEventListener(
        "error",
        (e) => {
            const img = e.target;
            if (!(img instanceof HTMLImageElement)) return;
            if (img.hasAttribute("data-own-retry")) return;
            const src = img.currentSrc || img.src;
            // Keyed on the src we healed, not a one-shot flag: a reused
            // element given a NEW authed src must be healable again.
            if (img.dataset.mediaHealed === src) return;
            // Our authed media (no token / SW), or a local blob the engine
            // couldn't decode (JXL, see utils/jxl).
            if (!isAuthedMediaUrl(src) && !isLocalUrl(src)) return;
            img.dataset.mediaHealed = src;
            if (!isLocalUrl(src)) logHeal();
            healImage(img, src, img.src);
        },
        true,
    );
    installMediaTokenGuard();
}

/**
 * Fetch `src` with the token and swap the `<img>` to the blob. A transient
 * failure (network, 5xx, 408, 429: common over Tor or a slow proxy) is retried
 * on the createMediaRetry backoff, and at once when the window comes back
 * online or sync recovers, for as long as the element is still on the page
 * and still shows the URL that failed. Without the retry, one dropped request
 * left the image broken until it was rendered again.
 */
function healImage(
    img: HTMLImageElement,
    src: string,
    failedSrc: string,
): void {
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopOnline: (() => void) | null = null;
    const stillWanted = () => img.isConnected && img.src === failedSrc;
    const finish = () => {
        clearTimeout(timer);
        stopOnline?.();
        stopOnline = null;
        delete img.dataset.mediaHealing;
    };
    const run = () => {
        clearTimeout(timer);
        stopOnline?.();
        stopOnline = null;
        if (attempt > 0 && !stillWanted()) {
            finish();
            return;
        }
        healedBlobResult(src).then((res) => {
            if (!stillWanted()) {
                finish();
                return;
            }
            if (res.url !== null) {
                finish();
                img.src = res.url;
                return;
            }
            const delay = mediaRetryDelayMs(attempt++, res);
            if (delay === null) {
                finish();
                return;
            }
            timer = setTimeout(run, delay);
            stopOnline = addOnlineRetryListener(() => {
                if (stillWanted()) run();
                else finish();
            });
        });
    };
    img.dataset.mediaHealing = "1";
    run();
}

// ── Token guard ─────────────────────────────────────────────────────────────
// Without a service worker that adds the token (Tor Browser, Brave with
// workers off, a page the worker doesn't control yet), any element that
// requests our authed media by itself gets a 401. The healer above recovers
// an <img> after that, but costs a second request and shows a broken image
// meanwhile. So, while the worker can't add the token, every way such a URL
// reaches an element is intercepted: the `src` / `poster` properties,
// setAttribute, and (through sanitizeMatrixHtml's deferSrc and
// guardInertImages) parsed HTML. The element gets a placeholder, the media is
// fetched with the token (with the healer's retries) and the blob swapped in.
// Reading `src` back still gives the URL the page set.

/**
 * What the guard did to an element's attribute: the URL the page set, what
 * the attribute really holds for it (placeholder, blob, or null for none),
 * and whether the token fetch is still running.
 */
interface GuardEntry {
    url: string;
    raw: string | null;
    pending: boolean;
}
const guardState = new WeakMap<Element, Map<string, GuardEntry>>();
let rawImgSrc: PropertyDescriptor | undefined;

function guardedAttr(el: Element, name: string): string | null {
    const n = name.toLowerCase();
    if (el instanceof HTMLImageElement) return n === "src" ? "src" : null;
    if (el instanceof HTMLVideoElement && n === "poster") return "poster";
    if (el instanceof HTMLMediaElement) return n === "src" ? "src" : null;
    return null;
}

/** Whether the attribute is a player's own media, not an image. */
function isPlayerSrc(el: Element, attr: string): boolean {
    return attr === "src" && el instanceof HTMLMediaElement;
}

/** Whether the element must not request this URL itself. */
function needsTokenFetch(value: unknown): value is string {
    if (typeof value !== "string" || !value) return false;
    // Not a dependency of whatever effect is setting the attribute.
    return untrack(() => !swMediaAuth.ready) && isAuthedMediaUrl(value);
}

let rawSetAttribute: typeof Element.prototype.setAttribute =
    Element.prototype.setAttribute;
let rawRemoveAttribute: typeof Element.prototype.removeAttribute =
    Element.prototype.removeAttribute;
let rawGetAttribute: typeof Element.prototype.getAttribute =
    Element.prototype.getAttribute;

function setRaw(el: Element, attr: string, value: string | null): void {
    if (value === null) rawRemoveAttribute.call(el, attr);
    else rawSetAttribute.call(el, attr, value);
}

/** The guard's entry for `attr` if the attribute still holds what it set. */
function liveEntry(el: Element, attr: string): GuardEntry | undefined {
    const entry = guardState.get(el)?.get(attr);
    if (!entry) return undefined;
    return rawGetAttribute.call(el, attr) === entry.raw ? entry : undefined;
}

/**
 * Take over `value` for `el`'s `attr` if the element can't load it itself.
 * Returns false when the caller should set it as usual.
 */
function guardAssign(el: Element, attr: string, value: unknown): boolean {
    const state = guardState.get(el);
    // createMediaRetry's elements fetch with the token themselves.
    if (el.hasAttribute("data-own-retry") || !needsTokenFetch(value)) {
        state?.delete(attr);
        return false;
    }
    const url = new URL(value, location.href).href;
    // Already showing (or fetching) this URL: setting it again changes nothing.
    if (liveEntry(el, attr)?.url === url) return true;
    const map = state ?? new Map<string, GuardEntry>();
    if (!state) guardState.set(el, map);
    if (el instanceof HTMLImageElement) el.dataset.mediaHealed = url;
    const ready = healCache.peek(healKey(url, isPlayerSrc(el, attr)));
    if (ready) {
        map.set(attr, { url, raw: ready, pending: false });
        setRaw(el, attr, ready);
        return true;
    }
    // A transparent pixel keeps an <img> laid out (and any poster painted
    // behind it); its load event is hidden, see installMediaTokenGuard.
    const entry: GuardEntry = {
        url,
        raw: el instanceof HTMLImageElement ? BLANK_GIF : null,
        pending: true,
    };
    map.set(attr, entry);
    setRaw(el, attr, entry.raw);
    fetchForGuard(el, attr, entry);
    return true;
}

function fetchForGuard(el: Element, attr: string, entry: GuardEntry): void {
    let attempt = 0;
    let wasConnected = el.isConnected;
    let stopOnline: (() => void) | null = null;
    const stillWanted = () => {
        if (el.isConnected) wasConnected = true;
        else if (wasConnected) return false;
        return guardState.get(el)?.get(attr) === entry && entry.pending;
    };
    const settle = (value: string) => {
        stopOnline?.();
        stopOnline = null;
        entry.raw = value;
        entry.pending = false;
        setRaw(el, attr, value);
    };
    const run = () => {
        stopOnline?.();
        stopOnline = null;
        if (!stillWanted()) return;
        healedBlobResult(entry.url, isPlayerSrc(el, attr)).then((res) => {
            if (!stillWanted()) return;
            if (res.url !== null) {
                settle(res.url);
                return;
            }
            const delay = mediaRetryDelayMs(attempt++, res);
            if (delay === null) {
                // Out of tries: the URL itself, so an <img> shows its alt
                // text. mediaHealed keeps the error healer off it.
                settle(entry.url);
                return;
            }
            const timer = setTimeout(run, delay);
            stopOnline = addOnlineRetryListener(() => {
                clearTimeout(timer);
                run();
            });
        });
    };
    run();
}

/**
 * For sanitizeMatrixHtml's deferSrc: an image the `<img>` must not request
 * itself, because no service worker will add the token and it would 401.
 */
export function deferForToken(url: string): boolean {
    return needsTokenFetch(url);
}

/**
 * Run the guard over `<img>`s parsed into an inert fragment (a <template>'s
 * content) before it is put in the page, so none of them requests a URL that
 * would 401. For HTML that is not sanitized with deferSrc.
 */
export function guardInertImages(root: ParentNode): void {
    for (const img of Array.from(root.querySelectorAll("img"))) {
        const src = img.getAttribute("src");
        if (src) guardAssign(img, "src", src);
    }
}

function patchProperty(
    proto: object | undefined,
    prop: string,
    attr: string,
): void {
    if (!proto) return;
    const desc = Object.getOwnPropertyDescriptor(proto, prop);
    if (!desc?.get || !desc.set) return;
    if (proto === HTMLImageElement.prototype) rawImgSrc = desc;
    Object.defineProperty(proto, prop, {
        ...desc,
        get(this: Element) {
            return liveEntry(this, attr)?.url ?? desc.get!.call(this);
        },
        set(this: Element, value: unknown) {
            if (!guardAssign(this, attr, value)) desc.set!.call(this, value);
        },
    });
}

let guardInstalled = false;
export function installMediaTokenGuard(): void {
    if (guardInstalled || typeof document === "undefined") return;
    guardInstalled = true;
    patchProperty(globalThis.HTMLImageElement?.prototype, "src", "src");
    patchProperty(globalThis.HTMLMediaElement?.prototype, "src", "src");
    patchProperty(globalThis.HTMLVideoElement?.prototype, "poster", "poster");
    const originalSetAttribute = Element.prototype.setAttribute;
    rawSetAttribute = originalSetAttribute;
    Element.prototype.setAttribute = function (
        this: Element,
        name: string,
        value: string,
    ) {
        const attr = guardedAttr(this, name);
        if (attr && guardAssign(this, attr, value)) return;
        originalSetAttribute.call(this, name, value);
    };
    const originalRemoveAttribute = Element.prototype.removeAttribute;
    rawRemoveAttribute = originalRemoveAttribute;
    Element.prototype.removeAttribute = function (this: Element, name: string) {
        const attr = guardedAttr(this, name);
        if (attr) guardState.get(this)?.delete(attr);
        originalRemoveAttribute.call(this, name);
    };
    // Reads give back the URL the page set, as they would with the worker.
    const originalGetAttribute = Element.prototype.getAttribute;
    rawGetAttribute = originalGetAttribute;
    Element.prototype.getAttribute = function (this: Element, name: string) {
        const attr = guardedAttr(this, name);
        const entry = attr ? liveEntry(this, attr) : undefined;
        return entry ? entry.url : originalGetAttribute.call(this, name);
    };
    // The placeholder's load is not the image's: keep it from the page's own
    // load handlers (a picker would drop its poster for a blank pixel). On
    // the document: a load event never propagates up to the window.
    document.addEventListener(
        "load",
        (e) => {
            const img = e.target;
            if (!(img instanceof HTMLImageElement)) return;
            // An image the sanitizer deferred: start on its real URL now.
            const deferred = rawGetAttribute.call(img, DEFERRED_SRC_ATTR);
            if (deferred) {
                rawRemoveAttribute.call(img, DEFERRED_SRC_ATTR);
                if (!guardAssign(img, "src", deferred)) {
                    // The worker can add the token by now: load it directly.
                    rawImgSrc?.set?.call(img, deferred);
                }
                e.stopImmediatePropagation();
                return;
            }
            if (liveEntry(img, "src")?.pending) e.stopImmediatePropagation();
        },
        true,
    );
}
