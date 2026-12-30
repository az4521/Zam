import { escapeHtml, parseMarkdown } from "./markdown";
import { EMOJI_TOKEN_SOURCE, emojiToken } from "./imageShortcode";
import { matrixToUrl, parseMatrixLink } from "./matrixLinks";

/**
 * A composer map entry for a room link: a "#Room" token whose value is a
 * room permalink (matrix.to or matrix:) rather than a user id.
 */
export function isRoomLinkEntry(token: string, value: string): boolean {
    if (!token.startsWith("#")) return false;
    const target = parseMatrixLink(value);
    return (
        /^(https:\/\/matrix\.to\/|matrix:)/i.test(value) &&
        (target?.kind === "room" || target?.kind === "alias") &&
        !target.eventId
    );
}

/** Minimal shape the body-builder needs from a custom emoji (subset of client.ts CustomEmoji). */
export interface EmojiSubstitution {
    shortcode: string;
    mxcUrl: string; // mxc:// — embedded in formatted_body so other clients can proxy it
    /** What it is typed as, when another emoji has the plain shortcode. */
    token?: string;
    /** Description of the image, for the `alt` text. */
    body?: string;
}

const ENTITIES: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&#x27;": "'",
    "&#58;": ":",
    "&#64;": "@",
    "&#35;": "#",
};

function decodeEntities(text: string): string {
    return text.replace(/&(?:amp|lt|gt|quot|#\w+);/g, (e) => ENTITIES[e] ?? e);
}

/** A custom emoji's `alt`. The shortcode and mention passes run over the built
 *  HTML, so the characters they look for must not appear in it as such. */
function altText(body: string): string {
    return escapeHtml(body)
        .replace(/#(?!\w+;)/g, "&#35;")
        .replace(/:/g, "&#58;")
        .replace(/@/g, "&#64;");
}

export interface FormattedBodyInput {
    /** Inserted mention tokens (INCLUDING the leading "@") → userId. */
    mentions: Map<string, string>;
    /** Custom emoji available for :shortcode: substitution (from getCustomEmojis). */
    customEmojis: EmojiSubstitution[];
    /**
     * Room member userIds. A bare "@user:server" the sender TYPED (rather than
     * inserting via the autocomplete pill) is mentioned and linkified only when
     * it matches a member here. Without this a hand-typed mention never lands in
     * m.mentions.user_ids, so the target is never notified — the "can't ping the
     * bridged user from Zam, only from Cinny" report. Element/Cinny notify on
     * typed MXIDs too. Omitted → typed MXIDs are left alone (legacy behaviour).
     */
    memberIds?: Set<string>;
}

export interface FormattedBodyResult {
    /** formatted_body HTML, or null when NOTHING was applied (no md, no mention, no emoji). */
    html: string | null;
    /** Distinct userIds whose mention token actually appears in `plain`. */
    mentionedUserIds: string[];
    /** The text contains a standalone "@room" (sets m.mentions.room). */
    mentionsRoom: boolean;
}

/** `m.mentions` for an outgoing message, or undefined when it mentions nobody. */
export function mentionsFromFormatted(
    f: Pick<FormattedBodyResult, "mentionedUserIds" | "mentionsRoom">,
): { user_ids?: string[]; room?: boolean } | undefined {
    if (!f.mentionedUserIds.length && !f.mentionsRoom) return undefined;
    return {
        ...(f.mentionedUserIds.length ? { user_ids: f.mentionedUserIds } : {}),
        ...(f.mentionsRoom ? { room: true } : {}),
    };
}

/**
 * The custom emotes (`<img data-mx-emoticon>`) already in a message's
 * formatted_body, as shortcode → mxc substitutions. An edit re-renders the
 * plain `:shortcode:` text, so these let the emotes the message already had
 * survive even when their pack isn't in the sender's current emoji list.
 */
export function emoticonsFromHtml(
    html: string | undefined | null,
): EmojiSubstitution[] {
    if (!html) return [];
    const out: EmojiSubstitution[] = [];
    for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
        if (!/\bdata-mx-emoticon\b/i.test(tag)) continue;
        const src = /\bsrc\s*=\s*"(mxc:\/\/[^"]+)"/i.exec(tag)?.[1];
        // The title is the shortcode; alt can be a description instead. Senders
        // differ on whether they carry the colons (":blob:" vs "blob").
        const attr = (re: RegExp) =>
            decodeEntities(re.exec(tag)?.[1] ?? "").replace(/^:|:$/g, "");
        const alt = attr(/\balt\s*=\s*"([^"]*)"/i);
        const shortcode = attr(/\btitle\s*=\s*"([^"]*)"/i) || alt;
        if (src && /^[A-Za-z0-9_.+-]+$/.test(shortcode))
            out.push({
                shortcode,
                mxcUrl: src,
                ...(alt && alt !== shortcode ? { body: alt } : {}),
            });
    }
    return out;
}

/**
 * The @mention pills already in a message's formatted_body, as token → userId
 * (the same shape as the composer's pending-mention map, keys include the
 * leading "@"). An edit re-renders the plain text, so these let the pills the
 * message already had be rebuilt. Only matrix.to user links count; room and
 * event links are ignored. Regex only, no DOM.
 */
export function mentionsFromHtml(
    html: string | undefined | null,
): Map<string, string> {
    const out = new Map<string, string>();
    if (!html) return out;
    const textOf = (s: string) =>
        decodeEntities(s.replace(/<[^>]*>/g, "")).trim();
    // Room links the room autocomplete inserted ("#Room" → its permalink),
    // so an edit keeps them as links.
    for (const [, rawHref, inner] of html.matchAll(
        /<a\b[^>]*?\bhref\s*=\s*"((?:https:\/\/matrix\.to\/|matrix:)[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
    )) {
        const text = textOf(inner);
        const href = textOf(rawHref);
        if (isRoomLinkEntry(text, href)) out.set(text, href);
    }
    for (const [, href, inner] of html.matchAll(
        /<a\b[^>]*?\bhref\s*=\s*"https:\/\/matrix\.to\/#\/([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
    )) {
        // The id ends at the first "?" (query) or "/" (event/room suffix).
        // Decode after cutting so an encoded "%40" becomes "@".
        const rawId = href.split(/[?/]/)[0];
        let id: string;
        try {
            id = decodeURIComponent(rawId);
        } catch {
            continue;
        }
        if (!id.startsWith("@") || !id.includes(":")) continue;
        const text = textOf(inner);
        if (!text) continue;
        out.set(text, id);
    }
    return out;
}

/**
 * Build a message's outgoing rich body: markdown → HTML, custom-emoji shortcode
 * substitution, and @mention tokens → matrix.to links, collecting mentioned userIds.
 * Pure — no SDK, no DOM. Callers supply the mention map and emoji list.
 */
export function buildFormattedBody(
    plain: string,
    input: FormattedBodyInput,
): FormattedBodyResult {
    // Apply markdown formatting
    const { formattedBody, hasFormatting } = parseMarkdown(plain);
    let html = formattedBody;
    let changed = hasFormatting;

    // Apply custom emoji shortcode substitution
    const tokens = new Set(
        [
            ...plain.matchAll(new RegExp(`:(${EMOJI_TOKEN_SOURCE})(?=:)`, "g")),
        ].map((m) => m[1]),
    );
    if (tokens.size > 0) {
        const lookup = new Map(
            input.customEmojis.map((e) => [emojiToken(e), e]),
        );
        for (const token of tokens) {
            const emoji = lookup.get(token);
            if (!emoji) continue;
            const { shortcode, mxcUrl, body } = emoji;
            const tag = `<img data-mx-emoticon src="${escapeHtml(mxcUrl)}" alt="${altText(body || shortcode)}" title="${escapeHtml(shortcode)}" height="32" />`;
            const next = html.replaceAll(`:${token}:`, () => tag);
            if (next === html) continue;
            html = next;
            changed = true;
        }
    }

    // Combine the explicit (pill) mentions with any bare "@user:server" the
    // sender typed that resolves to a room member — otherwise a hand-typed
    // mention never reaches m.mentions.user_ids and the target isn't notified.
    const mentions = new Map(input.mentions);
    if (input.memberIds && input.memberIds.size) {
        const already = new Set(mentions.values());
        for (const match of plain.matchAll(/@\S+/g)) {
            let token = match[0];
            if (!token.includes(":")) continue;
            // A trailing ")", ".", ",", etc. is sentence punctuation, not part
            // of the MXID (server names contain dots), so peel it back until the
            // token matches a real member id.
            while (token.length > 1 && !input.memberIds.has(token)) {
                if (!/[.,!?;:)\]}"']$/.test(token)) break;
                token = token.slice(0, -1);
            }
            if (
                input.memberIds.has(token) &&
                !mentions.has(token) &&
                !already.has(token)
            ) {
                mentions.set(token, token);
                already.add(token);
            }
        }
    }

    // Replace @-mention tokens with Matrix mention links. Keys already
    // include the leading "@". The negative lookahead matches whole tokens
    // only, so "@alice" doesn't match inside "@alice:hs" or "@alicia".
    const mentionedUserIds: string[] = [];
    for (const [token, userId] of mentions) {
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const pattern = `${escaped}(?![\\w:.-])`;
        // A "#Room" picked from the room autocomplete maps to the room's
        // link (matrix.to or matrix:): a link, not a ping. Room names are
        // free text, so the token is matched in its HTML-escaped form.
        if (isRoomLinkEntry(token, userId)) {
            if (!new RegExp(pattern).test(plain)) continue;
            const htmlToken = escapeHtml(token);
            const htmlPattern = new RegExp(
                `${htmlToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w:.-])`,
                "g",
            );
            const link = `<a href="${escapeHtml(userId)}">${htmlToken}</a>`;
            const next = html.replace(htmlPattern, () => link);
            if (next !== html) {
                html = next;
                changed = true;
            }
            continue;
        }
        if (new RegExp(pattern).test(plain)) {
            // The token and the id are escaped like the room-link branch above:
            // html holds the escaped form. The id is percent-encoded (spec v1.20
            // requires matrix.to identifiers to be).
            const htmlToken = escapeHtml(token);
            const htmlPattern = `${htmlToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w:.-])`;
            const link = `<a href="${escapeHtml(matrixToUrl(userId))}">${htmlToken}</a>`;
            html = html.replace(new RegExp(htmlPattern, "g"), () => link);
            if (!mentionedUserIds.includes(userId))
                mentionedUserIds.push(userId);
            changed = true;
        }
    }

    const mentionsRoom = /(^|\s)@room(?![\w:.-])/.test(plain);

    return { html: changed ? html : null, mentionedUserIds, mentionsRoom };
}
