import { t } from "$lib/i18n";
import { Direction, Filter, MatrixEvent } from "matrix-js-sdk";
import type { MatrixClient, UploadOpts, UploadResponse } from "matrix-js-sdk";
import {
    matrixClient,
    captureClient,
    ownedClient,
    ownedClientOrThrow,
} from "./runtime";
import { sendMaybeHidden } from "$lib/matrix/hiddenHistorySend";
import type { ClientOwnership } from "$lib/utils/clientGeneration";
import { threadRelationParams } from "./client";
import { uploadToMediaRepo } from "./mediaUpload";
import { settingsState } from "$lib/stores/settings.svelte";
import { noteUsageOk, reportUsageLimit } from "$lib/stores/usageLimits.svelte";
import {
    classifyLimitError,
    classifyLimitResponse,
} from "$lib/utils/usageLimits";
import { faststartMp4 } from "$lib/utils/mp4Faststart";
import { GIF_VIDEO_INFO_FLAGS } from "$lib/utils/gifVideo";
import { progressiveJpegForUpload } from "$lib/utils/progressiveJpegUpload";
import { stripLocationMetadata } from "$lib/utils/stripMetadata";
import type { ReusableMedia } from "$lib/matrix/favouriteFile";
import { withRandomFileName } from "$lib/utils/randomFileName";
import { gifToGifv } from "$lib/utils/gifToGifv";
import { isMidiAttachment } from "$lib/utils/midi";
import { audioSendMimetype, isMatroskaAudio } from "$lib/utils/matroskaAudio";
import { createImageThumbnail } from "$lib/utils/imageThumbnail";
import { createSerialQueue } from "$lib/utils/serialQueue";
import { runOffThread } from "$lib/utils/uploadPrep";
import { buildGalleryContent, toGalleryItem } from "$lib/utils/gallery";
import { isRoomEncrypted, isRoomEncryptedForSend } from "$lib/matrix/crypto";
import { withMessageRelation } from "$lib/utils/threadContent";
import {
    decryptAttachment,
    type EncryptedFileInfo,
} from "$lib/utils/decryptAttachment";
import {
    encryptAttachment,
    shouldEncryptUpload,
    thumbnailFields,
    type UploadedAttachment,
} from "$lib/utils/encryptAttachment";
import {
    imageMimeHint,
    isTextOrJsonMime,
    safeAttachmentMimeType,
    safeMediaBlob,
} from "$lib/utils/attachmentMime";
import { saveBlob, savesInBlocks, withExtension } from "$lib/utils/saveFile";
import { saveChunksNatively } from "$lib/utils/nativeFileSink";
import { showToast } from "$lib/stores/toasts.svelte";
import { splitProgress } from "$lib/utils/splitProgress";
import { untilAborted } from "$lib/utils/queuedFileSend";
import { exceedsUploadLimit, FileTooLargeError } from "$lib/utils/uploadLimits";
import {
    classifyMediaFailure,
    isMediaFetchError,
    MediaFetchError,
    type MediaFailure,
} from "$lib/utils/mediaFailure";
import { parseMxc, isSameOrigin } from "$lib/utils/mxcUri";
import { markPickerThumb, swControlsPage } from "$lib/utils/pickerThumbCache";
import { preUploads } from "$lib/stores/preUploads.svelte";
import type {
    PreUploadEntry,
    PreUploadFingerprint,
} from "$lib/utils/preUploadCache";
import {
    DownloadSizeError,
    MAX_BUFFERED_BYTES,
    expectedBodySize,
    readBodyBytes,
    type ReadProgressOptions,
} from "$lib/utils/downloadProgress";
import {
    mediaItemsFromEvent,
    mediaFilterDefinition,
    type RoomMediaItem,
} from "$lib/utils/roomMedia";
import { openAuthedReader } from "./mediaStream";
import {
    mediaPriority,
    recheckFileUploads,
    runFileUpload,
    runMediaRequest,
    runStandInRequest,
    runThumbnailUpload,
} from "./mediaLane";
import type { PriorityRequestInit } from "$lib/utils/requestLanes";
import {
    JPEG_EOI,
    prefixThumbnail,
    splitThumbnailPrefix,
    THUMBNAIL_PREFIX_KEY,
    thumbnailPrefixFields,
} from "$lib/utils/thumbnailPrefix";

/** How long a video gets to show the frame for its thumbnail. */
const VIDEO_CAPTURE_TIMEOUT_MS = 20_000;

// Phones have few video decoders, so one video is captured at a time.
const videoCaptures = createSerialQueue();

/** Null when the video cannot be decoded here, or not in time. */
async function captureVideoThumbnail(file: File): Promise<{
    blob: Blob;
    w: number;
    h: number;
    thumbW: number;
    thumbH: number;
    /** The video's duration as the element reports it; may be non-finite. */
    durationMs: number;
} | null> {
    return new Promise((resolve) => {
        const objectUrl = URL.createObjectURL(file);
        const video = document.createElement("video");
        video.preload = "metadata";
        video.muted = true;
        video.playsInline = true;
        const cleanup = () => {
            clearTimeout(timer);
            URL.revokeObjectURL(objectUrl);
        };
        const timer = setTimeout(() => {
            cleanup();
            resolve(null);
        }, VIDEO_CAPTURE_TIMEOUT_MS);
        video.onerror = () => {
            cleanup();
            resolve(null);
        };
        video.onloadedmetadata = () => {
            // Seek to 10% into the video (or 1s, whichever is smaller) to get past black frames
            video.currentTime = Math.min(1, video.duration * 0.1);
        };
        video.onseeked = () => {
            const w = video.videoWidth;
            const h = video.videoHeight;
            const MAX = 800;
            const scale = Math.min(1, MAX / Math.max(w, h));
            const thumbW = Math.round(w * scale);
            const thumbH = Math.round(h * scale);
            const canvas = document.createElement("canvas");
            canvas.width = thumbW;
            canvas.height = thumbH;
            canvas.getContext("2d")!.drawImage(video, 0, 0, thumbW, thumbH);
            canvas.toBlob(
                (blob) => {
                    cleanup();
                    if (blob)
                        resolve({
                            blob,
                            w,
                            h,
                            thumbW,
                            thumbH,
                            durationMs: video.duration * 1000,
                        });
                    else resolve(null);
                },
                "image/jpeg",
                0.85,
            );
        };
        video.src = objectUrl;
    });
}

/** Where a media send lands: a thread (by root) and/or a reply target. */
export interface MediaRelation {
    rootEventId?: string;
    replyToEventId?: string;
}

function relationFor(
    roomId: string,
    content: Record<string, unknown>,
    relation: MediaRelation | undefined,
): Record<string, unknown> {
    return withMessageRelation(
        content,
        relation?.rootEventId
            ? threadRelationParams(roomId, relation.rootEventId)
            : undefined,
        relation?.replyToEventId,
    );
}

export interface MediaCaption {
    /** Plain-text caption (becomes the event body, per MSC2530). */
    body: string;
    /** Optional HTML caption (org.matrix.custom.html formatted_body). */
    formattedBody?: string;
    mentions?: { user_ids?: string[]; room?: boolean };
}

// Cached `m.upload.size` from the server's media config, fetched once per
// session. `undefined` = not yet fetched; a stored promise dedupes concurrent
// callers; a null resolution means the server didn't advertise a limit (or the
// request failed) — in which case we skip the precheck rather than block uploads.
let mediaUploadSizePromise: Promise<number | null> | null = null;

// How long an upload waits on the limit lookup. Requests have no client
// timeout, so on a slow link (Tor) a stalled /media/config held every upload
// before a single byte went out. Past this the precheck is skipped; the
// server still enforces its limit with a 413.
const MEDIA_CONFIG_WAIT_MS = 5000;

export async function getMediaUploadSizeLimit(): Promise<number | null> {
    if (!matrixClient) return null;
    if (!mediaUploadSizePromise) {
        const client = matrixClient;
        mediaUploadSizePromise = (async () => {
            try {
                const config = await client.getMediaConfig(true);
                const size = config["m.upload.size"];
                return typeof size === "number" ? size : null;
            } catch {
                mediaUploadSizePromise = null; // allow a retry next upload
                return null;
            }
        })();
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    return Promise.race([
        mediaUploadSizePromise,
        new Promise<null>((resolve) => {
            timer = setTimeout(() => resolve(null), MEDIA_CONFIG_WAIT_MS);
        }),
    ]).finally(() => clearTimeout(timer));
}

/**
 * Upload a blob to the media repo, encrypting it first if the room is encrypted.
 * Returns either `{ url }` (plaintext) or `{ file }` (encrypted) — never both.
 * The caller builds the event content from this plus mimetype/size/etc.
 */
export async function uploadAttachment(
    owner: ClientOwnership<MatrixClient>,
    roomId: string,
    blob: Blob,
    opts: {
        name: string;
        type?: string;
        msgtype: string;
        /** Bytes sent so far, from the upload's progress events. */
        onProgress?: (loaded: number, total: number) => void;
        /** Cancels the upload: its request is aborted (see linkedAbortController). */
        signal?: AbortSignal;
    },
): Promise<UploadedAttachment> {
    throwIfAborted(opts.signal);
    const abortController = linkedAbortController(opts.signal);
    const progressHandler = opts.onProgress
        ? ({ loaded, total }: { loaded: number; total: number }) =>
              opts.onProgress!(loaded, total)
        : undefined;
    const encrypt = shouldEncryptUpload(await isRoomEncryptedForSend(roomId));
    ownedClientOrThrow(owner);

    if (encrypt) {
        // Encrypted path: encrypt the blob, upload as application/octet-stream
        // with no filename (filename must NOT leak to the media repo).
        const plainBytes = await blob.arrayBuffer();
        const { data, info } = await encryptAttachment(plainBytes);
        ownedClientOrThrow(owner);
        const encryptedBlob = new Blob([data], {
            type: "application/octet-stream",
        });
        const { content_uri } = await watchedUpload(
            ownedClientOrThrow(owner),
            encryptedBlob,
            {
                type: "application/octet-stream",
                includeFilename: false,
                progressHandler,
                abortController,
            },
        );
        return { file: { ...info, url: content_uri } };
    } else {
        // Plaintext path: upload as-is with the original name, byte-identical
        // to the pre-encryption code path for unencrypted rooms. `type` only
        // matters for a plugin Blob that carries none of its own.
        const { content_uri } = await watchedUpload(
            ownedClientOrThrow(owner),
            blob,
            opts.type
                ? {
                      name: opts.name,
                      type: opts.type,
                      progressHandler,
                      abortController,
                  }
                : { name: opts.name, progressHandler, abortController },
        );
        return { url: content_uri };
    }
}

/**
 * The event content for a media send, shared by an upload and a reused media.
 * MSC2530 captions: with a caption, `filename` carries the original file name
 * and `body` (plus optional formatted_body) carries the caption text, rendered
 * as a message alongside the media. Without one, `body` is just the file name
 * and no `filename` is sent.
 */
function mediaEventContent(
    msgtype: string,
    name: string,
    attached: UploadedAttachment,
    info: Record<string, unknown>,
    caption: MediaCaption | undefined,
): Record<string, unknown> {
    const content: Record<string, unknown> = {
        msgtype,
        body: caption ? caption.body : name,
        ...attached, // { url } or { file } — never both
        info,
        // Always present (spec recommendation): an m.mentions key — even empty —
        // disables the legacy body-scan push rules on the receiving server.
        "m.mentions": caption?.mentions ?? {},
    };
    if (caption) {
        content.filename = name;
        if (caption.formattedBody) {
            content.format = "org.matrix.custom.html";
            content.formatted_body = caption.formattedBody;
        }
    }
    return content;
}

/**
 * Upload a thumbnail and return its event fields. A file is worth sending
 * without one, so when only this fails the result is empty. Rejects when
 * `signal` aborted or another account took over.
 */
async function uploadThumbnail(
    owner: ClientOwnership<MatrixClient>,
    roomId: string,
    msgtype: string,
    thumb: { blob: Blob; w: number; h: number },
    signal: AbortSignal,
): Promise<Record<string, unknown>> {
    const mimetype = thumb.blob.type;
    const name = mimetype === "image/webp" ? "thumbnail.webp" : "thumbnail.jpg";
    try {
        // Same encryption decision as the main file: `thumbnail_file` in an
        // encrypted room, `thumbnail_url` otherwise.
        const upload = await runThumbnailUpload(() => {
            ownedClientOrThrow(owner);
            return uploadAttachment(
                owner,
                roomId,
                new File([thumb.blob], name, { type: mimetype }),
                { name, msgtype, signal },
            );
        }, signal);
        return {
            ...thumbnailFields(upload),
            thumbnail_info: {
                mimetype,
                w: thumb.w,
                h: thumb.h,
                size: thumb.blob.size,
            },
        };
    } catch (err) {
        throwIfAborted(signal);
        ownedClientOrThrow(owner);
        console.warn("[zam] sending a file without its thumbnail", err);
        return {};
    }
}

/** The `info` fields of an image, its thumbnail uploaded. `made` is the
 *  thumbnail of `original`, `toUpload` the file that is sent. */
async function imageInfo(
    owner: ClientOwnership<MatrixClient>,
    roomId: string,
    msgtype: string,
    original: File,
    toUpload: File,
    made: ReturnType<typeof createImageThumbnail>,
    signal: AbortSignal,
): Promise<Record<string, unknown>> {
    const thumb = await made;
    ownedClientOrThrow(owner);
    if (!thumb) return {};
    const info: Record<string, unknown> = { w: thumb.w, h: thumb.h };
    // MSC4230: lets receivers skip a server thumbnail that would
    // freeze it. Only claimed for formats the sniff can read.
    if (thumb.animated) {
        info.is_animated = true;
        info["org.matrix.msc4230.is_animated"] = true;
    }
    // A JPEG whose first scans qualify is its own thumbnail: the prefix
    // bytes plus EOI, marked so receivers can fetch the rest
    // (utils/thumbnailPrefix).
    const prefix = isJpegUpload(toUpload, original)
        ? await runOffThread("prefixThumbnail", toUpload, prefixThumbnail)
        : null;
    ownedClientOrThrow(owner);
    if (prefix) {
        const blob = new Blob([prefix.bytes], { type: "image/jpeg" });
        const fields = await uploadThumbnail(
            owner,
            roomId,
            msgtype,
            { blob, w: thumb.w, h: thumb.h },
            signal,
        );
        ownedClientOrThrow(owner);
        Object.assign(info, fields);
        if (fields.thumbnail_info)
            Object.assign(info, thumbnailPrefixFields(prefix.length));
    } else if (thumb.blob) {
        const fields = await uploadThumbnail(
            owner,
            roomId,
            msgtype,
            { blob: thumb.blob, w: thumb.thumbW, h: thumb.thumbH },
            signal,
        );
        ownedClientOrThrow(owner);
        Object.assign(info, fields);
    }
    return info;
}

/** The `info` fields of a video, its thumbnail captured and uploaded. */
async function videoInfo(
    owner: ClientOwnership<MatrixClient>,
    roomId: string,
    msgtype: string,
    file: File,
    signal: AbortSignal,
): Promise<Record<string, unknown>> {
    const thumb = await videoCaptures
        .run(async () => (signal.aborted ? null : captureVideoThumbnail(file)))
        .catch((err: unknown) => {
            console.warn("[zam] could not capture a video thumbnail", err);
            return null;
        });
    ownedClientOrThrow(owner);
    if (!thumb) return {};
    const info: Record<string, unknown> = { w: thumb.w, h: thumb.h };
    if (isUsableDuration(thumb.durationMs))
        info.duration = Math.round(thumb.durationMs);
    const fields = await uploadThumbnail(
        owner,
        roomId,
        msgtype,
        { blob: thumb.blob, w: thumb.thumbW, h: thumb.thumbH },
        signal,
    );
    ownedClientOrThrow(owner);
    return Object.assign(info, fields);
}

function isJpegUpload(upload: File, original: File): boolean {
    const mime = (upload.type || original.type).split(";")[0].trim();
    return mime.toLowerCase() === "image/jpeg";
}

/**
 * Upload one file (and its thumbnail) and build its media event content,
 * without sending anything. The content is what sendFile posts; sendGallery
 * takes it apart into gallery items. `caption` is applied as sendFile applies
 * it; omit it for the uncaptioned content a gallery item is built from.
 */
export async function prepareFileContent(
    roomId: string,
    file: File,
    onProgress?: (loaded: number, total: number) => void,
    caption?: MediaCaption,
    signal?: AbortSignal,
): Promise<Record<string, unknown>> {
    const p = await prepareMediaUpload(roomId, file, onProgress, signal);
    const info =
        p.gifv && p.msgtype === "m.video"
            ? { ...p.info, ...GIF_VIDEO_INFO_FLAGS }
            : p.info;
    return mediaEventContent(p.msgtype, p.name, p.uploadResult, info, caption);
}

interface FileTransform {
    run(
        file: File,
        ctx: {
            roomId: string;
            signal: AbortSignal;
            onProgress: (fraction: number) => void;
        },
    ): Promise<File>;
    /** Names the transforms registered right now: changes when one is added
     *  or removed. */
    key(): string;
}

let outgoingFileTransform: FileTransform | null = null;

/** What the transforms made of a file, so an upload that fails afterwards
 *  (a dropped connection, a pre-upload Send cannot use) does not repeat work
 *  that can take minutes. */
const transformedFiles = new WeakMap<File, { key: string; result: File }>();

async function transformFile(
    transform: FileTransform,
    roomId: string,
    file: File,
    signal: AbortSignal,
    onProgress: (fraction: number) => void,
): Promise<File> {
    const key = `${transform.key()} ${roomId}`;
    const known = transformedFiles.get(file);
    if (known?.key === key) return known.result;
    // Not every transform watches the signal: a cancel must not wait for it.
    const result = await untilAborted(
        transform.run(file, { roomId, signal, onProgress }),
        signal,
    );
    // An unchanged file may be a transform that failed: let it try again.
    if (result !== file) transformedFiles.set(file, { key, result });
    return result;
}

/** Set by pluginBoot: runs the plugins' file transforms (transformOutgoingFile)
 *  over every attachment before it is uploaded. */
export function setOutgoingFileTransform(fn: FileTransform | null): void {
    outgoingFileTransform = fn;
}

/** The finished upload of an attached file, kept until its event is sent: a
 *  batch that failed or was cancelled puts its files back in the composer, and
 *  the next Send must not upload them again. */
const finishedUploads = new WeakMap<
    File,
    {
        roomId: string;
        settings: string;
        /** A video's index was moved to the front. */
        faststart: boolean;
        generation: number;
        media: PreparedMedia;
    }
>();

/**
 * The upload half of prepareFileContent: everything that goes to the media repo
 * (the file, its thumbnails), with the event fields that depend on them, but
 * no caption and nothing sent. A pre-upload (startPreUpload) keeps one of these
 * until its file is sent. `signal` cancels the uploads still in flight. An
 * upload that already finished for this file is returned as it is.
 */
export async function prepareMediaUpload(
    roomId: string,
    file: File,
    onProgress?: (loaded: number, total: number) => void,
    signal?: AbortSignal,
    // Always move a video's index to the front, whatever the faststart
    // setting says (a GIF video must start before it is fully downloaded).
    forceFaststart = false,
    // Whether the file was sent, not only attached: see runFileUpload.
    urgent: () => boolean = () => true,
): Promise<PreparedMedia> {
    const owner = captureClient();
    const attached = file;
    const settings = uploadSettingsKey();
    const faststart = settingsState.faststartVideos || forceFaststart;
    const finished = finishedUploads.get(attached);
    if (
        finished &&
        finished.roomId === roomId &&
        finished.settings === settings &&
        finished.generation === owner.generation &&
        (finished.faststart || !faststart)
    ) {
        const encrypted = await isRoomEncryptedForSend(roomId);
        ownedClientOrThrow(owner);
        throwIfAborted(signal);
        if (finished.media.encrypted === encrypted) {
            const size = attached.size;
            onProgress?.(size, size);
            return finished.media;
        }
    }
    let onUploadProgress = onProgress;
    let reusedTransform = false;
    if (outgoingFileTransform) {
        const progress = splitProgress(file.size, onProgress);
        onUploadProgress = progress.onUpload;
        const known = transformedFiles.get(attached)?.result;
        file = await transformFile(
            outgoingFileTransform,
            roomId,
            attached,
            signal ?? new AbortController().signal,
            progress.onPrepare,
        );
        reusedTransform = file === known;
    }
    // An animated GIF sent as a GIF video (setting) becomes a WebM first, so
    // everything below treats it as the video it now is (msgtype m.video).
    const original = file;
    if (file.type === "image/gif" && settingsState.gifsAsGifv) {
        file = await gifToGifv(file);
    }
    const gifv = file !== original;
    // Precheck the size against the server's advertised upload limit so an
    // over-limit file fails fast instead of a 413 mid-upload. This REJECTS
    // rather than resolving: resolving read to the composer as "sent" and made
    // the queued file disappear unsent (audit MEDIA-02). The caller owns the
    // toast — FileTooLargeError's message is already user-facing copy.
    const maxUploadSize = await getMediaUploadSizeLimit();
    // A successor account may own the slot now: its server's limit is not this
    // file's limit, and the rejection below would surface in its UI.
    ownedClientOrThrow(owner);
    if (exceedsUploadLimit(file.size, maxUploadSize)) {
        // Send has now failed on the kept result too: the next try runs the
        // transforms again, as the plugin's settings may have changed.
        if (reusedTransform) transformedFiles.delete(attached);
        throw new FileTooLargeError(
            file.name,
            file.size,
            maxUploadSize as number,
        );
    }
    const inferredImageMime = imageMimeHint(file.type, file.name);
    const isImage =
        file.type.startsWith("image/") || inferredImageMime !== undefined;
    // A .mid or .mka the browser typed as nothing (or octet-stream) still goes
    // as audio, and so does a .mka it took for a video.
    const isMka = isMatroskaAudio(file.type, file.name);
    const isVideo = file.type.startsWith("video/") && !isMka;
    const isAudio =
        isMka ||
        file.type.startsWith("audio/") ||
        isMidiAttachment(file.type, file.name);
    const msgtype = isImage
        ? "m.image"
        : isVideo
          ? "m.video"
          : isAudio
            ? "m.audio"
            : "m.file";

    // The thumbnail is made and uploaded while the main file is prepared and
    // uploads. Nothing waits for it once the main file failed.
    const imageThumb = isImage ? createImageThumbnail(file) : null;
    const extras = linkedAbortController(signal);
    let extraInfo: Promise<Record<string, unknown>> | undefined;
    const startExtra = (fields: Promise<Record<string, unknown>>) => {
        // Awaited only after the main upload: a rejection before that is not
        // an unhandled one.
        fields.catch(() => {});
        extraInfo = fields;
    };
    if (isVideo)
        startExtra(videoInfo(owner, roomId, msgtype, file, extras.signal));

    // An MP4/MOV with its index at the end only starts playing once fully
    // downloaded; move the index to the front so receivers can stream it. A
    // baseline JPEG only shows the part that has arrived; rewrite it as
    // progressive so receivers see the whole picture early. Neither changes
    // the picture, and the original is sent if anything about the file is
    // unexpected (see utils/mp4Faststart, utils/jpegProgressive).
    // Location and other identifying metadata comes off first, whatever the
    // file type (utils/stripMetadata); the steps below then work on the clean
    // copy.
    let toUpload: File;
    let uploadType: string | undefined;
    let uploadResult: UploadedAttachment;
    try {
        const source = settingsState.stripMetadata
            ? await runOffThread(
                  "stripLocationMetadata",
                  file,
                  stripLocationMetadata,
              )
            : file;
        const processed =
            isVideo && faststart
                ? await faststartMp4(source)
                : file.type === "image/jpeg" && settingsState.progressiveJpegs
                  ? await progressiveJpegForUpload(source)
                  : source;
        ownedClientOrThrow(owner);
        const main = settingsState.randomizeFileNames
            ? withRandomFileName(processed)
            : processed;
        toUpload = main;
        uploadType =
            main.type && main.type !== "application/octet-stream"
                ? main.type
                : inferredImageMime;
        if (imageThumb)
            startExtra(
                imageInfo(
                    owner,
                    roomId,
                    msgtype,
                    file,
                    main,
                    imageThumb,
                    extras.signal,
                ),
            );
        // Upload the main file, encrypting it if the room is encrypted.
        uploadResult = await runFileUpload(
            () => {
                ownedClientOrThrow(owner);
                return uploadAttachment(owner, roomId, main, {
                    name: main.name,
                    type: uploadType,
                    msgtype,
                    onProgress: onUploadProgress,
                    signal,
                });
            },
            signal,
            urgent,
        );
        ownedClientOrThrow(owner);
    } catch (err) {
        extras.abort();
        throw err;
    }

    const info: Record<string, unknown> = {
        mimetype: audioSendMimetype(
            uploadType || toUpload.type || file.type,
            file.name,
        ),
        size: toUpload.size,
    };
    if (extraInfo) {
        Object.assign(info, await untilAborted(extraInfo, signal));
        ownedClientOrThrow(owner);
        // The room was encrypted after the thumbnail went up in the clear.
        if ("file" in uploadResult && info.thumbnail_url) {
            delete info.thumbnail_url;
            delete info.thumbnail_info;
            delete info[THUMBNAIL_PREFIX_KEY];
        }
    }

    const media: PreparedMedia = {
        msgtype,
        name: toUpload.name,
        uploadResult,
        info,
        encrypted: "file" in uploadResult,
        gifv,
    };
    finishedUploads.set(attached, {
        roomId,
        settings,
        faststart,
        generation: owner.generation,
        media,
    });
    return media;
}

/** A duration the event can carry: finite and positive, in milliseconds. */
function isUsableDuration(ms: number): boolean {
    return Number.isFinite(ms) && ms > 0;
}

export async function sendFile(
    roomId: string,
    file: File,
    caption?: MediaCaption,
    // Thread to post into and/or message this file replies to.
    relation?: MediaRelation,
    // Plugin outgoing content transforms: run over the fully-built event
    // content (thread relation included), right before the send.
    transformContent?: (
        content: Record<string, unknown>,
    ) => Record<string, unknown>,
    // Upload progress of the main file (its thumbnail is not counted).
    onProgress?: (loaded: number, total: number) => void,
    // Awaited after the uploads, right before the event is sent, so a batch
    // can upload in parallel yet post in order (utils/queuedFileSend).
    beforeSend?: () => Promise<void>,
    // A pre-upload of this file (claimPreUpload): its upload is not repeated.
    prepared?: PreparedMedia,
    // Cancels the send: uploads still running are aborted, and the event is
    // not posted (or its local echo is taken back, see postMediaEvent).
    signal?: AbortSignal,
    // Play a video as a muted, looping GIF (fi.mau.* flags), applied to the
    // content here at send time. A GIF video is always faststarted: a fresh
    // upload is made with it forced when the faststart setting is off.
    playAsGif?: boolean,
): Promise<string> {
    // Captured synchronously, before prepareMediaUpload's own capture, so both
    // name the same client generation.
    const owner = captureClient();
    const media =
        prepared ??
        (await prepareMediaUpload(
            roomId,
            file,
            onProgress,
            signal,
            !!playAsGif,
        ));
    const info =
        (playAsGif || media.gifv) && media.msgtype === "m.video"
            ? { ...media.info, ...GIF_VIDEO_INFO_FLAGS }
            : media.info;
    const content = mediaEventContent(
        media.msgtype,
        media.name,
        media.uploadResult,
        info,
        caption,
    );
    const finalContent = relationFor(roomId, content, relation);
    const outgoing = transformContent
        ? transformContent(finalContent)
        : finalContent;
    if (beforeSend) await beforeSend();
    const eventId = await postMediaEvent(owner, roomId, outgoing, signal);
    finishedUploads.delete(file);
    return eventId;
}

/**
 * Send several files as one MSC4274 gallery message: one event, the shared
 * `caption`, and one item per file in the order given. Only the uploads run
 * in parallel; the event is built and sent once they all finish. A failing
 * upload rejects the whole gallery and nothing is sent. `onProgress` reports
 * each file's upload by its index in `files`.
 */
export async function sendGallery(
    roomId: string,
    files: File[],
    caption?: MediaCaption,
    // Thread to post into and/or message these files reply to.
    relation?: MediaRelation,
    // Plugin outgoing content transforms, as for sendFile.
    transformContent?: (
        content: Record<string, unknown>,
    ) => Record<string, unknown>,
    // Upload progress of each file (its thumbnail is not counted).
    onProgress?: (index: number, loaded: number, total: number) => void,
    // Awaited after the uploads, right before the event is sent.
    beforeSend?: () => Promise<void>,
    // Pre-uploads of some or all of the files, by index (undefined = upload).
    prepared?: (PreparedMedia | null | undefined)[],
    // Cancels the send, as for sendFile.
    signal?: AbortSignal,
): Promise<string> {
    const owner = captureClient();
    const contents = await Promise.all(
        files.map((file, index) => {
            const done = prepared?.[index];
            if (done)
                return Promise.resolve(
                    mediaEventContent(
                        done.msgtype,
                        done.name,
                        done.uploadResult,
                        done.info,
                        undefined,
                    ),
                );
            return prepareFileContent(
                roomId,
                file,
                onProgress
                    ? (loaded, total) => onProgress(index, loaded, total)
                    : undefined,
                undefined,
                signal,
            );
        }),
    );
    const content = buildGalleryContent(contents.map(toGalleryItem), caption);
    const finalContent = relationFor(roomId, content, relation);
    const outgoing = transformContent
        ? transformContent(finalContent)
        : finalContent;
    if (beforeSend) await beforeSend();
    const eventId = await postMediaEvent(owner, roomId, outgoing, signal);
    for (const file of files) finishedUploads.delete(file);
    return eventId;
}

/**
 * Send a file whose media is already on the server (a favourite starred from an
 * earlier message) by pointing a new `m.image` (or, for a video, `m.video`)
 * event at it, with no upload.
 * Resolves with the event id, or false, having sent nothing, when that can't be done safely: the
 * key of encrypted media sits in the event itself, so it may only go into an
 * encrypted room. The caller then uploads the bytes instead.
 */
export async function sendExistingMedia(
    roomId: string,
    media: ReusableMedia,
    name: string,
    caption?: MediaCaption,
    relation?: MediaRelation,
    transformContent?: (
        content: Record<string, unknown>,
    ) => Record<string, unknown>,
    beforeSend?: () => Promise<void>,
    signal?: AbortSignal,
    playAsGif?: boolean,
): Promise<string | false> {
    const owner = captureClient();
    const attached: UploadedAttachment | null = media.file
        ? { file: media.file }
        : media.url
          ? { url: media.url }
          : null;
    if (!attached) return false;
    if ("file" in attached && !(await isRoomEncryptedForSend(roomId))) {
        return false;
    }
    ownedClientOrThrow(owner);

    const mimetype = media.info.mimetype;
    const msgtype =
        typeof mimetype === "string" && mimetype.startsWith("video/")
            ? "m.video"
            : "m.image";
    const info: Record<string, unknown> = { ...media.info };
    if (msgtype === "m.video") {
        if (playAsGif === true) {
            Object.assign(info, GIF_VIDEO_INFO_FLAGS);
        } else if (playAsGif === false) {
            for (const key of Object.keys(GIF_VIDEO_INFO_FLAGS)) {
                delete info[key];
            }
        }
    }
    const content = mediaEventContent(msgtype, name, attached, info, caption);
    const finalContent = relationFor(roomId, content, relation);
    const outgoing = transformContent
        ? transformContent(finalContent)
        : finalContent;
    if (beforeSend) await beforeSend();
    return postMediaEvent(owner, roomId, outgoing, signal);
}

/**
 * Send a recorded voice message as `m.audio` with the MSC3245 voice marker and
 * MSC1767 audio (duration + waveform) so Element renders it as a voice note.
 * Mirrors sendFile's upload-then-send shape, encrypting in encrypted rooms.
 */
export async function sendVoiceMessage(
    roomId: string,
    blob: Blob,
    durationMs: number,
    waveform: number[],
    relation?: MediaRelation,
): Promise<void> {
    const owner = captureClient();
    const ext = blob.type.includes("ogg")
        ? "ogg"
        : blob.type.includes("mp4")
          ? "mp4"
          : "webm";
    const fileName = `voice-message.${ext}`;
    const fileType = blob.type || "audio/webm";
    const file = new File([blob], fileName, { type: fileType });
    const uploadResult = await uploadAttachment(owner, roomId, file, {
        name: fileName,
        msgtype: "m.audio",
    });
    const duration = Math.round(durationMs);
    const content: Record<string, unknown> = {
        msgtype: "m.audio",
        body: "Voice message",
        ...uploadResult, // { url } or { file } — never both
        info: { mimetype: fileType, size: blob.size, duration },
        "org.matrix.msc3245.voice": {},
        "org.matrix.msc1767.audio": { duration, waveform },
        "org.matrix.msc1767.text": "Voice message",
    };
    await ownedClientOrThrow(owner).sendMessage(
        roomId,
        relationFor(roomId, content, relation) as never,
    );
}
/** Thrown by a cancelled pre-upload. Nothing shows it: the claim treats any
 *  failure as "upload afresh". */
function throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted)
        throw new DOMException("Upload cancelled", "AbortError");
}

/** Local echo states the SDK can still take back (cancelPendingEvent). */
const RECALLABLE_ECHO = new Set<string>(["queued", "encrypting", "not_sent"]);

/** Send errors whose event is in the timeline as a failed local echo (with
 *  its own Retry/Delete), so the composer must not also restore the file. */
const failedEchoErrors = new WeakSet<object>();

/** True when this send error left a failed local echo in the timeline. */
export function leftFailedEcho(err: unknown): boolean {
    return typeof err === "object" && err !== null && failedEchoErrors.has(err);
}

/**
 * Post a media event. `signal` cancels it while that is still possible:
 * before the post, or while its local echo is queued or encrypting (the echo
 * is cancelled, which removes it). Once the request is on the wire the server
 * may still take it; the caller stops waiting either way, and the echo then
 * settles as sent, or as failed with its own Retry/Delete. Resolves with the
 * event id.
 */
async function postMediaEvent(
    owner: ClientOwnership<MatrixClient>,
    roomId: string,
    content: Record<string, unknown>,
    signal?: AbortSignal,
): Promise<string> {
    throwIfAborted(signal);
    const client = ownedClientOrThrow(owner);
    // Our own txn id names the local echo (`~roomId:txnId`, as the SDK builds
    // it), so a cancel or a failure can find it.
    const txnId = client.makeTxnId();
    const echo = () =>
        client.getRoom(roomId)?.getPendingEvent(`~${roomId}:${txnId}`) ?? null;
    // Captioned media in the "hidden" edit history mode goes out as a placeholder plus
    // an edit (see hiddenHistorySend.ts); uncaptioned media is sent as is.
    const sent = sendMaybeHidden(client, roomId, content, {
        enabled: settingsState.editHistoryMode === "hidden",
        txnId,
        isCurrent: () => ownedClient(owner) !== null,
    }).catch((err: unknown) => {
        if (
            typeof err === "object" &&
            err !== null &&
            echo()?.status === "not_sent"
        )
            failedEchoErrors.add(err);
        throw err;
    });
    if (!signal) return sent;
    return new Promise<string>((resolve, reject) => {
        const onAbort = () => {
            const pending = echo();
            if (pending && RECALLABLE_ECHO.has(pending.status ?? "")) {
                try {
                    client.cancelPendingEvent(pending);
                } catch {
                    // Moved on to sending meanwhile: it settles on its own.
                }
            }
            reject(new DOMException("Send cancelled", "AbortError"));
        };
        signal.addEventListener("abort", onAbort, { once: true });
        sent.then(
            (eventId) => {
                signal.removeEventListener("abort", onAbort);
                resolve(eventId);
            },
            (err) => {
                signal.removeEventListener("abort", onAbort);
                reject(err);
            },
        );
    });
}

/** An AbortController that aborts when `signal` does, for the SDK's upload
 *  option (its request is aborted, not just ignored). */
function linkedAbortController(signal?: AbortSignal): AbortController {
    const controller = new AbortController();
    if (!signal) return controller;
    if (signal.aborted) controller.abort();
    else
        signal.addEventListener("abort", () => controller.abort(), {
            once: true,
        });
    return controller;
}

/** An upload whose media is ready before Send (Instagram-style): the result of
 *  prepareMediaUpload, with `encrypted` the state it was made under. */
export interface PreparedMedia {
    msgtype: string;
    name: string;
    uploadResult: UploadedAttachment;
    info: Record<string, unknown>;
    encrypted: boolean;
    /** The file was an animated GIF sent as a GIF video (gifsAsGifv). */
    gifv: boolean;
}

/** The settings that change what gets uploaded. A pre-upload made under other
 *  settings is not the file that Send would post, so it is never claimed. */
function uploadSettingsKey(): string {
    const switches = [
        settingsState.stripMetadata,
        settingsState.faststartVideos,
        settingsState.progressiveJpegs,
        settingsState.gifsAsGifv,
        settingsState.randomizeFileNames,
    ]
        .map((on) => (on ? "1" : "0"))
        .join("");
    return `${switches} ${outgoingFileTransform?.key() ?? ""}`;
}

async function preUploadFingerprint(
    roomId: string,
    file: File,
    name: string,
): Promise<PreUploadFingerprint> {
    return {
        roomId,
        file,
        name,
        settings: uploadSettingsKey(),
        encrypted: await isRoomEncryptedForSend(roomId),
    };
}

/**
 * Start uploading a queued file now, so Send only posts the event. Off when the
 * debug setting preUploadAttachments is off. `stillQueued` is checked once the
 * room state is known: a file removed in the meantime is never uploaded.
 */
export function startPreUpload(
    id: string,
    roomId: string,
    file: File,
    name: string,
    stillQueued: () => boolean,
): void {
    if (!settingsState.preUploadAttachments) return;
    void (async () => {
        const fingerprint = await preUploadFingerprint(roomId, file, name);
        if (!stillQueued()) return;
        let claimed = false;
        preUploads.start(
            id,
            fingerprint,
            (report, signal) =>
                prepareMediaUpload(
                    roomId,
                    file,
                    report,
                    signal,
                    false,
                    () => claimed,
                ),
            () => {
                claimed = true;
                recheckFileUploads();
            },
        );
    })().catch(() => {});
}

/** Take a queued file's pre-upload out of the cache, for the send to claim or
 *  cancel. Undefined when none was started. */
export function detachPreUpload(
    id: string,
): PreUploadEntry<PreparedMedia> | undefined {
    return preUploads.detach(id);
}

/** Abort a pre-upload nobody will claim (its file was not sent). */
export function cancelPreUpload(entry: PreUploadEntry<PreparedMedia>): void {
    preUploads.cancel(entry);
}

/**
 * The pre-upload's media if it is still the upload Send would make: same room
 * state, file, name and settings, and the result was encrypted as the room is
 * now. Null means upload afresh (failed, changed, or never started). Progress
 * goes to `onProgress`.
 */
export async function claimPreUpload(
    entry: PreUploadEntry<PreparedMedia> | undefined,
    roomId: string,
    file: File,
    name: string,
    onProgress?: (loaded: number, total: number) => void,
    // A GIF video is faststarted at send time; a pre-upload made without
    // faststart (the setting is off) is not the upload Send needs.
    playAsGif?: boolean,
): Promise<PreparedMedia | null> {
    if (!entry) return null;
    if (
        playAsGif &&
        !settingsState.faststartVideos &&
        file.type.startsWith("video/")
    ) {
        cancelPreUpload(entry);
        return null;
    }
    const fingerprint = await preUploadFingerprint(roomId, file, name);
    const prepared = await preUploads.claim(entry, fingerprint, onProgress);
    if (!prepared || prepared.encrypted !== fingerprint.encrypted) return null;
    return prepared;
}

export function mxcToHttp(
    mxcUrl: string | null | undefined,
    width = 0,
    height: number | undefined = undefined,
    method = "crop",
): string | null {
    if (!matrixClient) return null;
    // Validate against the spec grammar, then URL-encode each segment so a
    // crafted server/media id can't smuggle path traversal or a query/fragment
    // into the media URL. parseMxc rejects non-mxc input (returns null).
    const parsed = parseMxc(mxcUrl ?? "");
    if (!parsed) return null;
    const serverName = encodeURIComponent(parsed.serverName);
    const mediaId = encodeURIComponent(parsed.mediaId);
    const baseUrl = matrixClient.getHomeserverUrl();
    if (width > 0) {
        height = height ?? width;
        return `${baseUrl}/_matrix/client/v1/media/thumbnail/${serverName}/${mediaId}?width=${width}&height=${height}&method=${method}&animated=true`;
    }
    return `${baseUrl}/_matrix/client/v1/media/download/${serverName}/${mediaId}`;
}

/**
 * A server thumbnail of a custom emoji or sticker, sized for the pickers and
 * marked so the service worker keeps it on the device
 * (utils/pickerThumbCache.ts). Null when the mxc URL is not valid.
 */
export function pickerThumbUrl(mxcUrl: string, size: number): string | null {
    const url = mxcToHttp(mxcUrl, size, size, "scale");
    if (!url) return null;
    return swControlsPage() ? markPickerThumb(url) : url;
}

/** Report a media download refused for a usage limit (rate limit). Reads
 *  a clone, so the caller's response stays usable. Never throws. */
async function reportMediaLimit(resp: Response, url: string): Promise<void> {
    try {
        if (!(resp.headers.get("content-type") ?? "").includes("json")) return;
        const body: unknown = await resp
            .clone()
            .json()
            .catch(() => null);
        const signal = classifyLimitResponse(
            resp.status,
            body,
            url,
            resp.headers.get("retry-after"),
        );
        if (signal) reportUsageLimit(signal, url);
    } catch {
        // Reporting never masks the real failure.
    }
}

/** Uploads go over XMLHttpRequest, past limitWatchingFetch: classify
 *  a refused upload here (upload quota, server block, rate limit) and note
 *  a successful one so an upload-quota banner lifts. */
async function watchedUpload(
    client: MatrixClient,
    file: Blob,
    opts: UploadOpts,
): Promise<UploadResponse> {
    try {
        const res = await uploadToMediaRepo(client, file, opts);
        noteUsageOk(UPLOAD_PATH, "POST");
        return res;
    } catch (err) {
        const signal = classifyLimitError(err, UPLOAD_PATH);
        if (signal) reportUsageLimit(signal, UPLOAD_PATH);
        throw err;
    }
}

const UPLOAD_PATH = "/_matrix/media/v3/upload";

async function fetchAuthedAttachmentBytes(
    httpUrl: string,
    opts: ReadProgressOptions = {},
): Promise<{ bytes: Uint8Array<ArrayBuffer>; contentType: string | null }> {
    if (!matrixClient) throw new Error(t("media.notLoggedIn"));
    const baseUrl = matrixClient.getHomeserverUrl();
    // The access token must NEVER leave the homeserver. Refuse to attach it (or
    // even fetch) any URL that isn't on our homeserver — mirrors getContentType's
    // guard. Compare parsed ORIGIN, not a string prefix: a prefix test would
    // pass `https://host@evil.com/…` (userinfo) or `https://host.evil.com/…`
    // (host-suffix) and leak the token to a foreign host. Callers that need
    // foreign media must fetch it themselves, unauthed.
    if (!isSameOrigin(httpUrl, baseUrl)) {
        throw new Error("Refusing to fetch a non-homeserver URL with auth");
    }
    const token = matrixClient.getAccessToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return runMediaRequest(
        httpUrl,
        async () => {
            const init: PriorityRequestInit = {
                headers,
                signal: opts.signal,
                priority: mediaPriority(httpUrl),
            };
            const resp = await fetch(httpUrl, init);
            if (!resp.ok) {
                await reportMediaLimit(resp, httpUrl);
                throw new MediaFetchError(
                    t("media.failedToFetchAttachment", { status: resp.status }),
                    resp.status,
                );
            }
            return {
                bytes: await readBodyBytes(resp, opts),
                contentType: resp.headers.get("content-type"),
            };
        },
        opts.signal,
    );
}

/** Fetch an attachment from the homeserver with auth and return an object URL for use in <video/audio src> and file downloads. */
export async function fetchAttachmentBlob(
    httpUrl: string,
    opts: ReadProgressOptions = {},
): Promise<string> {
    const { bytes, contentType } = await fetchAuthedAttachmentBytes(
        httpUrl,
        opts,
    );
    // Same allowlist as a decrypted attachment: the server's sandbox CSP
    // doesn't follow the bytes into a blob URL of our origin.
    const blob = await safeMediaBlob(new Blob([bytes]), contentType);
    return URL.createObjectURL(blob);
}

/**
 * Fetch an attachment from the homeserver with auth and return its exact,
 * unmodified bytes in a Blob whose MIME type is pinned to the inert allowlist
 * (so e.g. `image/svg+xml` becomes `application/octet-stream`), along with the
 * declared `mimetype` metadata for saving to disk.
 */
export async function fetchRawAttachment(
    httpUrl: string,
    opts: ReadProgressOptions = {},
): Promise<{ blob: Blob; mimetype: string }> {
    const { bytes, contentType } = await fetchAuthedAttachmentBytes(
        httpUrl,
        opts,
    );
    return {
        blob: new Blob([bytes], { type: safeAttachmentMimeType(contentType) }),
        mimetype: contentType ?? "",
    };
}

/** Fetch a homeserver media URL (with auth) as bytes, refusing anything over
 *  `maxBytes` (and never buffering past the global ceiling). Same same-origin
 *  token guard as fetchAttachmentBlob. */
export async function fetchMediaBytes(
    httpUrl: string,
    maxBytes: number,
    signal?: AbortSignal,
): Promise<ArrayBuffer> {
    if (!matrixClient) throw new Error(t("media.notLoggedIn"));
    if (!isSameOrigin(httpUrl, matrixClient.getHomeserverUrl())) {
        throw new Error("Refusing to fetch a non-homeserver URL with auth");
    }
    const token = matrixClient.getAccessToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const cap = Math.min(maxBytes, MAX_BUFFERED_BYTES);
    const bytes = await runMediaRequest(
        httpUrl,
        async () => {
            const init: PriorityRequestInit = {
                headers,
                signal,
                priority: mediaPriority(httpUrl),
            };
            const resp = await fetch(httpUrl, init);
            if (!resp.ok) {
                await reportMediaLimit(resp, httpUrl);
                throw new MediaFetchError(
                    t("media.failedToFetchAttachment", { status: resp.status }),
                    resp.status,
                );
            }
            // A declared size over the cap is refused before any of the body is
            // read, and the unread body is cancelled rather than left to the GC.
            const declared = expectedBodySize(resp);
            if (declared !== null && declared > cap) {
                void resp.body?.cancel().catch(() => {});
                throw new Error("Media too large");
            }
            // Undeclared (or chunked) bodies are cut off by the read itself as soon
            // as they pass the cap, rather than after buffering it.
            return readBodyBytes(resp, {
                signal,
                maxBytes: cap,
            }).catch((err: unknown) => {
                if (err instanceof DownloadSizeError)
                    throw new Error("Media too large");
                throw err;
            });
        },
        signal,
    );
    return bytes.buffer;
}

async function fetchDecryptedAttachmentBytes(
    file: EncryptedFileInfo & { url: string },
    opts: ReadProgressOptions & { standIn?: boolean } = {},
): Promise<ArrayBuffer> {
    if (!matrixClient) throw new Error(t("media.notLoggedIn"));
    const httpUrl = mxcToHttp(file.url);
    if (!httpUrl)
        throw new Error(t("media.encryptedAttachmentHasAnInvalidUrl"));
    const baseUrl = matrixClient.getHomeserverUrl();
    if (!isSameOrigin(httpUrl, baseUrl)) {
        throw new Error("Refusing to fetch a non-homeserver URL with auth");
    }
    const token = matrixClient.getAccessToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    // One contiguous buffer, handed to the decryptor as-is (no second copy).
    const run = opts.standIn ? runStandInRequest : runMediaRequest;
    const ciphertext = await run(
        httpUrl,
        async () => {
            const init: PriorityRequestInit = {
                headers,
                signal: opts.signal,
                priority: mediaPriority(httpUrl),
            };
            const resp = await fetch(httpUrl, init);
            if (!resp.ok) {
                await reportMediaLimit(resp, httpUrl);
                throw new Error(
                    t("media.failedToFetchEncryptedAttachment", {
                        status: resp.status,
                    }),
                );
            }
            return readBodyBytes(resp, opts);
        },
        opts.signal,
    );
    return decryptAttachment(ciphertext.buffer, file);
}

/**
 * Fetch an ENCRYPTED attachment (`content.file`) from the homeserver with auth,
 * decrypt it (AES-CTR, integrity-checked in decryptAttachment) and return the
 * plaintext as a Blob. The caller decides what to do with it: put it in the
 * shared decryptedBlobCache, or make an object URL of its own. Throws (never
 * returns a Blob) if the integrity hash fails.
 */
export async function fetchDecryptedAttachment(
    file: EncryptedFileInfo & { url: string },
    mimetype?: string,
    opts: ReadProgressOptions & { standIn?: boolean } = {},
): Promise<Blob> {
    const plaintext = await fetchDecryptedAttachmentBytes(file, opts);
    // The sender controls `mimetype`; pin it to an inert-media allowlist so a
    // future open-in-tab/iframe sink can't execute e.g. an image/svg+xml or
    // text/html blob in our origin (audit SEC-L9). SVG is the exception: it is
    // sanitized instead, so it keeps the type an <img> needs to render it.
    return safeMediaBlob(new Blob([plaintext]), mimetype);
}

/**
 * Fetch and decrypt an ENCRYPTED attachment (`content.file`), returning its
 * exact, unmodified plaintext bytes in a Blob whose MIME type is pinned to the
 * inert allowlist, along with the declared `mimetype` metadata for saving.
 */
export async function fetchRawDecryptedAttachment(
    file: EncryptedFileInfo & { url: string },
    mimetype?: string,
    opts: ReadProgressOptions = {},
): Promise<{ blob: Blob; mimetype: string }> {
    const plaintext = await fetchDecryptedAttachmentBytes(file, opts);
    return {
        blob: new Blob([plaintext], { type: safeAttachmentMimeType(mimetype) }),
        mimetype: mimetype ?? "",
    };
}

/** The server answered a download with an error body instead of the file. */
export class NotMediaError extends Error {}

/**
 * Download an attachment and save it to disk exactly as it was sent, decrypted
 * if need be. `source` is the homeserver's HTTP URL, or an EncryptedFile.
 *
 * In the Android app the bytes go to disk as they arrive, because holding a
 * large file in the WebView kills the app. An encrypted file is written before
 * its hash has been checked, but only becomes visible in Downloads after; on a
 * mismatch it is deleted.
 */
export async function saveAttachment(
    source: string | (EncryptedFileInfo & { url: string }),
    name: string,
    opts: { quiet?: boolean; mime?: string; refuseText?: boolean } = {},
): Promise<void> {
    const file = typeof source === "string" ? null : source;
    const check = (mime: string) => {
        if (opts.refuseText && !file && isTextOrJsonMime(mime))
            throw new NotMediaError(`Refusing to save a ${mime} body`);
    };
    if (!savesInBlocks(opts.mime)) {
        const { blob, mimetype } = file
            ? await fetchRawDecryptedAttachment(file, opts.mime)
            : await fetchRawAttachment(source as string);
        check(mimetype);
        await saveBlob(blob, name, {
            quiet: opts.quiet,
            mime: mimetype || opts.mime,
        });
        return;
    }
    const httpUrl = file ? mxcToHttp(file.url) : (source as string);
    if (!httpUrl)
        throw new Error(t("media.encryptedAttachmentHasAnInvalidUrl"));
    // Stops the download when the disk side fails.
    const abort = new AbortController();
    try {
        await runMediaRequest(httpUrl, async () => {
            let mime = opts.mime ?? "";
            let size = 0;
            const reader = await openAuthedReader(httpUrl, {
                decrypt: file ?? undefined,
                signal: abort.signal,
                onResponse: async (resp) => {
                    if (!resp.ok) return reportMediaLimit(resp, httpUrl);
                    size = expectedBodySize(resp) ?? 0;
                    // An encrypted file's own type is not what is stored.
                    if (!file) mime = resp.headers.get("content-type") || mime;
                },
            });
            check(mime);
            await saveChunksNatively(
                async () => {
                    const r = await reader.read();
                    return r.done ? null : r.value;
                },
                withExtension(name, mime),
                mime || "application/octet-stream",
                size,
            );
        });
    } catch (err) {
        abort.abort();
        throw err;
    }
    showToast(t("saveFile.savedToDownloads"), { tone: "accent" });
}

/**
 * Fetch an encrypted file (`file`, an EncryptedFile) from the homeserver,
 * refusing anything over `maxBytes`, verify and decrypt it, and return the
 * plaintext bytes. Unlike fetchDecryptedAttachment there is no MIME pinning:
 * the caller interprets the bytes itself. Throws if the integrity hash fails.
 */
export async function fetchDecryptedBytes(
    file: EncryptedFileInfo & { url: string },
    maxBytes: number,
    signal?: AbortSignal,
): Promise<ArrayBuffer> {
    const httpUrl = mxcToHttp(file.url);
    if (!httpUrl)
        throw new Error(t("media.encryptedAttachmentHasAnInvalidUrl"));
    const ciphertext = await fetchMediaBytes(httpUrl, maxBytes, signal);
    return decryptAttachment(ciphertext, file);
}

/**
 * Encrypt `plaintext` and upload the ciphertext to the media repo, whatever the
 * room's encryption state. Uploaded as application/octet-stream with no
 * filename. Returns the EncryptedFile metadata with its `url`.
 */
export async function uploadEncryptedBytes(
    owner: ClientOwnership<MatrixClient>,
    plaintext: ArrayBuffer,
): Promise<EncryptedFileInfo & { url: string }> {
    const { data, info } = await encryptAttachment(plaintext);
    ownedClientOrThrow(owner);
    const encryptedBlob = new Blob([data], {
        type: "application/octet-stream",
    });
    const { content_uri } = await watchedUpload(
        ownedClientOrThrow(owner),
        encryptedBlob,
        {
            type: "application/octet-stream",
            includeFilename: false,
        },
    );
    return { ...info, url: content_uri };
}

/**
 * As fetchDecryptedAttachment, but as an object URL the caller owns and must
 * revoke. Prefer decryptedBlobCache when the file is shown more than once.
 */
export async function fetchDecryptedAttachmentBlob(
    file: EncryptedFileInfo & { url: string },
    mimetype?: string,
    opts: ReadProgressOptions & { standIn?: boolean } = {},
): Promise<string> {
    const blob = await fetchDecryptedAttachment(file, mimetype, opts);
    return URL.createObjectURL(blob);
}

/**
 * Why loading the attachment at `mxc` (declared `size` bytes) failed with
 * `err`, for its tile to show. The server's media limit is looked up only
 * when the answer depends on it: a remote file the server refused to fetch.
 */
export async function explainMediaFailure(
    err: unknown,
    mxc: string,
    size: number | null,
): Promise<MediaFailure> {
    const server = parseMxc(mxc)?.serverName;
    const remote = !!server && server !== matrixClient?.getDomain();
    const limit =
        remote && size !== null && isMediaFetchError(err)
            ? await getMediaUploadSizeLimit()
            : null;
    return classifyMediaFailure(err, { size, limit, remote });
}

/** Whether `file` looks like an EncryptedFile (its key and url are there). */
function isEncryptedFileRef(
    file: unknown,
): file is EncryptedFileInfo & { url: string } {
    if (typeof file !== "object" || file === null) return false;
    const f = file as Record<string, unknown>;
    return (
        typeof f.url === "string" && typeof f.key === "object" && f.key !== null
    );
}

/**
 * The bytes of an image's prefix thumbnail (`info.thumbnail_file`), decrypted,
 * split into the whole thumbnail (with its EOI, for decoding) and the shared
 * prefix (the file's first `length` bytes, for the resume). Null when there is
 * no encrypted thumbnail or it does not have the declared shape (then the event
 * is shown as ordinary). Throws when the download or its integrity check fails.
 */
export async function fetchThumbnailPrefix(
    info: Record<string, unknown>,
    length: number,
    opts: ReadProgressOptions = {},
): Promise<{ thumb: Uint8Array; prefix: Uint8Array } | null> {
    if (!isEncryptedFileRef(info.thumbnail_file)) return null;
    const blob = await fetchDecryptedAttachment(
        info.thumbnail_file,
        "image/jpeg",
        { ...opts, standIn: true },
    );
    if (blob.size !== length + JPEG_EOI.length) return null;
    return splitThumbnailPrefix(
        new Uint8Array(await blob.arrayBuffer()),
        length,
    );
}

/**
 * The plaintext of an encrypted image, fetched from where its thumbnail prefix
 * ends: the prefix's bytes are not downloaded again. The result is the whole
 * file, verified as fetchDecryptedAttachment verifies it. When the ranged
 * download fails (the server did not honour the Range, or the held prefix is
 * not the start of this file) the whole file is downloaded as usual.
 */
export async function fetchDecryptedAttachmentFromPrefix(
    file: EncryptedFileInfo & { url: string },
    prefix: Uint8Array,
    mimetype?: string,
    opts: ReadProgressOptions = {},
): Promise<Blob> {
    if (!matrixClient) throw new Error(t("media.notLoggedIn"));
    try {
        const httpUrl = mxcToHttp(file.url);
        if (!httpUrl)
            throw new Error(t("media.encryptedAttachmentHasAnInvalidUrl"));
        const reader = await openAuthedReader(httpUrl, {
            decrypt: file,
            prefix,
            expectedSize: opts.expectedSize,
            onProgress: opts.onProgress,
            signal: opts.signal,
        });
        const chunks: Uint8Array[] = [];
        for (;;) {
            const r = await reader.read();
            if (r.done) break;
            chunks.push(r.value);
        }
        return await safeMediaBlob(new Blob(chunks as BlobPart[]), mimetype);
    } catch (err) {
        if (opts.signal?.aborted) throw err;
        return fetchDecryptedAttachment(file, mimetype, opts);
    }
}

/**
 * HEAD-request a homeserver media URL (with auth) and return its declared
 * Content-Length, or null when it has none or the request fails. Refuses
 * other origins, like fetchAttachmentBlob.
 */
export async function getContentLength(url: string): Promise<number | null> {
    if (!matrixClient) return null;
    if (!isSameOrigin(url, matrixClient.getHomeserverUrl())) return null;
    const token = matrixClient.getAccessToken();
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
        const res = await fetch(url, { method: "HEAD", headers });
        if (!res.ok || res.headers.get("content-encoding")) return null;
        const n = Number(res.headers.get("content-length"));
        return Number.isFinite(n) && n > 0 ? n : null;
    } catch {
        return null;
    }
}

/** HEAD-request a URL (with auth for homeserver URLs) and return its Content-Type. */
export async function getContentType(url: string): Promise<string | null> {
    if (!matrixClient) return null;
    const accessToken = matrixClient.getAccessToken();
    const baseUrl = matrixClient.getHomeserverUrl();
    const headers: Record<string, string> = {};
    // Attach auth only for same-ORIGIN homeserver URLs. A string prefix check
    // is bypassable (userinfo / host-suffix) and would leak the token; see
    // isSameOrigin. Foreign URLs are HEAD-requested without credentials.
    if (accessToken && isSameOrigin(url, baseUrl)) {
        headers.Authorization = `Bearer ${accessToken}`;
    }
    try {
        const res = await fetch(url, { method: "HEAD", headers });
        return res.ok ? res.headers.get("content-type") : null;
    } catch {
        return null;
    }
}
/** One page of a room's media, newest first. `nextToken` is null at the end. */
export interface RoomMediaPage {
    items: RoomMediaItem[];
    nextToken: string | null;
}

/**
 * Fetch one backwards page of a room's image/video/file/audio attachments.
 *
 * Paginated on purpose — a room's whole history is never loaded. In an
 * encrypted room the page arrives as m.room.encrypted and has to be decrypted
 * here before the pure mapper can see a msgtype, which is also why the server
 * filter differs (see mediaFilterDefinition).
 */
export async function fetchRoomMediaPage(
    roomId: string,
    fromToken: string | null,
    limit?: number,
): Promise<RoomMediaPage> {
    if (!matrixClient) throw new Error(t("media.notLoggedIn"));
    const encrypted = isRoomEncrypted(matrixClient.getRoom(roomId));
    // No room can be filtered to media server-side (see
    // mediaFilterDefinition), so a page is every message and only a few are
    // media: ask for more per round trip.
    limit ??= 100;

    const filter = new Filter(matrixClient.getUserId());
    filter.setDefinition(mediaFilterDefinition(encrypted, limit));

    const res = await matrixClient.createMessagesRequest(
        roomId,
        fromToken,
        limit,
        Direction.Backward,
        filter,
    );

    const events = (res.chunk ?? []).map((raw) => new MatrixEvent(raw));

    // Decrypt the whole page at once rather than 40 serial awaits. A missing
    // key does NOT reject: the SDK's decryption loop swallows the error and
    // marks the event as a decryption failure, so it resolves and the event
    // surfaces as m.bad.encrypted, which the mapper rejects anyway. The catch
    // is belt-and-braces for an unexpected throw.
    await Promise.all(
        events
            .filter((e) => e.getType() === "m.room.encrypted")
            .map((e) => matrixClient!.decryptEventIfNeeded(e).catch(() => {})),
    );

    const items: RoomMediaItem[] = [];
    for (const event of events) {
        // An MSC4274 gallery contributes one item per attachment.
        items.push(
            ...mediaItemsFromEvent({
                eventId: event.getId(),
                sender: event.getSender(),
                ts: event.getTs(),
                type: event.getType(),
                content: event.getContent() as Record<string, unknown>,
            }),
        );
    }

    // End of history is the token, not the chunk: conduit-derived servers
    // (continuwuity/tuwunel) filter a fixed PDU window after the fact, so an
    // empty chunk mid-history is normal. A token that does not advance means
    // the server has nothing further to give.
    const end = res.end ?? null;
    const nextToken = end !== null && end !== fromToken ? end : null;
    return { items, nextToken };
}
export async function uploadContent(file: File): Promise<string> {
    if (!matrixClient) throw new Error(t("media.notLoggedIn"));
    // Avatars, banners and emote images are photos too.
    const upload = settingsState.stripMetadata
        ? await runOffThread(
              "stripLocationMetadata",
              file,
              stripLocationMetadata,
          )
        : file;
    const { content_uri } = await watchedUpload(matrixClient, upload, {
        name: upload.name,
    });
    return content_uri;
}

/** Reset the cached media upload size limit (called on account switch). */
export function resetMediaUploadSizeLimit(): void {
    mediaUploadSizePromise = null;
}

/**
 * Upload a link preview's image into `roomId` for a bundled preview (MSC4095):
 * encrypted in an encrypted room, as the room's other media are.
 */
export async function uploadPreviewImage(
    roomId: string,
    bytes: Uint8Array,
    type: string,
): Promise<UploadedAttachment> {
    const owner = captureClient();
    const blob = new Blob([bytes as BlobPart], { type });
    return uploadAttachment(owner, roomId, blob, {
        name: "preview",
        type,
        msgtype: "m.image",
    });
}
