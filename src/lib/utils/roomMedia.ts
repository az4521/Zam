/**
 * Pure helpers for the room media browser: deciding what counts as a piece of
 * media, what to ask the server for, and how to page through the results.
 *
 * Kept free of any matrix-js-sdk import so it stays unit-testable; events are
 * handed in as the plain shape `/messages` returns (see MediaSourceEvent).
 */

import { t } from "$lib/i18n";
import { formatCallDuration } from "./callDuration";
import type { EncryptedFileInfo } from "./decryptAttachment";
import { thumbnailPrefixLength } from "./thumbnailPrefix";
import { isOversizedImage, type ImageLimits } from "./oversizedImage";
import { galleryItems, isGalleryContent } from "./gallery";
import { isGifVideoInfo, isSequenceContent } from "./gifVideo";
import { displayMsgtype } from "./attachmentMime";
import { parseWidgetLaunch } from "./widgetLaunch";

export type MediaKind = "image" | "video" | "file" | "audio";

/** A validated encrypted file reference. */
export type EncryptedFileRef = EncryptedFileInfo & { url: string };

/** Source for a media item: either a plain mxc URI or an encrypted file. */
export type MediaSource =
    | { kind: "plain"; mxc: string }
    | { kind: "encrypted"; file: EncryptedFileRef; mimetype: string | null };

/** The kinds the lightbox can actually display. */
export type MediaViewerKind = "image" | "video";

/** One row/tile in the media browser. `url` is still an mxc: URI — the caller
 *  converts it with `mxcToHttp` at render time. */
export interface RoomMediaItem {
    eventId: string;
    sender: string;
    ts: number;
    kind: MediaKind;
    /** Display name: MSC2530 filename, else body, else a generic kind label. */
    name: string;
    /** mxc: URI of the full-resolution media (or ciphertext URL for encrypted). */
    url: string;
    /** mxc: URI of a server-supplied thumbnail (videos usually have one). */
    thumbnailUrl: string | null;
    mimetype: string | null;
    size: number | null;
    /** `info.duration` in milliseconds — video/audio only, and optional, so it
     *  is null far more often than not. */
    durationMs: number | null;
    /** True when this attachment is encrypted (content.file instead of content.url). */
    encrypted?: boolean;
    /** The EncryptedFile metadata when encrypted is true. */
    encryptedFile?: {
        url: string;
        key: {
            k: string;
            alg?: string;
            kty?: string;
            ext?: boolean;
            key_ops?: string[];
        };
        iv: string;
        hashes: { sha256: string };
        v?: string;
    };
    /** Encrypted thumbnail file for videos/images. */
    encryptedThumbnailFile?: EncryptedFileRef;
    /** Mimetype of the thumbnail. */
    thumbnailMimetype?: string | null;
    /** The length of a Zam prefix thumbnail (utils/thumbnailPrefix.ts), or
     *  null for an ordinary thumbnail. */
    thumbnailPrefix?: number | null;
    /** Index inside an MSC4274 gallery; absent for a single-media event. */
    itemIndex?: number;
    /** `info.w` / `info.h` as sent (untrusted: read through safeDimension).
     *  Absent on items indexed before they were recorded. */
    w?: number;
    h?: number;
    /** A video sent as a GIF (fi.mau.gif / fi.mau.autoplay): opens muted and
     *  looping, like the timeline plays it. */
    gif?: boolean;
    /** A widget launch message (moe.crafty.widget_launch): a game or widget
     *  invite, hidden from the media browser when the user opts out. */
    widgetLaunch?: boolean;
}

/** The minimum an event has to expose to be considered. Deliberately loose so
 *  both raw `/messages` JSON and an unwrapped MatrixEvent can be passed. */
export interface MediaSourceEvent {
    eventId: string | null | undefined;
    sender: string | null | undefined;
    ts: number | null | undefined;
    type: string | null | undefined;
    content: Record<string, unknown> | null | undefined;
}

const KIND_BY_MSGTYPE: Record<string, MediaKind> = {
    "m.image": "image",
    "m.video": "video",
    "m.file": "file",
    "m.audio": "audio",
};

const FALLBACK_NAME: Record<MediaKind, string> = {
    image: t("roomMedia.image"),
    video: t("roomMedia.video"),
    file: t("roomMedia.file"),
    audio: t("roomMedia.audio"),
};

function str(value: unknown): string | null {
    return typeof value === "string" && value.length > 0 ? value : null;
}

function mxc(value: unknown): string | null {
    const s = str(value);
    return s !== null && s.startsWith("mxc://") ? s : null;
}

/**
 * Validate an untrusted `file` object as a Matrix EncryptedFile. Returns a
 * typed ref when all required fields are present and valid, or null when any
 * field is missing, malformed, or the url is not an mxc URI.
 */
export function encryptedFileRef(value: unknown): EncryptedFileRef | null {
    if (typeof value !== "object" || value === null) return null;
    const file = value as Record<string, unknown>;

    const url = mxc(file.url);
    if (url === null) return null;

    const key =
        typeof file.key === "object" && file.key !== null
            ? (file.key as Record<string, unknown>)
            : null;
    if (!key || typeof key.k !== "string" || key.k === "") return null;

    const iv = str(file.iv);
    if (iv === null) return null;

    const hashes =
        typeof file.hashes === "object" && file.hashes !== null
            ? (file.hashes as Record<string, unknown>)
            : null;
    if (!hashes || typeof hashes.sha256 !== "string" || hashes.sha256 === "")
        return null;

    return {
        url,
        key: {
            k: key.k,
            alg: typeof key.alg === "string" ? key.alg : undefined,
            kty: typeof key.kty === "string" ? key.kty : undefined,
            ext: typeof key.ext === "boolean" ? key.ext : undefined,
            key_ops: Array.isArray(key.key_ops) ? key.key_ops : undefined,
        },
        iv,
        hashes: { sha256: hashes.sha256 },
        v: str(file.v) ?? undefined,
    };
}

/**
 * The source for a `<video>` element given `m.video` content: encrypted file,
 * plain mxc, or null. A present-but-invalid `file` with a valid `url` falls
 * back to the plain url; invalid file and no url → null.
 *
 * The caller MUST render a NON-interactive "unavailable" state for null
 * instead of the play card: an affordance that can never resolve a source is
 * indistinguishable from a dead click, which is precisely how a missing source
 * gets reported as "videos cannot be played at all".
 *
 * Note what this deliberately does NOT require: a thumbnail, a duration, or any
 * `info` at all. Bridged video (OOYE/Discord) arrives as `{w, h, mimetype,
 * size}` and nothing else, and is perfectly playable.
 */
export function videoSource(
    content: Record<string, unknown> | null | undefined,
): MediaSource | null {
    if (!content) return null;

    const file =
        typeof content.file === "object" && content.file !== null
            ? content.file
            : null;
    const encFile = file ? encryptedFileRef(file) : null;

    if (encFile !== null) {
        const info =
            typeof content.info === "object" && content.info !== null
                ? (content.info as Record<string, unknown>)
                : {};
        const mimetype = str(info.mimetype);
        return { kind: "encrypted", file: encFile, mimetype };
    }

    const plainMxc = mxc(content.url);
    if (plainMxc !== null) {
        return { kind: "plain", mxc: plainMxc };
    }

    return null;
}

/**
 * The poster source for a video: encrypted thumbnail_file, plain thumbnail_url,
 * or null. An invalid thumbnail_file falls back to thumbnail_url; both
 * invalid/missing → null, and the caller renders a placeholder WITHOUT issuing
 * any request at all.
 *
 * NEVER the video's own url/file. Asking the thumbnail endpoint for a video is
 * not a harmless miss: continuwuity answers it with the original file (200
 * video/mp4), so an <img> pointed there downloads the whole video before the
 * decode fails. For an encrypted video it would mean downloading and decrypting
 * the whole file just to draw a still.
 */
export function videoPoster(
    content: Record<string, unknown> | null | undefined,
): MediaSource | null {
    if (!content) return null;

    const info =
        typeof content.info === "object" && content.info !== null
            ? (content.info as Record<string, unknown>)
            : {};

    const thumbFile =
        typeof info.thumbnail_file === "object" && info.thumbnail_file !== null
            ? info.thumbnail_file
            : null;
    const encThumb = thumbFile ? encryptedFileRef(thumbFile) : null;

    if (encThumb !== null) {
        const thumbInfo =
            typeof info.thumbnail_info === "object" &&
            info.thumbnail_info !== null
                ? (info.thumbnail_info as Record<string, unknown>)
                : {};
        const mimetype = str(thumbInfo.mimetype);
        return { kind: "encrypted", file: encThumb, mimetype };
    }

    const plainMxc = mxc(info.thumbnail_url);
    if (plainMxc !== null) {
        return { kind: "plain", mxc: plainMxc };
    }

    return null;
}

/**
 * Map one timeline event to a media item, or null when it is not renderable
 * media. Encrypted attachments (`content.file`) are now enumerated and the
 * caller is expected to decrypt them.
 *
 * Pass the POST-DECRYPTION type and content: this hard-rejects anything whose
 * type is not `m.room.message`, so in an encrypted room the caller must have
 * already unwrapped the `m.room.encrypted` envelope before calling here.
 */
export function mediaItemFromEvent(ev: MediaSourceEvent): RoomMediaItem | null {
    if (ev.type !== "m.room.message") return null;
    const eventId = str(ev.eventId);
    if (eventId === null) return null;
    const content = ev.content;
    if (!content) return null;
    return mediaItemFromContent(ev, eventId, content);
}

/**
 * Every media item in an event: one for a single-media event, one per valid
 * item for an MSC4274 gallery (each with `itemIndex`), none otherwise. Same
 * post-decryption contract as mediaItemFromEvent.
 */
export function mediaItemsFromEvent(ev: MediaSourceEvent): RoomMediaItem[] {
    if (ev.type !== "m.room.message" || !isGalleryContent(ev.content)) {
        const single = mediaItemFromEvent(ev);
        return single ? [single] : [];
    }
    const eventId = str(ev.eventId);
    if (eventId === null) return [];
    const out: RoomMediaItem[] = [];
    galleryItems(ev.content).forEach((content, i) => {
        const item = mediaItemFromContent(ev, eventId, content, i);
        if (item) out.push(item);
    });
    return out;
}

/** Stable React-style key for a row: unique per gallery item. */
export function mediaItemKey(item: RoomMediaItem): string {
    return item.itemIndex === undefined
        ? item.eventId
        : `${item.eventId}#${item.itemIndex}`;
}

/** The per-content half of mediaItemFromEvent, shared with gallery items. */
function mediaItemFromContent(
    ev: MediaSourceEvent,
    eventId: string,
    content: Record<string, unknown>,
    itemIndex?: number,
): RoomMediaItem | null {
    // Own-property check only: `msgtype` is remote-controlled, and a plain
    // object literal would happily resolve "toString"/"constructor" off
    // Object.prototype and hand back a truthy non-MediaKind.
    // An SVG sent as m.file counts as an image (see displayMsgtype).
    const msgtype = displayMsgtype(
        str(content.msgtype) ?? "",
        (content.info as { mimetype?: unknown } | null | undefined)?.mimetype,
        content.filename ?? content.body,
    );
    const kind: MediaKind | undefined = Object.prototype.hasOwnProperty.call(
        KIND_BY_MSGTYPE,
        msgtype,
    )
        ? KIND_BY_MSGTYPE[msgtype]
        : undefined;
    if (!kind) return null;

    // Check for encrypted file first (content.file), then unencrypted (content.url).
    // Invalid file → fallback to url; invalid file and no url → reject item.
    const file =
        typeof content.file === "object" && content.file !== null
            ? content.file
            : null;
    const encFile = file ? encryptedFileRef(file) : null;
    const url = encFile ? encFile.url : mxc(content.url);
    if (url === null) return null;

    const info: Record<string, unknown> =
        typeof content.info === "object" && content.info !== null
            ? (content.info as Record<string, unknown>)
            : {};
    const size = typeof info.size === "number" ? info.size : null;

    // Extract encrypted thumbnail file if present
    const thumbFile =
        typeof info.thumbnail_file === "object" && info.thumbnail_file !== null
            ? info.thumbnail_file
            : null;
    const encThumbFile = thumbFile ? encryptedFileRef(thumbFile) : null;

    const thumbInfo =
        typeof info.thumbnail_info === "object" && info.thumbnail_info !== null
            ? (info.thumbnail_info as Record<string, unknown>)
            : {};

    return {
        eventId,
        sender: str(ev.sender) ?? "",
        ts: typeof ev.ts === "number" ? ev.ts : 0,
        ...(itemIndex === undefined ? {} : { itemIndex }),
        kind,
        name: str(content.filename) ?? str(content.body) ?? FALLBACK_NAME[kind],
        url,
        thumbnailUrl: mxc(info.thumbnail_url),
        mimetype: str(info.mimetype),
        size,
        durationMs: typeof info.duration === "number" ? info.duration : null,
        encrypted: encFile !== null,
        encryptedFile: encFile ?? undefined,
        encryptedThumbnailFile: encThumbFile ?? undefined,
        thumbnailMimetype: encThumbFile ? str(thumbInfo.mimetype) : undefined,
        thumbnailPrefix: thumbnailPrefixLength(info) ?? undefined,
        ...(typeof info.w === "number" ? { w: info.w } : {}),
        ...(typeof info.h === "number" ? { h: info.h } : {}),
        ...(kind === "video" &&
        (isGifVideoInfo(info) || isSequenceContent(content))
            ? { gif: true }
            : {}),
        ...(parseWidgetLaunch(content) !== null ? { widgetLaunch: true } : {}),
    };
}

/**
 * Which mxc to hand the server's thumbnail endpoint for this item's tile, or
 * null when there is nothing to ask for and the caller must draw a placeholder.
 *
 * An image is thumbnailed from itself. A video is ONLY ever thumbnailed from a
 * sender-uploaded `info.thumbnail_url` — never from its own mxc. Servers do not
 * thumbnail video, and they do not all fail politely: continuwuity answers
 * `/media/thumbnail` for a video with the ORIGINAL file (200 video/mp4), so
 * pointing an <img> at it downloads the entire video before the decode fails.
 * Most senders omit thumbnail_url, which makes that the common path, not an
 * edge case.
 */
export function mediaThumbnailMxc(item: RoomMediaItem): string | null {
    if (item.kind === "image") return item.url;
    if (item.kind === "video") return item.thumbnailUrl;
    return null;
}

/**
 * Whether an image item is over the image limits (see utils/oversizedImage),
 * so a grid tile must not decode its original. Its tile shows the sender's
 * thumbnail or an icon.
 */
export function imageTooLargeForTile(
    item: RoomMediaItem,
    limits: ImageLimits,
): boolean {
    return (
        item.kind === "image" &&
        isOversizedImage({ w: item.w, h: item.h, size: item.size }, limits)
    );
}

/**
 * The media source for a media panel tile: image → its thumbnail_file when the
 * sender sent one, else its own url/file; video → thumbnail_file or
 * thumbnailUrl (NEVER the video itself); other kinds → null. Encrypted items use
 * their encrypted file/thumbnail; plain items use plain mxc.
 */
export function mediaTileSource(
    item: RoomMediaItem,
    limits: ImageLimits = { maxBytes: 0, maxPixels: 0 },
): MediaSource | null {
    if (item.kind === "image") {
        // An oversized original is never decrypted for a tile, and neither is
        // a prefix thumbnail of one: that is the original at full resolution.
        const tooLarge = imageTooLargeForTile(item, limits);
        if (
            item.encrypted &&
            item.encryptedThumbnailFile &&
            !(tooLarge && item.thumbnailPrefix)
        ) {
            return {
                kind: "encrypted",
                file: item.encryptedThumbnailFile,
                mimetype: item.thumbnailMimetype ?? null,
            };
        }
        if (item.encrypted && item.encryptedFile) {
            if (tooLarge) return null;
            return {
                kind: "encrypted",
                file: item.encryptedFile,
                mimetype: item.mimetype,
            };
        }
        return { kind: "plain", mxc: item.url };
    }

    if (item.kind === "video") {
        // For encrypted videos, use encrypted thumbnail if present
        if (item.encryptedThumbnailFile) {
            return {
                kind: "encrypted",
                file: item.encryptedThumbnailFile,
                mimetype: item.thumbnailMimetype ?? null,
            };
        }
        // For plain videos, use thumbnailUrl
        if (item.thumbnailUrl) {
            return { kind: "plain", mxc: item.thumbnailUrl };
        }
        return null;
    }

    return null;
}

/** What the lightbox should render this as, or null when it cannot show it. */
export function mediaViewerKind(item: RoomMediaItem): MediaViewerKind | null {
    return item.kind === "image" || item.kind === "video" ? item.kind : null;
}

/** Everything the lightbox needs, with the mxc URIs already resolved. */
export interface MediaViewerItem {
    kind: MediaViewerKind;
    /** http URL of the full-resolution media. */
    src: string;
    /** http URL of a still to show behind the video before it starts; null for
     *  images (which are their own poster) and when nothing resolved. */
    poster: string | null;
    filename: string;
}

/**
 * Map a grid entry to the viewer's props. The mxc→http conversion is injected
 * so this stays free of the SDK boundary: `full` resolves the download URL,
 * `poster` a scaled thumbnail. Null when the item is not viewable at all, or
 * when its full URL cannot be resolved (no client yet / malformed mxc) — in
 * both cases the caller must not mount a viewer.
 */
export function mediaViewerItem(
    item: RoomMediaItem,
    resolve: {
        full: (mxc: string) => string | null;
        poster: (mxc: string) => string | null;
    },
): MediaViewerItem | null {
    const kind = mediaViewerKind(item);
    if (kind === null) return null;
    const src = resolve.full(item.url);
    if (src === null) return null;
    const posterMxc = kind === "video" ? mediaThumbnailMxc(item) : null;
    return {
        kind,
        src,
        poster: posterMxc === null ? null : resolve.poster(posterMxc),
        filename: item.name,
    };
}

/**
 * The `room.timeline` filter to send with `/messages`.
 *
 * In an encrypted room every message arrives as `m.room.encrypted` with an
 * opaque body, so `contains_url` would match nothing — ask for both event
 * types instead and filter after decryption. A clear room can't use
 * `contains_url` either: it only matches a top-level `url`, and an MSC4274
 * gallery keeps its urls inside `itemtypes`, so every gallery would be
 * skipped. Ask for messages and filter here instead.
 */
export function mediaFilterDefinition(
    isEncrypted: boolean,
    limit: number,
): { room: { timeline: Record<string, unknown> } } {
    return isEncrypted
        ? {
              room: {
                  timeline: {
                      types: ["m.room.message", "m.room.encrypted"],
                      limit,
                  },
              },
          }
        : { room: { timeline: { types: ["m.room.message"], limit } } };
}

/** Append a newly fetched page, dropping any event id already held. Pages come
 *  back newest-first from backward pagination, so appending keeps that order. */
export function mergeMediaPages(
    existing: RoomMediaItem[],
    incoming: RoomMediaItem[],
): RoomMediaItem[] {
    const seen = new Set(existing.map(mediaItemKey));
    const out = [...existing];
    for (const candidate of incoming) {
        const key = mediaItemKey(candidate);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(candidate);
    }
    return out;
}

/** The items without widget launch messages (game and widget invites). */
export function withoutWidgetLaunches(items: RoomMediaItem[]): RoomMediaItem[] {
    return items.filter((i) => !i.widgetLaunch);
}

/** Widget launch messages only exist from 2026-12-09; the repair starts a day
 *  earlier, for slack. */
export const WIDGET_LAUNCH_REPAIR_SINCE_TS = Date.UTC(2026, 11, 8);

/** The fields of a stored media row (eventIndex) that the repair reads. */
export interface StoredMediaRepairRow {
    eventId: string;
    ts: number;
    kind?: string;
    gallery?: unknown;
    widgetLaunch?: boolean;
}

/** Whether a stored media row needs its event checked for the widget launch
 *  flag: a single-media image from the repair window that lacks the flag.
 *  Gallery rows are skipped. */
export function needsWidgetLaunchCheck(
    row: StoredMediaRepairRow,
    sinceTs: number = WIDGET_LAUNCH_REPAIR_SINCE_TS,
): boolean {
    return (
        !row.gallery &&
        row.kind === "image" &&
        row.widgetLaunch !== true &&
        row.ts >= sinceTs
    );
}

/** Split into the two tabs: a thumbnail grid and a file list. */
export function splitMediaItems(items: RoomMediaItem[]): {
    visual: RoomMediaItem[];
    files: RoomMediaItem[];
} {
    const visual: RoomMediaItem[] = [];
    const files: RoomMediaItem[] = [];
    for (const i of items) {
        if (i.kind === "image" || i.kind === "video") visual.push(i);
        else files.push(i);
    }
    return { visual, files };
}

/** Human size, matching the message renderer's KB/MB rounding. Empty when the
 *  server did not tell us (`info.size` is optional). */
export function formatMediaSize(bytes: number | null | undefined): string {
    if (!bytes || bytes <= 0) return "";
    return bytes / 1024 < 1024
        ? t("roomMedia.kb", { toFixed: (bytes / 1024).toFixed(1) })
        : bytes / 1048576 < 1024
          ? t("roomMedia.mb", { toFixed: (bytes / 1048576).toFixed(1) })
          : t("roomMedia.gb", { toFixed: (bytes / 1073741824).toFixed(1) });
}

/** Duration badge for a video tile, sharing the call timer's mm:ss / h:mm:ss
 *  shape. Empty when `info.duration` was absent or nonsense, so the caller can
 *  simply fall back to a "Video" label. */
export function formatMediaDuration(ms: number | null | undefined): string {
    if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "";
    return formatCallDuration(ms);
}
