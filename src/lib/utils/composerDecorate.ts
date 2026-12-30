// The rich editors' DOM for their plain-text model: markdown markers stay
// visible but styled, custom emote tokens get their image or become it, mentions
// and links get highlighted. composerDom reads the model back from it, taking the
// token of an emote that became its image from that image.

import { EMOJI_IMAGE_CLASS } from "./composerDom";
import { EMOJI_TOKEN_SOURCE } from "./imageShortcode";
import { isEmoteAt, shortcodesIn } from "./shortcodes";
import { bareUrlRegex, trimUrlTail } from "./urlTail";

export function escapeHtml(plain: string): string {
    return plain
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export interface DecorateOptions {
    /** Image URL for a custom emote's token (without colons), if any. */
    emojiSrc: (shortcode: string) => string | null;
    /** Whether an `@token` names someone (or a `#token` is a picked room
     *  link), to highlight it. */
    isMention?: (token: string) => boolean;
    /** Full known `@mention` / `#room link` tokens (including leading sigil)
     *  so multi-word names like `#Two Words` or `@John Doe` stay whole. */
    mentionTokens?: Iterable<string>;
    /** Show only a custom emote's image, not its `:token:` next to it. */
    hideEmojiCodes?: boolean;
}

// `__u__` and `_em_` must not follow a word character. That used to be a
// lookbehind, which Safari < 16.4 can't parse (here, at module level, it
// stopped the whole app loading); `inlineTokens` checks it instead.
// The URL alternative is urlTail.ts's pattern (case-insensitive, hence "i";
// nothing else here depends on case), trimmed in inlineTokens.
const TOKEN_RE = new RegExp(
    String.raw`(${bareUrlRegex().source}|@[^\s<]+|#[^\s<#]+|` +
        String.raw`\`[^\`\n]+\`|\*\*\*[^*\n][\s\S]*?\*\*\*|\*\*[^*\n][\s\S]*?\*\*|__[^_\n][\s\S]*?__(?![\w])|\*[^*\n]+\*|_[^_\n]+_(?![\w])|~~[^~\n]+~~|\|\|[^|\n]+\|\||:${EMOJI_TOKEN_SOURCE}:)`,
    "gi",
);

/** TOKEN_RE's matches, minus `_`/`__` tokens glued to a word, and expanding
 *  known multi-word `@mention` / `#room` tokens to their full text. A rejected
 *  `_`/`__` rescans from the next character, as the lookbehind's failed match did.
 *  A `:name:` that is no emote gives its last colon back, like shortcodesIn. */
function* inlineTokens(
    plain: string,
    sortedMentions: readonly string[],
    isEmote: (shortcode: string) => boolean,
): Generator<RegExpExecArray> {
    const re = new RegExp(TOKEN_RE.source, "gi");
    let match: RegExpExecArray | null;
    while ((match = re.exec(plain))) {
        if (
            match[0].startsWith("_") &&
            /\w/.test(plain[match.index - 1] ?? "")
        ) {
            re.lastIndex = match.index + 1;
            continue;
        }
        if (
            (match[0].startsWith("@") || match[0].startsWith("#")) &&
            sortedMentions.length > 0
        ) {
            const sigil = match[0][0];
            const index = match.index ?? 0;
            for (const known of sortedMentions) {
                if (known[0] !== sigil) continue;
                if (
                    plain.startsWith(known, index) &&
                    !/[\w:.-]/.test(plain[index + known.length] ?? "")
                ) {
                    match[0] = known;
                    re.lastIndex = index + known.length;
                    break;
                }
            }
        }
        if (/^https?:\/\//i.test(match[0])) {
            // Same end rule as the sender (urlTail.ts): the trimmed-off
            // `)` or `.` is rescanned as ordinary text.
            const url = trimUrlTail(match[0], plain.slice(0, match.index));
            if (url !== match[0]) {
                match[0] = url;
                re.lastIndex = match.index + url.length;
            }
        }
        if (
            match[0].startsWith(":") &&
            !isEmoteAt(plain, match.index, match[0].slice(1, -1), isEmote)
        ) {
            re.lastIndex = match.index + match[0].length - 1;
            continue;
        }
        yield match;
    }
}

// Firefox selects an image that is clicked in an editor, and the next key then
// replaces it, unless the image is marked like this. In Safari, Backspace and
// the arrow keys don't get past an image that is.
const EMOTE_ATTRIBUTES = navigator.userAgent.includes("Firefox/")
    ? ' contenteditable="false"'
    : "";

function emoteHtml(token: string, src: string, hideCode: boolean): string {
    if (!hideCode)
        return `<span class="composer-custom-emoji" spellcheck="false"><img class="composer-emoji-beside-code" src="${escapeHtml(src)}" alt="" draggable="false" contenteditable="false" />${escapeHtml(token)}</span>`;
    return `<img class="${EMOJI_IMAGE_CLASS}" src="${escapeHtml(src)}" alt="${escapeHtml(token)}" draggable="false"${EMOTE_ATTRIBUTES} />`;
}

/** Escaped `text` with its emotes as images, for the inside of `**bold**` etc. */
function escapeWithEmotes(
    text: string,
    emojiSrc: DecorateOptions["emojiSrc"],
    hideCodes: boolean,
): string {
    let html = "";
    let pos = 0;
    for (const { shortcode, index } of shortcodesIn(
        text,
        (code) => !!emojiSrc(code),
    )) {
        const token = `:${shortcode}:`;
        html += escapeHtml(text.slice(pos, index));
        html += emoteHtml(token, emojiSrc(shortcode)!, hideCodes);
        pos = index + token.length;
    }
    return html + escapeHtml(text.slice(pos));
}

export function decorateComposerText(
    plain: string,
    {
        emojiSrc,
        isMention = () => false,
        mentionTokens,
        hideEmojiCodes = false,
    }: DecorateOptions,
): string {
    const sortedMentions = mentionTokens
        ? [...mentionTokens]
              .filter((t) => t.length > 1 && (t[0] === "@" || t[0] === "#"))
              .sort((a, b) => b.length - a.length)
        : [];
    let html = "";
    let pos = 0;
    const isEmote = (shortcode: string) => !!emojiSrc(shortcode);
    const styled = (token: string) =>
        escapeWithEmotes(token, emojiSrc, hideEmojiCodes);
    for (const match of inlineTokens(plain, sortedMentions, isEmote)) {
        const token = match[0];
        const index = match.index ?? 0;
        html += escapeHtml(plain.slice(pos, index));

        if (token.startsWith(":")) {
            html += styled(token);
        } else if (
            (token.startsWith("@") || token.startsWith("#")) &&
            isMention(token)
        ) {
            html += `<span class="composer-mention" spellcheck="false">${escapeHtml(token)}</span>`;
        } else if (token.startsWith("@") || token.startsWith("#")) {
            // A name still being typed, or one that is not a known member or
            // room: it is not a pill, but the spell checker must not underline it.
            html += `<span spellcheck="false">${escapeHtml(token)}</span>`;
        } else if (/^https?:\/\//i.test(token)) {
            html += `<span class="composer-link">${escapeHtml(token)}</span>`;
        } else if (token.startsWith("`")) {
            html += `<code>${escapeHtml(token)}</code>`;
        } else if (token.startsWith("||")) {
            html += `<span class="composer-spoiler">${escapeHtml(token)}</span>`;
        } else if (token.startsWith("~~")) {
            html += `<del>${styled(token)}</del>`;
        } else if (token.startsWith("***")) {
            html += `<strong><em>${styled(token)}</em></strong>`;
        } else if (token.startsWith("**")) {
            html += `<strong>${styled(token)}</strong>`;
        } else if (token.startsWith("__")) {
            html += `<u>${styled(token)}</u>`;
        } else if (token.startsWith("*") || token.startsWith("_")) {
            html += `<em>${styled(token)}</em>`;
        } else {
            html += escapeHtml(token);
        }
        pos = index + token.length;
    }
    html += escapeHtml(plain.slice(pos));
    let out = html.replace(/\n/g, "<br>");
    // A trailing <br> renders as nothing in a contenteditable (and drops out
    // of innerText), so a message ending in a newline needs a placeholder
    // <br> to keep the empty line visible and round-trippable.
    if (plain.endsWith("\n")) out += "<br>";
    return out;
}
