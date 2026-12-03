import {
    URL_PREVIEWS_KEY,
    URL_PREVIEWS_UNSTABLE_KEY,
    withUrlPreviewHints,
} from "$lib/utils/urlPreviews";
import { GALLERY_SEND_MSGTYPE } from "$lib/utils/gallery";

/**
 * "Hide edit history" privacy mode.
 *
 * With the setting on, a message is sent as a placeholder (body "_", carrying
 * the real relations and mentions, since an edit cannot change those) and the
 * real content follows at once as an m.replace edit. Later edits send a new
 * edit and then redact every earlier own edit. The original event never holds
 * the text, and only the newest edit exists, so nobody can read earlier
 * versions.
 *
 * Both markers are plain content keys (inside the ciphertext in encrypted
 * rooms). Other clients ignore them and simply show an edited message.
 */

/** Set to `true` on the placeholder event's top-level content. */
export const HIDDEN_HISTORY_PLACEHOLDER_KEY = "moe.crafty.hidden_history";

/** Set to `true` on the top-level content of the edit that delivers the
 *  message's first real content, so it is not shown as "(edited)". */
export const HIDDEN_HISTORY_INITIAL_EDIT_KEY =
    "moe.crafty.hidden_history.initial";

/** Body of a text placeholder. */
export const HIDDEN_HISTORY_PLACEHOLDER_BODY = "_";

type Content = Record<string, unknown> | undefined | null;

export function isHiddenHistoryPlaceholder(content: Content): boolean {
    return content?.[HIDDEN_HISTORY_PLACEHOLDER_KEY] === true;
}

export function isHiddenHistoryInitialEdit(content: Content): boolean {
    return content?.[HIDDEN_HISTORY_INITIAL_EDIT_KEY] === true;
}

const TEXT_MSGTYPES = new Set(["m.text", "m.notice", "m.emote"]);
const MEDIA_MSGTYPES = new Set(["m.image", "m.video", "m.audio", "m.file"]);

/** Keys a caption adds to a media or gallery event, plus the preview list
 *  (which describes the real text). */
const CAPTION_KEYS = [
    "format",
    "formatted_body",
    "filename",
    URL_PREVIEWS_KEY,
    URL_PREVIEWS_UNSTABLE_KEY,
];

/** Keys carried over from a media event onto the edit's top level, so the
 *  replacement reads as the same attachment. */
const MEDIA_TOP_LEVEL_KEYS = ["url", "file", "info"];

/**
 * The placeholder sent in place of `real` (the content a send would post).
 * Returns null when there is nothing to hide: an uncaptioned media or gallery
 * event, or a msgtype that is not editable in Zam.
 *
 * Text placeholders keep only msgtype, the body "_", the relation (reply or
 * thread) and the full mentions: an edit cannot change those, so they must be
 * on the original event. Captioned media keeps its attachment and drops the
 * caption, leaving the file name as body.
 */
export function hiddenHistoryPlaceholder(
    real: Record<string, unknown>,
): Record<string, unknown> | null {
    const msgtype = real.msgtype;
    if (typeof msgtype !== "string") return null;
    const mentions = real["m.mentions"] ?? {};
    let base: Record<string, unknown>;
    if (TEXT_MSGTYPES.has(msgtype)) {
        base = { msgtype, body: HIDDEN_HISTORY_PLACEHOLDER_BODY };
        if (real["m.relates_to"] !== undefined)
            base["m.relates_to"] = real["m.relates_to"];
    } else if (MEDIA_MSGTYPES.has(msgtype)) {
        if (!("filename" in real)) return null;
        base = { ...real };
        base.body = typeof real.filename === "string" ? real.filename : msgtype;
        for (const key of CAPTION_KEYS) delete base[key];
    } else if (msgtype === GALLERY_SEND_MSGTYPE) {
        if (!real.body) return null;
        base = { ...real, body: "" };
        for (const key of CAPTION_KEYS) delete base[key];
    } else {
        return null;
    }
    return {
        ...base,
        "m.mentions": mentions,
        [HIDDEN_HISTORY_PLACEHOLDER_KEY]: true,
    };
}

/**
 * The first real edit of a placeholder: an m.replace of `placeholderEventId`
 * whose m.new_content is the real content (minus its relation and markers).
 * Top-level mentions are empty, because the placeholder already notified.
 */
export function hiddenHistoryInitialEdit(
    real: Record<string, unknown>,
    placeholderEventId: string,
): Record<string, unknown> {
    const newContent: Record<string, unknown> = { ...real };
    delete newContent["m.relates_to"];
    delete newContent[HIDDEN_HISTORY_PLACEHOLDER_KEY];
    delete newContent[HIDDEN_HISTORY_INITIAL_EDIT_KEY];

    const body = typeof real.body === "string" ? real.body : "";
    const topLevel: Record<string, unknown> = {
        msgtype: real.msgtype,
        body: `* ${body}`,
        "m.mentions": {},
        [HIDDEN_HISTORY_INITIAL_EDIT_KEY]: true,
        "m.relates_to": { rel_type: "m.replace", event_id: placeholderEventId },
        "m.new_content": newContent,
    };
    if (typeof real.formatted_body === "string") {
        topLevel.format = real.format;
        topLevel.formatted_body = `* ${real.formatted_body}`;
    }
    if (typeof real.msgtype === "string" && MEDIA_MSGTYPES.has(real.msgtype)) {
        for (const key of MEDIA_TOP_LEVEL_KEYS) {
            if (real[key] !== undefined) topLevel[key] = real[key];
        }
    }
    return withUrlPreviewHints(topLevel);
}

/**
 * Whether the "(edited)" marker shows for a message. A placeholder whose only
 * edit is the initial one (the first real content, not a revision) is not
 * edited. `replacingContent` is the top-level content of the newest replacing
 * event (its getContent(), decrypted when encrypted), not m.new_content.
 */
export function editedMarkerVisible(
    hasReplacing: boolean,
    originalContent: Content,
    replacingContent: Content,
): boolean {
    if (!hasReplacing) return false;
    if (
        isHiddenHistoryPlaceholder(originalContent) &&
        isHiddenHistoryInitialEdit(replacingContent)
    )
        return false;
    return true;
}

/**
 * A placeholder whose real content has not arrived yet: nothing to show but
 * the waiting state, never the "_" body.
 */
export function isAwaitingHiddenEdit(
    hasReplacing: boolean,
    originalContent: Content,
): boolean {
    return !hasReplacing && isHiddenHistoryPlaceholder(originalContent);
}
