/**
 * The single decision for what body text an OS notification is allowed to
 * carry. When the device-global "hide message text" privacy setting is on,
 * notifications say who messaged but never what they said.
 *
 * Pure: no SDK types, no DOM, no storage. The two notification producers that
 * cannot import this module — the web-push service worker (`static/sw.js`) and
 * the Android FCM service (`MatrixMessagingService.java`) — mirror these exact
 * comparisons by hand. Change one, change all three.
 */

/** Suffix used when the body is hidden or absent. */
import { t } from "$lib/i18n";
import { replyLine } from "./replyQuote";
export const HIDDEN_BODY_SUFFIX = t("notificationPrivacy.sentAMessage");

/** Last-resort text when there is neither a sender name nor a usable body. */
export const GENERIC_NOTIFICATION_BODY = t("notificationPrivacy.newMessage");

export interface NotificationBodyOptions {
    /** Display name (or MXID) of the sender; may be empty. */
    sender: string;
    /** Cleartext preview of the message; may be empty. */
    body: string;
    /** The device-global privacy setting. */
    hideBody: boolean;
    /**
     * What follows the sender's name when there is no text to show. Defaults
     * to HIDDEN_BODY_SUFFIX ("sent a message"); a custom event passes "sent
     * an update".
     */
    emptySuffix?: string;
    /** What the message replies to; a null sender is the user. */
    quote?: { sender: string | null; text: string } | null;
}

export function notificationBody({
    sender,
    body,
    hideBody,
    emptySuffix = HIDDEN_BODY_SUFFIX,
    quote,
}: NotificationBodyOptions): string {
    const name = sender.trim();
    const text = hideBody ? "" : body.trim();
    // Under the message: a closed notification shows only the first line.
    const reply =
        quote && !hideBody
            ? `\n${replyLine(quote.sender ?? t("callView.you"), quote.text)}`
            : "";
    if (text) return (name ? `${name}: ${text}` : text) + reply;
    return name ? `${name} ${emptySuffix}${reply}` : GENERIC_NOTIFICATION_BODY;
}
