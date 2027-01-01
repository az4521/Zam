// The line that says what a notified message replies to. Used by the page, and
// by static/sw.js through the push bundle (pushDecryptHeadless.ts), so no app
// imports. ReplyQuote.java and NotificationService.swift mirror it.

import { stripBodyFallback } from "./replyFallback";

export const MAX_QUOTE_LENGTH = 80;

export interface QuoteLabels {
    sticker: string;
    image: string;
    video: string;
    audio: string;
    file: string;
}

const ENGLISH: QuoteLabels = {
    sticker: "Sticker",
    image: "Image",
    video: "Video",
    audio: "Audio",
    file: "File",
};

const isObject = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * The event a message replies to, or null. Read from the content as sent: the
 * relation stays outside the encryption. A thread message's fallback relation
 * is not a reply.
 */
export function replyTargetId(content: unknown): string | null {
    const rel = isObject(content) ? content["m.relates_to"] : null;
    if (!isObject(rel)) return null;
    if (rel.rel_type === "m.thread" && rel.is_falling_back === true)
        return null;
    const reply = rel["m.in_reply_to"];
    const id = isObject(reply) ? reply.event_id : null;
    return typeof id === "string" && id ? id : null;
}

/** One short line for a replied-to message; "" when it can't be read. */
export function quotedText(
    type: unknown,
    content: unknown,
    labels: QuoteLabels = ENGLISH,
): string {
    if (!isObject(content)) return "";
    if (type === "m.sticker") return labels.sticker;
    // The marker of utils/hiddenHistory.ts: its body is only "_".
    if (type === "m.room.encrypted" || content["moe.crafty.hidden_history"])
        return "";
    const body = typeof content.body === "string" ? content.body : "";
    const kind = /^m\.(image|video|audio|file)$/.exec(String(content.msgtype));
    if (kind) {
        // The body is the file name, unless a separate one makes it a caption.
        const name = content.filename;
        if (typeof name !== "string" || !name || name === body || !body)
            return labels[kind[1] as keyof QuoteLabels];
    }
    const text = stripBodyFallback(body).replace(/\s+/g, " ").trim();
    const chars = [...text];
    return chars.length > MAX_QUOTE_LENGTH
        ? `${chars.slice(0, MAX_QUOTE_LENGTH).join("").trimEnd()}…`
        : text;
}

/** "↩ Bob: what they said", or only the name without a text. */
export function replyLine(name: string, text: string): string {
    return text ? `↩ ${name}: ${text}` : `↩ ${name}`;
}
