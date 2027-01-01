// Save a blob the renderer already holds (fetched / decrypted media) to disk.
//
// Browsers and Electron: the usual `<a download>` click. Android (Capacitor
// WebView): that is a silent no-op, since the WebView has no download manager
// for blob: URLs, so the bytes go through native code into the Downloads
// folder, a block at a time (nativeFileSink.ts). iOS does the same, except that
// images and videos go to the photo library through the MediaSaver plugin.
import { t } from "$lib/i18n";

import { Capacitor, registerPlugin } from "@capacitor/core";
import { isIos, isMobileNative } from "./mobileNative";
import { StorageFullError, saveChunksNatively } from "./nativeFileSink";
import { BLOCK_SIZE } from "./fileTransfer";
import { safeAttachmentMimeType } from "./attachmentMime";
import { showToast } from "$lib/stores/toasts.svelte";

interface MediaSaverPlugin {
    save(options: {
        data: string;
        filename: string;
        mimeType: string;
    }): Promise<{ location: string }>;
}

const MediaSaver = registerPlugin<MediaSaverPlugin>("MediaSaver");

function isNativeShell(): boolean {
    return Capacitor.isNativePlatform() && isMobileNative();
}

/** Whether a file of this type is saved a block at a time by native code, so
 *  a download can go to disk as it arrives instead of being held in memory.
 *  On iOS an unknown type may turn out to be for the photo library. */
export function savesInBlocks(mime: string | null | undefined): boolean {
    if (!isNativeShell()) return false;
    return !isIos() || (!!mime && !/^\s*(image|video)\//i.test(mime));
}

/** The message for a failed save: `fallback`, unless the device is full. */
export function saveErrorText(err: unknown, fallback: string): string {
    return err instanceof StorageFullError
        ? t("fileOffer.failedStorageFull")
        : fallback;
}

/** Save a blob from inside the mobile app and say so. */
async function saveNatively(
    blob: Blob,
    name: string,
    mime: string,
): Promise<void> {
    const mimeType = mime || "application/octet-stream";
    if (savesInBlocks(mimeType)) {
        let at = 0;
        await saveChunksNatively(
            async () => {
                if (at >= blob.size) return null;
                const part = blob.slice(at, at + BLOCK_SIZE);
                at += BLOCK_SIZE;
                return new Uint8Array(await part.arrayBuffer());
            },
            name,
            mimeType,
            blob.size,
        );
    } else {
        await MediaSaver.save({
            data: await blobToBase64(blob),
            filename: name,
            mimeType,
        });
    }
    showToast(t("saveFile.savedToDownloads"), { tone: "accent" });
}

const EXT_BY_MIME: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/avif": "avif",
    "image/heic": "heic",
    "image/heif": "heif",
    "image/heic-sequence": "heics",
    "image/avci": "avci",
    "image/avcs": "avcs",
    "image/jxl": "jxl",
    "image/svg+xml": "svg",
    "image/bmp": "bmp",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/quicktime": "mov",
    "audio/mpeg": "mp3",
    "audio/ogg": "ogg",
    "audio/x-matroska": "mka",
    "audio/matroska": "mka",
    "application/pdf": "pdf",
};

/** The extension we name a file of this MIME type with, or undefined. */
export function extensionForMime(mime: string): string | undefined {
    return EXT_BY_MIME[mime.split(";")[0].trim().toLowerCase()];
}

/** Append an extension from the MIME type when `name` has none, so a file
 *  saved as e.g. "image" still opens as an image. */
export function withExtension(name: string, mime: string): string {
    if (/\.[a-z0-9]{2,5}$/i.test(name)) return name;
    const ext = extensionForMime(mime);
    return ext ? `${name}.${ext}` : name;
}

function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const url = reader.result as string;
            resolve(url.slice(url.indexOf(",") + 1));
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

/** Hand a blob: URL to the browser's own download, without reading it. The
 *  URL has to outlive the download, so it stays until the page goes. */
export function downloadObjectUrl(objectUrl: string, name: string): void {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = name;
    // In the document, not detached: Firefox has historically ignored
    // `download` on an anchor that was never in the DOM.
    document.body.appendChild(a);
    a.click();
    a.remove();
}

/**
 * Save the file behind `objectUrl` (a blob: URL) as `name`. The caller keeps
 * ownership of the URL, but must not revoke it synchronously: mobile browsers
 * start the download asynchronously, so revoke on a delay (see
 * `revokeLater`).
 */
export async function saveObjectUrl(
    objectUrl: string,
    name: string,
    opts: { quiet?: boolean } = {},
): Promise<void> {
    const quietSave = opts.quiet ? window.desktop?.saveToDownloads : undefined;
    // The bytes are only needed by the quiet and mobile app paths; the anchor
    // download below uses the URL directly. Re-reading a large blob URL can
    // reject ("Failed to fetch"), which must not fail an otherwise fine save.
    let blob: Blob | null = null;
    try {
        blob = await (await fetch(objectUrl)).blob();
    } catch (err) {
        if (quietSave || isNativeShell()) throw err;
    }
    if (blob) name = withExtension(name, blob.type);
    // Desktop shift+click: skip the save dialog and drop the file straight
    // into the Downloads folder, as Android does.
    if (quietSave && blob) {
        await quietSave(name, await blob.arrayBuffer());
        showToast(t("saveFile.savedToDownloads"), { tone: "accent" });
        return;
    }
    if (isNativeShell() && blob) {
        await saveNatively(blob, name, blob.type);
        return;
    }
    downloadObjectUrl(objectUrl, name);
}

/**
 * Save `blob` to disk as `name` without altering its bytes. When `opts.mime`
 * is passed (e.g. for an `image/svg+xml` download whose blob type is pinned to
 * `application/octet-stream`), it supplies the missing-extension hint and the
 * mobile app's MIME without creating a scriptable `blob:` URL.
 */
export async function saveBlob(
    blob: Blob,
    name: string,
    opts: { quiet?: boolean; mime?: string } = {},
): Promise<void> {
    const effectiveMime = opts.mime || blob.type;
    name = withExtension(name, effectiveMime);
    const quietSave = opts.quiet ? window.desktop?.saveToDownloads : undefined;
    if (quietSave) {
        await quietSave(name, await blob.arrayBuffer());
        showToast(t("saveFile.savedToDownloads"), { tone: "accent" });
        return;
    }
    if (isNativeShell()) {
        await saveNatively(blob, name, effectiveMime);
        return;
    }
    const safeType = safeAttachmentMimeType(blob.type);
    const safe =
        safeType === blob.type ? blob : blob.slice(0, blob.size, safeType);
    const objectUrl = URL.createObjectURL(safe);
    try {
        downloadObjectUrl(objectUrl, name);
    } finally {
        revokeLater(objectUrl);
    }
}

/** Revoke an object URL once a download it started has had time to begin. */
export function revokeLater(objectUrl: string): void {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}
