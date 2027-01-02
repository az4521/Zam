// Per-room composer attachment queue, in-memory only.
//
// MessageInput stays mounted across room switches, so a component-local file
// queue survived a room change and Send posted the file to whichever room the
// user had landed on (audit UX-01). Keying the queue by room is the same shape
// composerDrafts already uses for text, for the same reason.
//
// Session-scoped by design: an account switch does a full page reload, and a
// session that expires without one empties every queue, so one account's files
// never turn up in the next account's composer.
//
// The store owns object-URL revocation: every path that drops an item goes
// through here, so a preview URL can't be leaked by a caller that forgets.

import type { ReusableMedia } from "$lib/matrix/favouriteFile";
import { imageMimeHint, isSvg, previewBlobOf } from "$lib/utils/attachmentMime";
import {
    attachmentStill,
    THUMBNAIL_MIN_SOURCE_BYTES,
} from "$lib/utils/imageThumbnail";
import type { ImageEdit } from "$lib/utils/imageEdit";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import { preUploads } from "./preUploads.svelte";

/** A crop/rotate/flip applied to a photo. `source` is the untouched original, so
 *  editing again starts from it rather than from the edited copy. */
export type QueuedEdit = { source: File; state: ImageEdit };

export type QueuedFile = {
    /** Stable identity so a batch send can commit items one at a time. */
    id: string;
    file: File;
    name: string;
    /** Object URL for image and video previews, null otherwise. */
    previewUrl: string | null;
    /** A small picture of the file for the attachment strip. Showing the whole
     *  photo there stalls phones. */
    thumbnailUrl?: string;
    /** `thumbnailUrl` is still being made. */
    thumbnailPending?: boolean;
    /** Sent as a direct file offer (matrix/fileTransfer) instead of uploaded. */
    direct: boolean;
    /** Media already on the server (a starred GIF): sent by reference, not
     *  re-uploaded. Kept across rename, since the bytes don't change. */
    reuse?: ReusableMedia;
    /** Play as a looping, muted GIF (fi.mau.gif). Applied at send time, so it
     *  never changes the upload: a pre-upload stays valid when it changes. */
    gif?: boolean;
    /** Set when the photo was cropped, rotated or flipped in EditImageDialog. */
    edit?: QueuedEdit;
};

const queueState = $state<{ queues: Record<string, QueuedFile[]> }>({
    queues: {},
});

// Shared so "no queue" reads as a stable reference, and frozen so a caller
// can't mutate the store's notion of empty. Frozen in a separate statement
// because `Object.freeze([]) as QueuedFile[]` is a type error (readonly
// never[] doesn't overlap a mutable QueuedFile[]).
const EMPTY: QueuedFile[] = [];
Object.freeze(EMPTY);

let nextId = 0;

// Bumped each time an item's file is replaced. A preview started for the old
// file compares it after its await and drops its result, so it can neither
// write onto the new file nor make a URL nobody will revoke.
const replacements = new Map<string, number>();

function revisionOf(id: string): number {
    return replacements.get(id) ?? 0;
}

function isCurrent(roomId: string, id: string, revision: number): boolean {
    return (
        !!queueState.queues[roomId]?.some((q) => q.id === id) &&
        revisionOf(id) === revision
    );
}

/** Whether a small picture is worth making for this file. */
function wantsThumbnail(file: File, previewUrl: string | null): boolean {
    return (
        !!previewUrl &&
        !file.type.startsWith("video/") &&
        file.size >= THUMBNAIL_MIN_SOURCE_BYTES
    );
}

function startPreviews(roomId: string, item: QueuedFile): void {
    if (item.thumbnailPending) void addThumbnail(roomId, item);
    if (!item.previewUrl && isSvg(item.file.type, item.file.name))
        void addSvgPreview(roomId, item);
}

/** A preview URL for `addQueuedFile`, which then owns revoking it. Null for an
 *  SVG: addQueuedFile makes that one itself, as it has to be cleaned first. */
export function previewUrlFor(file: File): string | null {
    if (isSvg(file.type, file.name)) return null;
    return /^(image|video)\//.test(file.type) ||
        imageMimeHint(file.type, file.name) !== undefined
        ? URL.createObjectURL(file)
        : null;
}

export function getFileQueue(roomId: string): QueuedFile[] {
    return queueState.queues[roomId] ?? EMPTY;
}

export function addQueuedFile(
    roomId: string,
    file: File,
    name: string,
    previewUrl: string | null,
    direct = false,
    reuse?: ReusableMedia,
    gif?: boolean,
    thumbnailUrl?: string,
): QueuedFile {
    const item: QueuedFile = {
        id: `q${++nextId}`,
        file,
        name,
        previewUrl,
        thumbnailUrl,
        thumbnailPending: !thumbnailUrl && wantsThumbnail(file, previewUrl),
        direct,
        reuse,
        gif,
    };
    // Replace the record (not just the nested array) so a $derived that reads
    // getFileQueue re-runs even for a room that had no entry before.
    queueState.queues = {
        ...queueState.queues,
        [roomId]: [...(queueState.queues[roomId] ?? []), item],
    };
    startPreviews(roomId, item);
    return item;
}

/** Swap the file behind a queued item, keeping its id and position. The old
 *  preview URLs are revoked, and the upload is restarted by the caller. Returns
 *  null when the item is no longer queued. */
export function replaceQueuedFile(
    roomId: string,
    id: string,
    file: File,
    edit?: QueuedEdit,
): QueuedFile | null {
    const queue = queueState.queues[roomId];
    const old = queue?.find((q) => q.id === id);
    if (!queue || !old) return null;
    // The upload reads the old File: a pre-upload of it is stale.
    preUploads.discard(id);
    replacements.set(id, revisionOf(id) + 1);
    const previewUrl = previewUrlFor(file);
    const item: QueuedFile = {
        id,
        file,
        name: file.name,
        previewUrl,
        thumbnailPending: wantsThumbnail(file, previewUrl),
        direct: old.direct,
        gif: old.gif,
        edit,
    };
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) => (q.id === id ? item : q)),
    };
    revokeUrls(old);
    startPreviews(roomId, item);
    return item;
}

async function addSvgPreview(
    roomId: string,
    { id, file }: QueuedFile,
): Promise<void> {
    const revision = revisionOf(id);
    const blob = await previewBlobOf(file).catch(() => null);
    if (!blob || !isSvg(blob.type)) return;
    if (!isCurrent(roomId, id, revision)) return;
    const previewUrl = URL.createObjectURL(blob);
    const queue = queueState.queues[roomId] ?? [];
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) => (q.id === id ? { ...q, previewUrl } : q)),
    };
}

async function addThumbnail(
    roomId: string,
    { id, file }: QueuedFile,
): Promise<void> {
    const revision = revisionOf(id);
    const still = await attachmentStill(file);
    if (!isCurrent(roomId, id, revision)) return;
    const queue = queueState.queues[roomId] ?? [];
    const thumbnailUrl = still ? URL.createObjectURL(still) : undefined;
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) =>
            q.id === id ? { ...q, thumbnailUrl, thumbnailPending: false } : q,
        ),
    };
}

function revokeUrls({ previewUrl, thumbnailUrl }: QueuedFile): void {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (thumbnailUrl) URL.revokeObjectURL(thumbnailUrl);
}

export function removeQueuedFile(roomId: string, id: string): void {
    const queue = queueState.queues[roomId];
    if (!queue) return;
    const item = queue.find((q) => q.id === id);
    if (!item) return;
    preUploads.discard(id);
    revokeUrls(item);
    const next = queue.filter((q) => q.id !== id);
    const queues = { ...queueState.queues };
    if (next.length > 0) queues[roomId] = next;
    else delete queues[roomId];
    queueState.queues = queues;
}

/** Rename a queued file. The upload reads `file.name`, so the File itself is
 *  rebuilt under the new name (same bytes, type and timestamp). */
export function renameQueuedFile(
    roomId: string,
    id: string,
    name: string,
): void {
    const queue = queueState.queues[roomId];
    if (!queue) return;
    // The upload reads the old name and File: a pre-upload of it is stale.
    preUploads.discard(id);
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) =>
            q.id === id
                ? {
                      ...q,
                      name,
                      file: new File([q.file], name, {
                          type: q.file.type,
                          lastModified: q.file.lastModified,
                      }),
                  }
                : q,
        ),
    };
}

/** Drop a preview this browser can't show, leaving the plain file icon. */
export function dropQueuedFilePreview(roomId: string, id: string): void {
    const queue = queueState.queues[roomId];
    const item = queue?.find((q) => q.id === id);
    if (!item?.previewUrl) return;
    URL.revokeObjectURL(item.previewUrl);
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) =>
            q.id === id ? { ...q, previewUrl: null } : q,
        ),
    };
}

/** Send these queued files directly, when the user next presses send. */
export function markQueuedFilesDirect(
    roomId: string,
    matches: (item: QueuedFile) => boolean,
): void {
    const queue = queueState.queues[roomId];
    if (!queue) return;
    for (const q of queue) if (matches(q)) preUploads.discard(q.id);
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) => (matches(q) ? { ...q, direct: true } : q)),
    };
}

/** Switch one queued file between uploading and sending directly. */
export function setQueuedFileDirect(
    roomId: string,
    id: string,
    direct: boolean,
): void {
    const queue = queueState.queues[roomId];
    if (!queue) return;
    // A direct offer never uploads, so a pre-upload of this file is dropped.
    if (direct) preUploads.discard(id);
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) => (q.id === id ? { ...q, direct } : q)),
    };
}

/** Switch one queued video between a normal video and a GIF. The upload is the
 *  same either way, so a pre-upload is kept. */
export function setQueuedFileGif(
    roomId: string,
    id: string,
    gif: boolean,
): void {
    const queue = queueState.queues[roomId];
    if (!queue) return;
    queueState.queues = {
        ...queueState.queues,
        [roomId]: queue.map((q) => (q.id === id ? { ...q, gif } : q)),
    };
}

export function clearFileQueue(roomId: string): void {
    const queue = queueState.queues[roomId];
    if (!queue) return;
    for (const item of queue) {
        preUploads.discard(item.id);
        revokeUrls(item);
    }
    const queues = { ...queueState.queues };
    delete queues[roomId];
    queueState.queues = queues;
}

onSessionTeardown(() => {
    for (const roomId of Object.keys(queueState.queues)) clearFileQueue(roomId);
});
