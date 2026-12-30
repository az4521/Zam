// Names of custom emoji and stickers: the image pack shortcode grammar
// (spec v1.19) and the `:name:` tokens the composer uses for them.

/** Longest shortcode the spec allows. */
export const MAX_IMAGE_SHORTCODE_LENGTH = 100;

const GRAMMAR = /^[A-Za-z0-9_-]{1,100}$/;

/** Whether a shortcode may be written to a pack. Packs made elsewhere can hold
 *  others; those are still shown, and can be renamed or removed. */
export function isValidImageShortcode(shortcode: string): boolean {
    return GRAMMAR.test(shortcode);
}

/** `text` made into a valid shortcode; "" when nothing of it is usable. */
export function toImageShortcode(text: string): string {
    return text
        .replace(/[^A-Za-z0-9_-]+/g, "_")
        .replace(/^_+/, "")
        .slice(0, MAX_IMAGE_SHORTCODE_LENGTH)
        .replace(/_+$/, "");
}

/** Source of a pattern for what stands between the colons: a shortcode, and
 *  a pack name after a slash when two packs share it (`cat/my_pack`). Dots and
 *  pluses are not in the grammar, but older packs have them. */
export const EMOJI_TOKEN_SOURCE = "[A-Za-z0-9_.+-]+(?:\\/[A-Za-z0-9_-]+)?";

/** The part of a custom emoji its token is made of. */
export interface TokenEmoji {
    shortcode: string;
    /** Set when another emoji already has the plain shortcode. */
    token?: string;
}

/** What to type between colons to get exactly this emoji. */
export function emojiToken(emoji: TokenEmoji): string {
    return emoji.token ?? emoji.shortcode;
}

/**
 * Every emoji of `packs`, in order. The first with a shortcode keeps the plain
 * `:name:`; a different image of the same name gets `:name/pack:` instead of
 * being hidden behind it. The same image under the same name is listed once.
 */
export function mergePackEmojis<E extends TokenEmoji & { mxcUrl: string }>(
    packs: readonly {
        name: string;
        source?: string;
        emojis: readonly E[];
    }[],
): (E & { source?: string })[] {
    const images = new Map<string, Set<string>>();
    const tokens = new Set<string>();
    const out: (E & { source?: string })[] = [];
    for (const pack of packs) {
        const slug = toImageShortcode(pack.name).toLowerCase() || "pack";
        for (const emoji of pack.emojis) {
            const known = images.get(emoji.shortcode);
            if (known?.has(emoji.mxcUrl)) continue;
            const entry = pack.source
                ? { ...emoji, source: pack.source }
                : { ...emoji };
            if (known) {
                known.add(emoji.mxcUrl);
                const base = `${emoji.shortcode}/${slug}`;
                let token = base;
                for (let n = 2; tokens.has(token); n++) token = `${base}_${n}`;
                tokens.add(token);
                entry.token = token;
            } else {
                images.set(emoji.shortcode, new Set([emoji.mxcUrl]));
            }
            out.push(entry);
        }
    }
    return out;
}
