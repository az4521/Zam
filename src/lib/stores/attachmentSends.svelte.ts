// Sends of composer attachments, one queue per conversation.
//
// The composer hands over a whole batch and goes on, so a send does not depend
// on the component that started it: what could not be sent is put back here.
// Within a conversation the batches go out one after the other, in the order
// they were sent, and the texts between them (stores/outbox) keep their place;
// different conversations run side by side. A conversation is one composer key:
// the room id, or the thread key for a thread.
//
// A batch is in memory only and ends with its session: files of one account
// must never turn up in the next account's composer.
import { t } from "$lib/i18n";
import {
    getDirectRoomIds,
    getRoom,
    sendExistingMedia,
    sendFile,
} from "$lib/matrix/client";
import { offerFile } from "$lib/matrix/fileTransfer";
import {
    cancelPreUpload,
    claimPreUpload,
    leftFailedEcho,
    sendGallery,
    type MediaCaption,
    type MediaRelation,
    type PreparedMedia,
} from "$lib/matrix/media";
import {
    attachmentRelation,
    planAttachmentSend,
} from "$lib/utils/attachmentSendPlan";
import { filesToRestoreAfterSend } from "$lib/utils/composerFileRestore";
import { matrixErrorMessage } from "$lib/utils/knock";
import {
    askBeforeLeaving,
    stopAskingBeforeLeaving,
} from "$lib/utils/leaveQuestion";
import type { PreUploadEntry } from "$lib/utils/preUploadCache";
import { isAbortError, sendQueuedFiles } from "$lib/utils/queuedFileSend";
import { roomLabel } from "$lib/utils/roomLabel";
import { createSerialQueue, type SerialQueue } from "$lib/utils/serialQueue";
import { onSessionTeardown } from "$lib/utils/sessionCleanup";
import { isFileTooLargeError } from "$lib/utils/uploadLimits";
import {
    hasLiveComposer,
    restoreComposerText,
    type ComposerDraft,
} from "./composerDrafts.svelte";
import {
    addQueuedFile,
    markQueuedFilesDirect,
    previewUrlFor,
    type QueuedFile,
} from "./composerFileQueue.svelte";
import {
    hasOutboxWaiting,
    releaseAllHeld,
    releaseOutbox,
    whenOutboxDrained,
} from "./outbox.svelte";
import { holdPageAlive } from "./pageKeepAlive";
import { settingsState } from "./settings.svelte";
import { showErrorToast } from "./toasts.svelte";

type Transform = (content: Record<string, unknown>) => Record<string, unknown>;

export interface AttachmentSendJob {
    /** The conversation: the room id, or the thread key for a thread. */
    composerKey: string;
    roomId: string;
    threadRootId: string | null;
    files: QueuedFile[];
    /** Detached pre-uploads by file id. The job owns them. */
    uploads: Map<string, PreUploadEntry<PreparedMedia>>;
    /** Text and reply ride on the first event (planAttachmentSend). */
    caption: MediaCaption | null;
    /** What was written in the composer for the caption, to put back when it
     *  was not sent. */
    source: ComposerDraft | null;
    replyToEventId: string | null;
    /** Whether the reply pings its author: put back with the reply. */
    replyPing: boolean;
    /** Send two or more files as an MSC4274 gallery. */
    galleries: boolean;
    /** Plugin transforms, for the event with the caption and every gallery. */
    transform: Transform;
}

export interface AttachmentSendResult {
    status: "sent" | "failed" | "cancelled" | "abandoned";
    /** Files to put back: not sent, and not a failed echo in the timeline. */
    unsent: QueuedFile[];
    /** The event with the caption and reply was sent, or is a failed echo. */
    captionDone: boolean;
    captionEventId?: string;
    error?: unknown;
}

export interface AttachmentSendView {
    id: string;
    count: number;
    /** Percent of the batch's bytes uploaded; null before the first report. */
    percent: number | null;
    status: "waiting" | "sending";
}

interface ActiveSend {
    id: string;
    job: AttachmentSendJob;
    abort: AbortController;
    started: boolean;
    /** Ends the send: releases what it holds and resolves `done`. Only the
     *  first call counts. */
    settle: (result: AttachmentSendResult) => void;
}

// Replaced as a whole on each change, so a $derived that reads a conversation
// re-runs also when it had no entry before.
const viewState = $state<{ sends: Record<string, AttachmentSendView[]> }>({
    sends: {},
});

// Shared so "no sends" reads as a stable reference.
const NO_SENDS: AttachmentSendView[] = [];
Object.freeze(NO_SENDS);

/** Sends that have not settled, by id, oldest first. */
const active = new Map<string, ActiveSend>();

/** One queue per conversation that has an active send. */
const queues = new Map<string, SerialQueue>();

let nextId = 0;

function setViews(composerKey: string, views: AttachmentSendView[]): void {
    const sends = { ...viewState.sends };
    if (views.length > 0) sends[composerKey] = views;
    else delete sends[composerKey];
    viewState.sends = sends;
}

function updateView(
    { id, job }: ActiveSend,
    change: Partial<AttachmentSendView>,
): void {
    setViews(
        job.composerKey,
        attachmentSendsFor(job.composerKey).map((view) =>
            view.id === id ? { ...view, ...change } : view,
        ),
    );
}

/** The conversation's sends that have not settled, oldest first. Reactive. */
export function attachmentSendsFor(composerKey: string): AttachmentSendView[] {
    return viewState.sends[composerKey] ?? NO_SENDS;
}

/** The newest of them: what a text written now has to wait for. */
export function lastAttachmentSend(composerKey: string): string | null {
    return attachmentSendsFor(composerKey).at(-1)?.id ?? null;
}

export function hasAttachmentSends(): boolean {
    return Object.keys(viewState.sends).length > 0;
}

/** The room's name for a toast, as its header shows it. */
function roomNameFor(roomId: string): string {
    const isDirect = getDirectRoomIds().has(roomId);
    return isDirect && settingsState.streamerMode
        ? "•••"
        : roomLabel(getRoom(roomId)?.name ?? roomId, isDirect);
}

/**
 * Put what was not sent back into the conversation it was sent in, and say why.
 * Its composer may be closed by now, or hold something new: it is added to, and
 * never focused or scrolled.
 */
function giveBack(job: AttachmentSendJob, result: AttachmentSendResult): void {
    const { composerKey, source, replyToEventId } = job;
    for (const item of result.unsent)
        addQueuedFile(
            composerKey,
            item.file,
            item.name,
            // The drawer revoked the old one when it was emptied.
            previewUrlFor(item.file),
            item.direct,
            item.reuse,
            item.gif,
        );
    if (!result.captionDone && (source || replyToEventId))
        restoreComposerText(composerKey, source?.text ?? "", {
            mentions: source?.mentions,
            replyToEventId: replyToEventId ?? undefined,
            replyPing: job.replyPing,
        });
    if (result.status !== "failed") return;
    const err = result.error;
    console.error("Failed to send:", err);
    showErrorToast(
        hasLiveComposer(composerKey)
            ? matrixErrorMessage(err, t("messageInput.failedToSend"))
            : t("attachmentSend.failedIn", { room: roomNameFor(job.roomId) }),
        isFileTooLargeError(err) && job.threadRootId === null
            ? {
                  label: t("messageInput.sendDirectly"),
                  run: () =>
                      markQueuedFilesDirect(
                          composerKey,
                          (q) => q.file.size > err.limit,
                      ),
              }
            : undefined,
    );
}

/**
 * Queue a batch behind its conversation's earlier ones. `done` never rejects,
 * and what was not sent is back in the conversation by then.
 */
export function startAttachmentSend(job: AttachmentSendJob): {
    id: string;
    done: Promise<AttachmentSendResult>;
} {
    const id = `send${++nextId}`;
    const { composerKey } = job;
    const abort = new AbortController();
    // Every pre-upload of the batch, claimed or not, so that a cancel stops
    // the ones still uploading.
    const uploads = [...job.uploads.values()];
    abort.signal.addEventListener("abort", () => {
        for (const entry of uploads) cancelPreUpload(entry);
    });
    const release = holdPageAlive();

    let settle!: ActiveSend["settle"];
    const done = new Promise<AttachmentSendResult>((resolve) => {
        settle = (result) => {
            if (!active.delete(id)) return;
            const views = attachmentSendsFor(composerKey);
            const before = views[views.findIndex((v) => v.id === id) - 1];
            const left = views.filter((view) => view.id !== id);
            setViews(composerKey, left);
            if (left.length === 0) queues.delete(composerKey);
            if (active.size === 0) stopAskingBeforeLeaving();
            for (const entry of job.uploads.values()) cancelPreUpload(entry);
            release();
            // All of it before the conversation's next send gets its turn. The
            // texts go last: nothing of this send may follow them.
            if (result.status !== "abandoned") {
                giveBack(job, result);
                releaseOutbox(id, before?.id);
            }
            resolve(result);
        };
    });
    const send: ActiveSend = { id, job, abort, started: false, settle };

    let queue = queues.get(composerKey);
    if (!queue) {
        queue = createSerialQueue();
        queues.set(composerKey, queue);
    }
    const before = attachmentSendsFor(composerKey);
    const waits =
        before.length > 0 || hasOutboxWaiting(job.roomId, job.threadRootId);
    active.set(id, send);
    askBeforeLeaving();
    setViews(composerKey, [
        ...before,
        {
            id,
            count: job.files.length,
            percent: null,
            status: waits ? "waiting" : "sending",
        },
    ]);
    void queue.run(async () => {
        // The texts sent before it go first. Settled while it waited
        // (cancelled, or the session ended): nothing is left to do.
        if (!active.has(id)) return;
        await whenOutboxDrained(
            job.roomId,
            job.threadRootId,
            abort.signal,
        ).catch(() => {});
        if (!active.has(id)) return;
        send.started = true;
        updateView(send, { status: "sending" });
        settle(await runSend(send));
    });
    return { id, done };
}

/** Stop a send. Uploads are aborted, and events not posted yet are not. */
export function cancelAttachmentSend(id: string): void {
    const send = active.get(id);
    if (!send) return;
    send.abort.abort();
    // A running send settles itself once its files have stopped.
    if (!send.started)
        send.settle({
            status: "cancelled",
            unsent: send.job.files,
            captionDone: false,
        });
}

/** Stop every send and give no file back: the session they belong to is over.
 *  Texts that waited for one stay in the outbox. */
export function abandonAttachmentSends(): void {
    for (const send of [...active.values()]) {
        send.abort.abort();
        send.settle({ status: "abandoned", unsent: [], captionDone: false });
    }
    releaseAllHeld();
}

onSessionTeardown(abandonAttachmentSends);

/**
 * Send one file as media. A starred GIF re-uses its existing media instead of
 * uploading the bytes again; when the room can't take that media (an encrypted
 * one in a plaintext room) the bytes are uploaded as usual.
 */
async function sendOneFile(
    roomId: string,
    item: QueuedFile,
    caption: MediaCaption | undefined,
    relation: MediaRelation | undefined,
    transform: Transform | undefined,
    onProgress: (loaded: number, total: number) => void,
    ready: () => Promise<void>,
    upload: PreUploadEntry<PreparedMedia> | undefined,
    signal: AbortSignal,
): Promise<string> {
    if (item.reuse) {
        const isVideo =
            item.file.type.startsWith("video/") ||
            (typeof item.reuse.info.mimetype === "string" &&
                item.reuse.info.mimetype.startsWith("video/"));
        const reusedId = await sendExistingMedia(
            roomId,
            item.reuse,
            item.name,
            caption,
            relation,
            transform,
            ready,
            signal,
            isVideo ? !!item.gif : undefined,
        );
        if (reusedId) return reusedId;
    }
    // A pre-upload that is still the upload Send would make is used as is
    // (its progress still shows); otherwise the file is uploaded now.
    const prepared = await claimPreUpload(
        upload,
        roomId,
        item.file,
        item.name,
        onProgress,
        item.gif,
    );
    return sendFile(
        roomId,
        item.file,
        caption,
        relation,
        transform,
        onProgress,
        ready,
        prepared ?? undefined,
        signal,
        item.gif,
    );
}

/** A percentage over the whole batch. Files upload in parallel, so this sums
 *  them, each counted at its own size until its upload reports a real total. */
function trackProgress(
    send: ActiveSend,
): (item: QueuedFile) => (loaded: number, total: number) => void {
    const { files } = send.job;
    const loadedBy = files.map(() => 0);
    // A direct file reports no upload progress, so it can't count here.
    const totalBy = files.map((item) => (item.direct ? 0 : item.file.size));
    const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);
    let shown: number | null = null;
    return (item) => {
        const i = files.indexOf(item);
        return (loaded, total) => {
            if (total <= 0) return;
            loadedBy[i] = loaded;
            totalBy[i] = total;
            const percent = Math.floor((sum(loadedBy) / sum(totalBy)) * 100);
            if (percent === shown || !active.has(send.id)) return;
            shown = percent;
            updateView(send, { percent });
        };
    };
}

/**
 * Upload in parallel, post in order. A failed file does not stop the rest
 * (their uploads would be orphaned); only what failed is given back, so a retry
 * sends just that (audit MEDIA-03).
 *
 * Galleries first, in queue order, then every other file, so a direct offer or
 * reused media posts after the galleries rather than between them. Each phase
 * keeps its own ordering gate, and a failure in one does not stop the other.
 */
async function runSend(send: ActiveSend): Promise<AttachmentSendResult> {
    const { job } = send;
    const { files, roomId, uploads } = job;
    const { signal } = send.abort;
    const { galleryChunks, rest, first } = planAttachmentSend(
        files,
        job.galleries,
    );
    const progressOf = trackProgress(send);
    // What must not come back to the drawer: sent, or in the timeline as a
    // failed local echo with its own Retry and Delete (e.g. refused by the
    // room's policy server).
    const gone = new Set<string>();
    let captionEventId: string | undefined;

    const takeUpload = (item: QueuedFile) => {
        const entry = uploads.get(item.id);
        uploads.delete(item.id);
        return entry;
    };
    const relationFor = (item: QueuedFile) =>
        attachmentRelation({
            threadRootId: job.threadRootId,
            replyToEventId: job.replyToEventId,
            first: item === first,
        });
    /** Runs one event's send and notes a failed echo of it. */
    const post = async (items: QueuedFile[], sending: Promise<string>) => {
        try {
            const eventId = await sending;
            if (job.caption && items[0] === first) captionEventId = eventId;
        } catch (err) {
            if (leftFailedEcho(err))
                for (const item of items) gone.add(item.id);
            throw err;
        }
    };

    const sendChunk = async (
        chunk: QueuedFile[],
        ready: () => Promise<void>,
    ) => {
        const prepared = await Promise.all(
            chunk.map((item) =>
                claimPreUpload(
                    takeUpload(item),
                    roomId,
                    item.file,
                    item.name,
                    progressOf(item),
                ),
            ),
        );
        const onProgress = chunk.map(progressOf);
        return sendGallery(
            roomId,
            chunk.map((item) => item.file),
            chunk[0] === first ? (job.caption ?? undefined) : undefined,
            relationFor(chunk[0]),
            job.transform,
            (i, loaded, total) => onProgress[i](loaded, total),
            ready,
            prepared,
            signal,
        );
    };

    const sendSingle = async (item: QueuedFile, ready: () => Promise<void>) => {
        if (item.direct) {
            await ready();
            if (signal.aborted)
                throw new DOMException("Send cancelled", "AbortError");
            await offerFile(roomId, item.file);
            return;
        }
        const caption = item === first ? job.caption : null;
        await post(
            [item],
            sendOneFile(
                roomId,
                item,
                caption ?? undefined,
                relationFor(item),
                caption ? job.transform : undefined,
                progressOf(item),
                ready,
                takeUpload(item),
                signal,
            ),
        );
    };

    let failure: { error: unknown } | null = null;
    try {
        await sendQueuedFiles(
            galleryChunks,
            (chunk, _i, ready) => post(chunk, sendChunk(chunk, ready)),
            (chunk) => {
                for (const item of chunk) gone.add(item.id);
            },
            3,
            signal,
        );
    } catch (error) {
        failure = { error };
    }
    try {
        await sendQueuedFiles(
            rest,
            (item, _i, ready) => sendSingle(item, ready),
            (item) => gone.add(item.id),
            3,
            signal,
        );
    } catch (error) {
        failure ??= { error };
    }

    const captionDone = first !== null && gone.has(first.id);
    const result: AttachmentSendResult = {
        status: "sent",
        unsent: filesToRestoreAfterSend(files, gone),
        captionDone,
        ...(captionDone && captionEventId ? { captionEventId } : {}),
    };
    if (!failure) return result;
    // A cancel is the user's own doing, and not a failure to report.
    if (signal.aborted && isAbortError(failure.error))
        return { ...result, status: "cancelled" };
    return { ...result, status: "failed", error: failure.error };
}
