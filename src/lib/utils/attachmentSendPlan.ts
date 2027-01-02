// How a batch of composer attachments becomes events: which files share a
// gallery, and which event carries the caption and the reply. Pure, so the
// rules can be tested without a send (stores/attachmentSends.svelte.ts).
import type { MediaRelation } from "$lib/matrix/media";
import { chunkGalleryItems } from "./gallery";

interface PlannedFile {
    id: string;
    /** A direct offer: no upload, and no caption or relation. */
    direct: boolean;
    /** Media that is on the server already. */
    reuse?: unknown;
    /** A video that plays as a GIF. */
    gif?: boolean;
}

/**
 * Whether the text goes out as the files' caption (MSC2530) and not as a
 * message of its own. A direct offer can't carry formatted text, so a text in
 * front of one is sent separately, just ahead of it.
 */
export function captionRides(
    files: readonly PlannedFile[],
    hasText: boolean,
): boolean {
    return hasText && files.length > 0 && !files[0].direct;
}

export interface AttachmentSendPlan<T> {
    /** One MSC4274 gallery event each, sent first. */
    galleryChunks: T[][];
    /** One event each, sent after the galleries, in queue order. */
    rest: T[];
    /** The file whose event carries the caption and the reply. */
    first: T | null;
}

/**
 * Split a batch into events. A gallery needs two or more files. Direct and
 * reused files are never in one, and neither is a video that plays as a GIF: a
 * gallery item has no info of its own, so the GIF flags would be lost.
 */
export function planAttachmentSend<T extends PlannedFile>(
    files: readonly T[],
    galleries: boolean,
): AttachmentSendPlan<T> {
    const candidates = galleries
        ? files.filter((item) => !item.direct && !item.reuse && !item.gif)
        : [];
    const galleryChunks =
        candidates.length >= 2 ? chunkGalleryItems(candidates) : [];
    const galleried = new Set(galleryChunks.flat());
    const rest = files.filter((item) => !galleried.has(item));
    return {
        galleryChunks,
        rest,
        first: galleryChunks[0]?.[0] ?? rest[0] ?? null,
    };
}

/** Where an event of the batch goes: the thread always, the reply only on the
 *  first event. */
export function attachmentRelation({
    threadRootId,
    replyToEventId,
    first,
}: {
    threadRootId: string | null;
    replyToEventId: string | null;
    first: boolean;
}): MediaRelation | undefined {
    const reply = first ? replyToEventId : null;
    if (!threadRootId && !reply) return undefined;
    return {
        rootEventId: threadRootId ?? undefined,
        replyToEventId: reply ?? undefined,
    };
}
