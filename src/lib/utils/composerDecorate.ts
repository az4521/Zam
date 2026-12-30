// The rich editors' DOM for their plain-text model: markdown markers stay
// visible but styled, custom emote tokens get their image, mentions and links
// get highlighted. The text content always equals the model (see composerDom).

import { EMOJI_TOKEN_SOURCE } from "./imageShortcode";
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
}

// `__u__` and `_em_` must not follow a word character. That used to be a
// lookbehind, which Safari < 16.4 can't parse (here, at module level, it
// stopped the whole app loading); `inlineTokens` checks it instead.
const CUSTOM_EMOJI_RE = new RegExp(`^:${EMOJI_TOKEN_SOURCE}:$`);
// The URL alternative is urlTail.ts's pattern (case-insensitive, hence "i";
// nothing else here depends on case), trimmed in inlineTokens.
const TOKEN_RE = new RegExp(
    String.raw`(${bareUrlRegex().source}|@[^\s<]+|#[^\s<#]+|` +
        String.raw`\`[^\`\n]+\`|\*\*\*[^*\n][\s\S]*?\*\*\*|\*\*[^*\n][\s\S]*?\*\*|__[^_\n][\s\S]*?__(?![\w])|\*[^*\n]+\*|_[^_\n]+_(?![\w])|~~[^~\n]+~~|\|\|[^|\n]+\|\||:${EMOJI_TOKEN_SOURCE}:)`,
    "gi",
);

/** TOKEN_RE's matches, minus `_`/`__` tokens glued to a word, and expanding
 *  known multi-word `@mention` / `#room` tokens to their full text. A rejected
 *  `_`/`__` rescans from the next character, as the lookbehind's failed match did. */
function* inlineTokens(
    plain: string,
    sortedMentions: readonly string[],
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
        yield match;
    }
}

function customEmojiHtml(
    token: string,
    emojiSrc: DecorateOptions["emojiSrc"],
): string | null {
    // Every inline token comes through here, so `*emoji*` or `_emoji_`
    // would otherwise lose its markers and match an emote named "emoji".
    if (!CUSTOM_EMOJI_RE.test(token)) return null;
    const src = emojiSrc(token.slice(1, -1));
    if (!src) return null;
    return `<span class="composer-custom-emoji" spellcheck="false"><img src="${escapeHtml(src)}" alt="" draggable="false" contenteditable="false" />${escapeHtml(token)}</span>`;
}

export function decorateComposerText(
    plain: string,
    { emojiSrc, isMention = () => false, mentionTokens }: DecorateOptions,
): string {
    const sortedMentions = mentionTokens
        ? [...mentionTokens]
              .filter((t) => t.length > 1 && (t[0] === "@" || t[0] === "#"))
              .sort((a, b) => b.length - a.length)
        : [];
    let html = "";
    let pos = 0;
    for (const match of inlineTokens(plain, sortedMentions)) {
        const token = match[0];
        const index = match.index ?? 0;
        html += escapeHtml(plain.slice(pos, index));

        const customEmoji = customEmojiHtml(token, emojiSrc);
        if (customEmoji) {
            html += customEmoji;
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
            html += `<del>${escapeHtml(token)}</del>`;
        } else if (token.startsWith("***")) {
            html += `<strong><em>${escapeHtml(token)}</em></strong>`;
        } else if (token.startsWith("**")) {
            html += `<strong>${escapeHtml(token)}</strong>`;
        } else if (token.startsWith("__")) {
            html += `<u>${escapeHtml(token)}</u>`;
        } else if (token.startsWith("*") || token.startsWith("_")) {
            html += `<em>${escapeHtml(token)}</em>`;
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
