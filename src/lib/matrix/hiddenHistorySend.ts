/**
 * The live send path for "Hide edit history" (see utils/hiddenHistory.ts).
 *
 * With the setting on, a message goes out as a placeholder; once the server
 * has acknowledged it, the real content follows as an m.replace edit. A
 * placeholder that fails to send stays a failed local echo, and its real
 * content is kept here by transaction id, so the user's retry (resend) sends
 * the edit too. Cancelling the echo drops the entry.
 *
 * Takes the SDK client as a parameter: the SDK wrapper (client.ts) and the
 * media senders (media.ts) both pass their own client, and nothing here
 * imports the SDK at runtime.
 */
import type { MatrixClient, MatrixEvent } from "matrix-js-sdk";
import { t } from "$lib/i18n";
import { showErrorToast } from "$lib/stores/toasts.svelte";
import { classifySendError } from "$lib/utils/sendGating";
import {
    hiddenHistoryInitialEdit,
    hiddenHistoryPlaceholder,
} from "$lib/utils/hiddenHistory";
import { setPendingLookup } from "$lib/utils/hiddenHistoryPending";
import { hideThemeCodes } from "$lib/utils/themeCodeMessages";

/** Attempts at the first edit before the placeholder is given up on. */
export const HIDDEN_EDIT_ATTEMPTS = 5;
const EDIT_BACKOFF_BASE_MS = 1000;

interface PendingHiddenSend {
    roomId: string;
    /** The real content, sent as the edit's m.new_content. */
    real: Record<string, unknown>;
    /** The placeholder's event id once the server has acknowledged it. */
    eventId: string | null;
    /** Settles when the initial edit is sent, given up on, or cancelled. */
    settled: Promise<void>;
    settle: () => void;
}

function newPendingEntry(
    roomId: string,
    real: Record<string, unknown>,
): PendingHiddenSend {
    let settle: () => void = () => {};
    const settled = new Promise<void>((resolve) => {
        settle = resolve;
    });
    return { roomId, real, eventId: null, settled, settle };
}

/** Real content of a placeholder whose edit has not landed yet, by txnId. */
const pending = new Map<string, PendingHiddenSend>();

export interface HiddenSendOptions {
    /** The "Hide edit history" setting, read by the caller at send time. */
    enabled: boolean;
    /** Transaction id for the send (the caller may need it to find the echo). */
    txnId?: string;
    /** False once the client that started the send has been replaced. */
    isCurrent: () => boolean;
}

/**
 * Send `content` into `roomId`, as a placeholder plus an edit when the setting
 * is on and the content has something to hide. Resolves with the event id
 * that the caller's content was sent under: the placeholder's when hidden,
 * otherwise the event's own. The edit is sent in the background.
 */
export async function sendMaybeHidden(
    client: MatrixClient,
    roomId: string,
    rawContent: Record<string, unknown>,
    opts: HiddenSendOptions,
): Promise<string> {
    // The single choke point for message sends: theme share codes become
    // placeholder text here (see utils/themeCodeMessages), so text, captions,
    // replies, thread replies, outbox and edits all leave without the blob.
    const content = hideThemeCodes(rawContent);
    const txnId = opts.txnId ?? client.makeTxnId();
    const placeholder = opts.enabled ? hiddenHistoryPlaceholder(content) : null;
    if (!placeholder) {
        const res = await client.sendMessage(roomId, content as never, txnId);
        return res.event_id;
    }
    // On failure the echo stays as a failed local echo, and its retry finds
    // this entry (resendMessage calls finishPlaceholderSend).
    pending.set(txnId, newPendingEntry(roomId, content));
    const res = await client.sendMessage(roomId, placeholder as never, txnId);
    return finishPlaceholderSend(client, txnId, res.event_id, opts.isCurrent);
}

/**
 * Called once a placeholder has its server event id, from a first send or
 * from a resend of a failed echo. Starts the edit when this placeholder is one
 * of ours; returns the id either way.
 */
export function finishPlaceholderSend(
    client: MatrixClient,
    txnId: string,
    eventId: string,
    isCurrent: () => boolean,
): string {
    const entry = pending.get(txnId);
    if (!entry) return eventId;
    entry.eventId = eventId;
    void sendHiddenEdit(client, txnId, entry, eventId, isCurrent).finally(
        entry.settle,
    );
    return eventId;
}

async function sendHiddenEdit(
    client: MatrixClient,
    txnId: string,
    entry: PendingHiddenSend,
    placeholderId: string,
    isCurrent: () => boolean,
): Promise<void> {
    const edit = hiddenHistoryInitialEdit(entry.real, placeholderId);
    for (let attempt = 1; attempt <= HIDDEN_EDIT_ATTEMPTS; attempt++) {
        // Cancelled (echo deleted), or the client was replaced: stop quietly.
        if (pending.get(txnId) !== entry || !isCurrent()) return;
        try {
            await client.sendEvent(
                entry.roomId,
                "m.room.message" as never,
                edit as never,
            );
            if (pending.get(txnId) === entry) pending.delete(txnId);
            return;
        } catch (err) {
            if (classifySendError(err) === "terminal") break;
            if (attempt < HIDDEN_EDIT_ATTEMPTS) {
                await new Promise((resolve) =>
                    setTimeout(
                        resolve,
                        EDIT_BACKOFF_BASE_MS * 2 ** (attempt - 1),
                    ),
                );
            }
        }
    }
    if (pending.get(txnId) === entry) pending.delete(txnId);
    if (!isCurrent()) return;
    // The text never reached the server: take the placeholder back so no
    // empty "_" message is left in the room.
    try {
        await client.redactEvent(entry.roomId, placeholderId);
    } catch (err) {
        console.warn("[hiddenHistory] redaction of placeholder failed", err);
    }
    const text = typeof entry.real.body === "string" ? entry.real.body : "";
    showErrorToast(t("hiddenHistory.editFailed"), {
        label: t("hiddenHistory.copyText"),
        run: () => {
            void navigator.clipboard?.writeText(text).catch(() => {});
        },
    });
}

/** The placeholder's echo was cancelled (or failed to send): drop its entry. */
export function forgetHiddenSend(event: MatrixEvent): void {
    const txnId = event.getTxnId();
    if (!txnId) return;
    pending.get(txnId)?.settle();
    pending.delete(txnId);
}

/** The pending entry an id refers to: a txnId, a local id or a server id. */
function findPendingEntry(key: string): PendingHiddenSend | undefined {
    for (const [txnId, entry] of pending) {
        if (
            key === txnId ||
            key === entry.eventId ||
            key === `~${entry.roomId}:${txnId}`
        )
            return entry;
    }
    return undefined;
}

/**
 * Resolves once the initial edit of one of our placeholders has been sent,
 * given up on, or cancelled. A user edit must wait for it, or the initial
 * edit could land after the user's and overwrite it. Resolves at once when
 * there is no such pending edit. Accepts the same ids as
 * pendingHiddenHistoryContent.
 */
export function waitForInitialEdit(key: string): Promise<void> {
    return findPendingEntry(key)?.settled ?? Promise.resolve();
}

/**
 * The real content behind one of our own pending placeholders, so the timeline
 * can show the text before the edit lands. Accepts the echo's event, its
 * txnId, its local id (`~roomId:txnId`) or its server event id.
 */
export function pendingHiddenHistoryContent(
    key: MatrixEvent | string | null | undefined,
): Record<string, unknown> | null {
    if (!key) return null;
    if (typeof key === "string") return findPendingEntry(key)?.real ?? null;
    const txnId = key.getTxnId();
    if (txnId && pending.has(txnId)) return pending.get(txnId)!.real;
    const id = key.getId();
    return id ? pendingHiddenHistoryContent(id) : null;
}

// The display side (MessageItem) reads the real text of our own pending
// placeholders through this lookup. It answers for a local echo's id
// (`~roomId:txnId`), its bare txnId, and its server id once acknowledged.
setPendingLookup((id) => pendingHiddenHistoryContent(id) ?? undefined);
