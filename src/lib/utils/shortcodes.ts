import { EMOJI_TOKEN_SOURCE } from "./imageShortcode";

const TOKEN = new RegExp(`:(${EMOJI_TOKEN_SOURCE}):`);
const TOKEN_AT_START = new RegExp(`^${TOKEN.source}`);

/**
 * Whether the `:name:` at `index` of `text` is an emote. Two can share a colon
 * (`:sm:cat:`, typing a code right before an emote): the later one counts.
 */
export function isEmoteAt(
    text: string,
    index: number,
    name: string,
    isKnown: (shortcode: string) => boolean,
): boolean {
    if (!isKnown(name)) return false;
    const next = TOKEN_AT_START.exec(text.slice(index + name.length + 1));
    return !(next && isKnown(next[1]));
}

/** The `:shortcode:` tokens of `text` that name a known emote. */
export function* shortcodesIn(
    text: string,
    isKnown: (shortcode: string) => boolean,
): Generator<{ shortcode: string; index: number }> {
    const re = new RegExp(TOKEN, "g");
    let match: RegExpExecArray | null;
    while ((match = re.exec(text))) {
        const [, shortcode] = match;
        if (isEmoteAt(text, match.index, shortcode, isKnown))
            yield { shortcode, index: match.index };
        // Its last colon may be the first of the next one.
        else re.lastIndex--;
    }
}
