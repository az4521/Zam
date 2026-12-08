/**
 * Where a bare URL found in text really ends.
 *
 * The URL regexes used to stop at the first `)`, so a link like
 * `https://en.wikipedia.org/wiki/Matrix_(protocol)` lost its closing paren.
 * They now let parens through, and this trims what prose put after the URL:
 * trailing sentence punctuation, and a `)` with no `(` to close inside the URL
 * ("(see https://x.org/a)" keeps its bracket out of the link). Same rule as
 * GitHub's autolinker.
 *
 * Pure: no DOM.
 */

const TRAILING_PUNCT = /[.,!?:]$/;

function count(s: string, ch: string): number {
    let n = 0;
    for (const c of s) if (c === ch) n++;
    return n;
}

/** The URL part of a greedy match; the remainder is ordinary text after it. */
export function trimUrlTail(match: string): string {
    let url = match;
    for (;;) {
        if (TRAILING_PUNCT.test(url)) {
            url = url.slice(0, -1);
        } else if (url.endsWith(")") && count(url, ")") > count(url, "(")) {
            url = url.slice(0, -1);
        } else {
            return url;
        }
    }
}

/**
 * `text.replace(re, fn)` for URL regexes: `fn` gets the trimmed URL and the
 * trimmed-off tail is put back as plain text after its result.
 */
export function replaceUrls(
    text: string,
    re: RegExp,
    fn: (url: string) => string,
): string {
    return text.replace(re, (match) => {
        const url = trimUrlTail(match);
        return fn(url) + match.slice(url.length);
    });
}
