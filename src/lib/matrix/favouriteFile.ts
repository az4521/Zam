// Favourites of uploaded GIFs and videos. An encrypted upload has no plain URL, and its
// decryption key lives only in the message event, so the favourite stores a
// pointer to that event instead of the media. An unencrypted upload is keyed by
// an authenticated homeserver URL, which nothing can preview from the URL
// alone. The picker resolves either back to the bytes to show a tile and, when
// picked, to attach the GIF as a file.

import { fetchSingleEvent } from "$lib/matrix/client";
import {
    fetchAttachmentBlob,
    fetchDecryptedAttachmentBlob,
    mxcToHttp,
} from "$lib/matrix/media";
import type { EncryptedFileInfo } from "$lib/utils/decryptAttachment";
import { parseMxc } from "$lib/utils/mxcUri";
import { safeDimension } from "$lib/utils/mediaDimensions";
import { GIF_VIDEO_INFO_FLAGS, isGifVideoInfo } from "$lib/utils/gifVideo";
import { extensionForMime, withExtension } from "$lib/utils/saveFile";
import { videoPoster } from "$lib/utils/roomMedia";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";

export interface EventFavouriteSource {
    roomId: string;
    eventId: string;
}

/** The `url` a favourite pointing at an event is keyed by. Not fetchable:
 *  everything that touches a favourite's url must check `source` first. */
export function eventFavouriteKey(source: EventFavouriteSource): string {
    return `matrix-event:${source.roomId}/${source.eventId}`;
}

/** Account data is untrusted on read: accept only a well-formed pointer. */
export function parseEventFavouriteSource(
    raw: unknown,
): EventFavouriteSource | undefined {
    if (!raw || typeof raw !== "object") return undefined;
    const { roomId, eventId } = raw as Record<string, unknown>;
    if (typeof roomId !== "string" || typeof eventId !== "string") {
        return undefined;
    }
    if (!roomId.startsWith("!") || !eventId.startsWith("$")) return undefined;
    return { roomId, eventId };
}

/** An EncryptedFile, as an event's `file` carries it. */
export type EncryptedFileLike = EncryptedFileInfo & { url: string };

/**
 * The media behind a favourite, in the shape a new event needs to point at it
 * again without uploading. Exactly one of `url` (plaintext media) or `file`
 * (encrypted media) is set. Built only from checked fields (see the sanitisers
 * below), never from raw event content.
 */
export interface ReusableMedia {
    url?: string;
    file?: EncryptedFileLike;
    /** mimetype, size, w, h and the thumbnail fields the source event had. */
    info: Record<string, unknown>;
}

/** Files built by the functions below, keyed by the File they came with. A
 *  WeakMap so a dropped File takes its entry with it. */
const reusableMedia = new WeakMap<File, ReusableMedia>();

/** Files that came from a starred GIF video (m.video with fi.mau.* flags),
 *  even when reuse metadata is absent (e.g. an encrypted-room favourite pasted
 *  or sent into a plaintext room where bytes are uploaded afresh). */
const favouriteGifVideo = new WeakSet<File>();

/** The media a favourite File still points at, or undefined when it is only
 *  bytes (a file from anywhere else, or a favourite whose media is unknown). */
export function reusableMediaOfFile(file: File): ReusableMedia | undefined {
    return reusableMedia.get(file);
}

/** Whether a favourite File should default to "Play as GIF" when queued. */
export function filePlayAsGif(file: File): boolean {
    return (
        favouriteGifVideo.has(file) ||
        isGifVideoInfo(reusableMedia.get(file)?.info)
    );
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

function stringField(value: unknown): string | undefined {
    return typeof value === "string" ? value : undefined;
}

/** An mxc URI, or undefined. Strict-parsed like every other mxc we accept. */
function mxcField(value: unknown): string | undefined {
    return typeof value === "string" && parseMxc(value) ? value : undefined;
}

/** A positive finite number (a byte count), or undefined. */
function sizeField(value: unknown): number | undefined {
    return typeof value === "number" && Number.isFinite(value) && value > 0
        ? value
        : undefined;
}

/**
 * An untrusted EncryptedFile, copied field by field. Anything the decryption
 * needs that is missing or the wrong type makes the whole file unusable, so
 * the caller falls back to uploading the bytes.
 */
function sanitiseEncryptedFile(raw: unknown): EncryptedFileLike | undefined {
    if (!isRecord(raw)) return undefined;
    const url = mxcField(raw.url);
    const iv = stringField(raw.iv);
    const key = raw.key;
    const hashes = raw.hashes;
    if (!url || !iv || !isRecord(key) || !isRecord(hashes)) return undefined;
    const k = stringField(key.k);
    const sha256 = stringField(hashes.sha256);
    if (k === undefined || sha256 === undefined) return undefined;

    const fileKey: EncryptedFileInfo["key"] = { k };
    const kty = stringField(key.kty);
    const alg = stringField(key.alg);
    if (kty !== undefined) fileKey.kty = kty;
    if (alg !== undefined) fileKey.alg = alg;
    if (typeof key.ext === "boolean") fileKey.ext = key.ext;

    const fileHashes: EncryptedFileInfo["hashes"] = { sha256 };
    for (const [alg, value] of Object.entries(hashes)) {
        const hash = stringField(value);
        if (hash !== undefined) fileHashes[alg] = hash;
    }

    const v = stringField(raw.v);
    return {
        url,
        key: fileKey,
        iv,
        hashes: fileHashes,
        ...(v !== undefined ? { v } : {}),
    };
}

/** Whether a mimetype is one the picker reuses: an image or a video. */
export function isReusableMediaType(mimetype: string): boolean {
    return mimetype.startsWith("image/") || mimetype.startsWith("video/");
}

/**
 * The `info` a reused encrypted image or video keeps: what sendFile would have
 * written for it. Null unless the source says it is an image or a video, since
 * the picker only reuses those. Thumbnail fields follow the media:
 * `thumbnail_file` goes with an encrypted original, as in an encrypted room's
 * own uploads.
 */
function sanitiseEncryptedMediaInfo(
    raw: unknown,
): Record<string, unknown> | undefined {
    if (!isRecord(raw)) return undefined;
    const mimetype = stringField(raw.mimetype);
    if (mimetype === undefined || !isReusableMediaType(mimetype)) {
        return undefined;
    }
    const info: Record<string, unknown> = { mimetype };
    const size = sizeField(raw.size);
    const w = safeDimension(raw.w);
    const h = safeDimension(raw.h);
    if (size !== undefined) info.size = size;
    if (w !== null) info.w = w;
    if (h !== null) info.h = h;
    // A video's length in ms, as m.video carries it.
    const duration = sizeField(raw.duration);
    if (duration !== undefined && mimetype.startsWith("video/")) {
        info.duration = Math.round(duration);
    }
    if (mimetype.startsWith("video/") && isGifVideoInfo(raw)) {
        Object.assign(info, GIF_VIDEO_INFO_FLAGS);
    }

    const thumbFile = sanitiseEncryptedFile(raw.thumbnail_file);
    if (thumbFile) {
        info.thumbnail_file = thumbFile;
        if (isRecord(raw.thumbnail_info)) {
            info.thumbnail_info = sanitiseThumbnailInfo(raw.thumbnail_info);
        }
    }
    return info;
}

function sanitiseThumbnailInfo(raw: Record<string, unknown>) {
    const info: Record<string, unknown> = {};
    const mimetype = stringField(raw.mimetype);
    const w = safeDimension(raw.w);
    const h = safeDimension(raw.h);
    const size = sizeField(raw.size);
    if (mimetype !== undefined) info.mimetype = mimetype;
    if (w !== null) info.w = w;
    if (h !== null) info.h = h;
    if (size !== undefined) info.size = size;
    return info;
}

/** Reusable media for a favourite's source event, or undefined when the event
 *  has no encrypted image or video worth reusing. */
function encryptedReusableMedia(content: {
    file?: unknown;
    info?: unknown;
}): ReusableMedia | undefined {
    const file = sanitiseEncryptedFile(content.file);
    const info = sanitiseEncryptedMediaInfo(content.info);
    return file && info ? { file, info } : undefined;
}

interface EventFavourite {
    /** Object URL of the decrypted GIF. */
    url: string;
    /** The media to reuse, when the event's file can be trusted. */
    reuse: ReusableMedia | undefined;
    /** The file name the event was sent with. Untrusted: see favouriteFileName. */
    name: string | undefined;
    /** Whether the source event was a GIF video (fi.mau.* flags). */
    gif: boolean;
}

/** The file name an event was sent with, as MessageItem reads it: `filename`
 *  when there is one (a caption is present), else `body`. */
function eventFileName(content: {
    filename?: unknown;
    body?: unknown;
}): string | undefined {
    return stringField(content.filename) || stringField(content.body);
}

const MAX_EVENT_FAVOURITES = 32;
const MAX_EVENT_FAVOURITE_BYTES = 48 * 1024 * 1024;

interface EventFavouriteCacheEntry {
    promise: Promise<EventFavourite | null>;
    url?: string;
    bytes: number;
    settled: boolean;
}

const eventFavourites = new Map<string, EventFavouriteCacheEntry>();
/** Object URLs of settled loads, revoked on eviction or session teardown. */
const eventFavouriteUrls = new Set<string>();
let eventFavouriteBytes = 0;
/** Bumped on teardown so a load still in flight revokes its own URL. */
let eventFavouriteGeneration = 0;

function evictEventFavourites(spare?: string): void {
    if (
        eventFavourites.size <= MAX_EVENT_FAVOURITES &&
        eventFavouriteBytes <= MAX_EVENT_FAVOURITE_BYTES
    ) {
        return;
    }
    for (const [k, entry] of eventFavourites) {
        if (
            eventFavourites.size <= MAX_EVENT_FAVOURITES &&
            eventFavouriteBytes <= MAX_EVENT_FAVOURITE_BYTES
        ) {
            break;
        }
        if (k === spare || !entry.settled) continue;
        eventFavourites.delete(k);
        eventFavouriteBytes -= entry.bytes;
        if (entry.url) {
            eventFavouriteUrls.delete(entry.url);
            URL.revokeObjectURL(entry.url);
        }
    }
}

onSessionTeardown(() => {
    eventFavouriteGeneration++;
    for (const url of eventFavouriteUrls) URL.revokeObjectURL(url);
    eventFavouriteUrls.clear();
    eventFavourites.clear();
    eventFavouriteBytes = 0;
});

/** Event reads in flight, so a tile's poster and its file share one. */
const eventReads = new Map<string, ReturnType<typeof fetchSingleEvent>>();
function readFavouriteEvent(source: EventFavouriteSource) {
    const key = eventFavouriteKey(source);
    const running = eventReads.get(key);
    if (running) return running;
    const read = fetchSingleEvent(source.roomId, source.eventId);
    eventReads.set(key, read);
    const forget = () => {
        if (eventReads.get(key) === read) eventReads.delete(key);
    };
    read.then(forget, forget);
    return read;
}

/** The event a favourite points at: its decrypted GIF and reusable media. Null
 *  when the event is gone or can't be decrypted. Shared across tiles and
 *  picks, so the event is fetched once; failures aren't cached. Bounded LRU
 *  with URL revocation on eviction and full release on session teardown. */
function loadEventFavourite(
    source: EventFavouriteSource,
): Promise<EventFavourite | null> {
    const key = eventFavouriteKey(source);
    const existing = eventFavourites.get(key);
    if (existing) {
        eventFavourites.delete(key);
        eventFavourites.set(key, existing);
        return existing.promise;
    }
    const generation = eventFavouriteGeneration;
    const entry: EventFavouriteCacheEntry = {
        promise: Promise.resolve(null),
        bytes: 0,
        settled: false,
    };
    entry.promise = (async () => {
        const ev = await readFavouriteEvent(source);
        const content = ev?.getContent() as
            | {
                  file?: Parameters<typeof fetchDecryptedAttachmentBlob>[0];
                  info?: { mimetype?: string; size?: unknown };
                  filename?: unknown;
                  body?: unknown;
              }
            | undefined;
        if (!content?.file) {
            entry.settled = true;
            evictEventFavourites(key);
            return null;
        }
        const url = await fetchDecryptedAttachmentBlob(
            content.file,
            content.info?.mimetype ?? "image/gif",
        );
        if (
            generation !== eventFavouriteGeneration ||
            eventFavourites.get(key) !== entry
        ) {
            // The session ended while this was loading: nothing will
            // release this URL, so release it now.
            URL.revokeObjectURL(url);
            return null;
        }
        const bytes = sizeField(content.info?.size) ?? 0;
        entry.url = url;
        entry.bytes = bytes;
        entry.settled = true;
        eventFavouriteBytes += bytes;
        eventFavouriteUrls.add(url);
        evictEventFavourites(key);
        return {
            url,
            reuse: encryptedReusableMedia(content),
            name: eventFileName(content),
            gif: isGifVideoInfo(content.info),
        };
    })().catch(() => {
        if (eventFavourites.get(key) === entry) eventFavourites.delete(key);
        return null;
    });
    eventFavourites.set(key, entry);
    return entry.promise;
}

/** Object URL of the pointed-at GIF, or null when the event is gone or can't
 *  be decrypted. Shared across tiles; failures aren't cached. */
export function resolveEventFavouriteUrl(
    source: EventFavouriteSource,
): Promise<string | null> {
    return loadEventFavourite(source).then((found) => found?.url ?? null);
}

/** An object URL of the thumbnail a favourited video was sent with, or null
 *  when it has none. The caller owns the URL and revokes it. */
export async function resolveEventFavouritePoster(
    source: EventFavouriteSource,
): Promise<string | null> {
    try {
        const ev = await readFavouriteEvent(source);
        const poster = videoPoster(ev?.getContent());
        if (!poster) return null;
        if (poster.kind === "plain")
            return await resolveMediaPoster(poster.mxc);
        return await fetchDecryptedAttachmentBlob(
            poster.file,
            poster.mimetype ?? "image/jpeg",
        );
    } catch {
        return null;
    }
}

/** The same for a plaintext video, from the poster URL it was starred with. */
export async function resolveMediaPoster(
    url: string | undefined,
): Promise<string | null> {
    const http = url && matrixMediaMxc(url) ? homeserverMediaUrl(url) : null;
    if (!http) return null;
    try {
        return await fetchAttachmentBlob(http);
    } catch {
        return null;
    }
}

/** The object URL of a favourite already loaded this session, read without
 *  waiting, or null when it has not settled. Lets a tile paint at once. */
export function cachedEventFavouriteUrl(
    source: EventFavouriteSource,
): string | null {
    const entry = eventFavourites.get(eventFavouriteKey(source));
    return entry?.settled && entry.url ? entry.url : null;
}

/** The pointed-at GIF as a File, ready to attach to the composer. Carries the
 *  source event's media for reuse when it has some, and its file name. */
export async function eventFavouriteFile(
    source: EventFavouriteSource,
    playAsGifHint = false,
): Promise<File | null> {
    const found = await loadEventFavourite(source);
    if (!found) return null;
    const file = favouriteAsFile(
        await (await fetch(found.url)).blob(),
        found.name,
    );
    if (found.reuse) reusableMedia.set(file, found.reuse);
    if ((found.gif || playAsGifHint) && file.type.startsWith("video/")) {
        favouriteGifVideo.add(file);
    }
    return file;
}

/** The longest file name kept, in characters. */
const MAX_FILE_NAME = 255;

/**
 * The name a favourite is attached as: the name it was starred with when that
 * is usable, else "favourite" with an extension for the bytes' type. Account
 * data is untrusted on read, so the name has its path separators and control
 * characters removed and is capped in length first. Its extension is then made
 * to match the bytes: a GIF starred as "cat.gif" and sent as WebP must not go
 * out as "cat.gif".
 */
export function favouriteFileName(name: unknown, type: string): string {
    const fallback = withExtension("favourite", type);
    const cleaned =
        typeof name === "string"
            ? name.replace(/[\\/\u0000-\u001f\u007f]/g, "").trim()
            : "";
    // Only dots would name a relative path, not a file.
    if (!cleaned || /^\.+$/.test(cleaned)) return fallback;

    const ext = extensionForMime(type);
    if (!ext) return cleaned.slice(0, MAX_FILE_NAME);
    const dot = /\.([a-z0-9]{2,5})$/i.exec(cleaned);
    const given = dot?.[1].toLowerCase();
    const keepsExt = given === ext || (ext === "jpg" && given === "jpeg");
    const stem = dot ? cleaned.slice(0, dot.index) : cleaned;
    if (!stem.trim()) return fallback;
    // The cap trims the stem, so an extension survives a long name.
    const suffix = keepsExt && dot ? dot[0] : `.${ext}`;
    return stem.slice(0, MAX_FILE_NAME - suffix.length) + suffix;
}

/** A favourite's bytes as a File named for what they are: a starred PNG or
 *  WebP sent as "favourite.gif" was misnamed on every other client. */
function favouriteAsFile(blob: Blob, name?: unknown): File {
    const type = blob.type || "image/gif";
    return new File([blob], favouriteFileName(name, type), { type });
}

/** A Matrix media download path, with any homeserver base prefix in front. */
const MEDIA_DOWNLOAD_RE =
    /^(?:.*\/)?_matrix\/(?:client\/v1\/media|media\/v3)\/download\/([^/]+)\/([^/?#]+)\/?$/;

/**
 * The `mxc://` content URI a Matrix media download URL names, whichever
 * homeserver that URL points at. Both the authenticated (`client/v1`) and
 * legacy (`media/v3`) download paths are accepted.
 *
 * A favourite created on another account or homeserver still names the media
 * itself in its URL, so the picker must not be limited to its own origin.
 * Account data is untrusted on read: both segments are strict-parsed back into
 * an mxc, which rejects path traversal and anything outside the spec grammar.
 */
export function matrixMediaMxc(url: string): string | null {
    if (url.startsWith("mxc://")) return parseMxc(url) ? url : null;
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return null;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
        return null;
    const match = MEDIA_DOWNLOAD_RE.exec(parsed.pathname);
    if (!match) return null;
    let serverName: string;
    let mediaId: string;
    try {
        serverName = decodeURIComponent(match[1]);
        mediaId = decodeURIComponent(match[2]);
    } catch {
        return null;
    }
    const mxc = `mxc://${serverName}/${mediaId}`;
    return parseMxc(mxc) ? mxc : null;
}

/** Our homeserver's download URL for the media `url` names, on whatever
 *  homeserver that URL happens to sit. Null when `url` is not Matrix media, so
 *  the caller leaves it alone. */
function homeserverMediaUrl(url: string): string | null {
    const mxc = matrixMediaMxc(url);
    return mxc ? mxcToHttp(mxc) : null;
}

/** This session's homeserver download URL for the Matrix media `url` names,
 *  or null when it names none. For streaming a favourite video's tile. */
export function favouriteMediaHttpUrl(url: string): string | null {
    return homeserverMediaUrl(url);
}

/**
 * The URL a favourite's tile loads `url` from. A Matrix media URL is stored
 * as it was when starred: on another account's homeserver, or the legacy
 * unauthenticated `media/v3` path. The service worker only authenticates this
 * session's `client/v1` media, so such a URL loads as a broken image; it is
 * rewritten to this homeserver's download URL. Anything else is left alone.
 */
export function favouriteTileUrl(url: string): string;
export function favouriteTileUrl(url: string | undefined): string | undefined;
export function favouriteTileUrl(url: string | undefined): string | undefined {
    if (!url) return url;
    return homeserverMediaUrl(url) ?? homeserverThumbnailUrl(url) ?? url;
}

const MEDIA_THUMBNAIL_RE =
    /^(?:.*\/)?_matrix\/(?:client\/v1\/media|media\/v3)\/thumbnail\/([^/]+)\/([^/?#]+)\/?$/;

/** This homeserver's authenticated thumbnail URL for a stored Matrix
 *  thumbnail URL (either path, any homeserver), keeping its size. Null when
 *  `url` is not one. */
function homeserverThumbnailUrl(url: string): string | null {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return null;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
        return null;
    const match = MEDIA_THUMBNAIL_RE.exec(parsed.pathname);
    if (!match) return null;
    let mxc: string;
    try {
        mxc = `mxc://${decodeURIComponent(match[1])}/${decodeURIComponent(match[2])}`;
    } catch {
        return null;
    }
    if (!parseMxc(mxc)) return null;
    const size = (k: string) => {
        const n = Number(parsed.searchParams.get(k));
        return Number.isInteger(n) && n > 0 && n <= 4096 ? n : null;
    };
    const width = size("width") ?? 800;
    const height = size("height") ?? width;
    const method =
        parsed.searchParams.get("method") === "crop" ? "crop" : "scale";
    return mxcToHttp(mxc, width, height, method);
}

/** Whether `url` names Matrix media the picker can fetch through this
 *  session's homeserver. */
export function isMatrixMediaUrl(url: string): boolean {
    return !!homeserverMediaUrl(url);
}

/** Whether `url` is a Matrix download or thumbnail URL, as a tile loads one. */
export function isHomeserverPictureUrl(url: string): boolean {
    return !!(homeserverMediaUrl(url) ?? homeserverThumbnailUrl(url));
}

/** The file at a Matrix media URL, ready to attach to the composer. Used for
 *  a GIF starred from an unencrypted room: sending its URL only produced a
 *  dead link, so the picker attaches the bytes instead. A URL from another
 *  homeserver is rewritten to ours, which fetches the media over federation.
 *
 *  The file carries the media's mxc for reuse when its bytes are an image or a
 *  video, so sending it re-points at the media rather than uploading the bytes
 *  again. `width`/`height` are the favourite's stored size, used only if
 *  usable. `name` is the file name it was starred with, if any. `thumbnail` is
 *  a video favourite's poster URL; the poster is kept when it names Matrix
 *  media, so the resent video keeps its thumbnail. */
export async function mediaUrlFavouriteFile(
    url: string,
    width?: unknown,
    height?: unknown,
    name?: unknown,
    thumbnail?: unknown,
    playAsGif = false,
): Promise<File | null> {
    const httpUrl = homeserverMediaUrl(url);
    if (!httpUrl) return null;
    const mxc = matrixMediaMxc(url);
    const objectUrl = await fetchAttachmentBlob(httpUrl);
    try {
        const blob = await (await fetch(objectUrl)).blob();
        const file = favouriteAsFile(blob, name);
        const isVideoGif = playAsGif && blob.type.startsWith("video/");
        if (isVideoGif) favouriteGifVideo.add(file);
        // Judged on the bytes' own type: favouriteAsFile labels an untyped blob
        // as a GIF, which is not something the server vouches for.
        if (mxc && isReusableMediaType(blob.type)) {
            const w = safeDimension(width);
            const h = safeDimension(height);
            const thumbMxc =
                blob.type.startsWith("video/") && typeof thumbnail === "string"
                    ? matrixMediaMxc(thumbnail)
                    : null;
            reusableMedia.set(file, {
                url: mxc,
                info: {
                    mimetype: blob.type,
                    size: blob.size,
                    ...(w !== null && h !== null ? { w, h } : {}),
                    ...(thumbMxc ? { thumbnail_url: thumbMxc } : {}),
                    ...(isVideoGif ? GIF_VIDEO_INFO_FLAGS : {}),
                },
            });
        }
        return file;
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
