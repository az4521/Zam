// The content of a reply typed into a message notification.
//
// Shared by the running app (sendNotificationQuickReply in client.ts) and the
// hidden push page that sends it when no app runs (pushReplyHeadless.ts), so
// it must stay free of app imports: the push page bundle is built on its own.

import { buildReplyContent, withReplyMention } from "./replyContent";

export interface NotificationReplyTarget {
    /** The message the notification showed. */
    eventId: string;
    /** Its author, pinged when `ping` is on (never yourself). */
    senderId?: string | null;
    /** Its `m.relates_to` (in the clear even when encrypted). */
    relatesTo?: unknown;
}

export interface NotificationReplyParams {
    text: string;
    /** Markdown-rendered HTML, when the caller rendered any. */
    formattedText?: string;
    /** The message replied to; absent → a plain message in the room. */
    replyTo?: NotificationReplyTarget | null;
    ownUserId?: string | null;
    /** The "ping on reply" default (settings: replyPingDefault). */
    ping: boolean;
}

/** The thread root an `m.relates_to` places its event in, or null. */
export function threadRootOf(relatesTo: unknown): string | null {
    if (!relatesTo || typeof relatesTo !== "object") return null;
    const rel = relatesTo as Record<string, unknown>;
    if (rel.rel_type !== "m.thread") return null;
    return typeof rel.event_id === "string" && rel.event_id
        ? rel.event_id
        : null;
}

/**
 * A reply to the notified message: a real `m.in_reply_to` quoting it, kept in
 * its thread when it is in one (`is_falling_back: false`, as the composer's
 * reply-in-thread does).
 */
export function buildNotificationReplyContent(
    params: NotificationReplyParams,
): Record<string, unknown> {
    const { text, formattedText, replyTo, ownUserId, ping } = params;
    const mentions =
        withReplyMention({}, replyTo?.senderId, ping, ownUserId) ?? {};
    if (!replyTo?.eventId) {
        const plain: Record<string, unknown> = {
            msgtype: "m.text",
            body: text,
        };
        if (formattedText) {
            plain.format = "org.matrix.custom.html";
            plain.formatted_body = formattedText;
        }
        plain["m.mentions"] = mentions;
        return plain;
    }
    const content = buildReplyContent({
        replyEventId: replyTo.eventId,
        text,
        formattedText,
        mentions,
    }) as unknown as Record<string, unknown>;
    const root = threadRootOf(replyTo.relatesTo);
    if (root) {
        content["m.relates_to"] = {
            rel_type: "m.thread",
            event_id: root,
            is_falling_back: false,
            "m.in_reply_to": { event_id: replyTo.eventId },
        };
    }
    return content;
}
