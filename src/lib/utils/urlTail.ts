/**
 * Finding bare http(s) URLs in text: one pattern and one end rule shared by
 * the composer highlight, the markdown sender, the received-plain-text
 * linkifier and the link-preview finder, so all four agree.
 *
 * The pattern is greedy and the end is then trimmed of what the surrounding
 * prose put there (the approach of GitHub's autolinker):
 * - sentence punctuation and quotes: `.`, `,`, `!`, `?`, `:`, `;`, `'`
 *   (an apostrophe inside, as in `O'Brien`, stays);
 * - a closing `)`, `]` or `}` with no opener inside the URL, so
 *   `.../Matrix_(protocol)` and `http://[::1]/` keep theirs but
 *   "(see https://x.org)" does not take the bracket;
 * - a formatting marker run (`**`, `__`, `~~`, `||`, `*`, `_`) that also sits
 *   right before the URL: `**https://x.org**` is a bold link, while
 *   `https://x.org/a_b_` keeps its underscore;
 * - in HTML-escaped text, a trailing entity (`&gt;` of `<https://x>`).
 *
 * The scheme is matched case-insensitively (phone keyboards capitalise
 * "Https://"); `hrefOf` lower-cases it for the link target.
 *
 * Pure: no DOM.
 */

/**
 * Characters that can never be part of a bare URL: whitespace, `<>"`, zero
 * width spaces, and CJK punctuation (full-width brackets, the ideographic
 * full stop and comma...), which CJK prose puts right against a URL.
 */
const URL_STOP =
    '\\s<>"\\u200B-\\u200D\\u2060\\uFEFF\\u3000-\\u3003\\u3008-\\u3011\\u3014-\\u301F\\uFF01\\uFF08\\uFF09\\uFF0C\\uFF0E\\uFF1A\\uFF1B\\uFF1F\\uFF3B\\uFF3D\\uFF5B\\uFF5D';

/**
 * A global, case-insensitive regex for greedy bare-URL matches, to be trimmed
 * with trimUrlTail (or used through replaceUrls / findUrls). `extraStop` adds
 * characters (regex class syntax) the caller's context reserves, such as a
 * stash placeholder. With `escaped`, the match also stops before `&lt;` /
 * `&gt;`, which stand for `<` / `>` in HTML-escaped text.
 */
export function bareUrlRegex(extraStop = "", escaped = false): RegExp {
    const char = `[^${URL_STOP}${extraStop}]`;
    const body = escaped ? `(?:(?!&[lg]t;)${char})*` : `${char}*`;
    return new RegExp(`https?:\\/\\/${body}`, "gi");
}

const TRAILING_PUNCT = /[.,!?:']$/;
const TRAILING_ENTITY = /&(?:#\d+|#x[0-9a-f]+|[a-z]+);$/i;
const CLOSERS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
const MARKERS = "*_~|";

function count(s: string, ch: string): number {
    let n = 0;
    for (const c of s) if (c === ch) n++;
    return n;
}

/** Length of the run of `ch` at the end of `s`. */
function runAtEnd(s: string, ch: string): number {
    let n = 0;
    while (n < s.length && s[s.length - 1 - n] === ch) n++;
    return n;
}

/**
 * The URL part of a greedy match; the rest is ordinary text after it.
 * `before` is the text right before the match (for formatting markers);
 * `escaped` says the text is HTML-escaped (entities are trimmed whole).
 */
export function trimUrlTail(
    match: string,
    before = "",
    escaped = false,
): string {
    let url = match;
    const marker = before.slice(-1);
    let markerRun = MARKERS.includes(marker) ? runAtEnd(before, marker) : 0;
    for (;;) {
        const last = url.slice(-1);
        if (TRAILING_PUNCT.test(url)) {
            url = url.slice(0, -1);
        } else if (last === ";") {
            const entity = escaped ? TRAILING_ENTITY.exec(url) : null;
            url = url.slice(0, entity ? -entity[0].length : -1);
        } else if (
            CLOSERS[last] &&
            count(url, last) > count(url, CLOSERS[last])
        ) {
            url = url.slice(0, -1);
        } else if (markerRun > 0 && last === marker) {
            const n = Math.min(markerRun, runAtEnd(url, marker));
            url = url.slice(0, -n);
            markerRun = 0;
        } else {
            return url;
        }
    }
}

/** The link target for a found URL: its scheme lower-cased. */
export function hrefOf(url: string): string {
    return url.replace(/^https?:/i, (s) => s.toLowerCase());
}

/**
 * `text.replace(bareUrlRegex(...), fn)` with the end rule applied: `fn` gets
 * the trimmed URL and the trimmed-off tail is put back as plain text after
 * its result.
 */
export function replaceUrls(
    text: string,
    fn: (url: string) => string,
    { extraStop = "", escaped = false } = {},
): string {
    return text.replace(
        bareUrlRegex(extraStop, escaped),
        (match: string, offset: number) => {
            const url = trimUrlTail(match, text.slice(0, offset), escaped);
            return fn(url) + match.slice(url.length);
        },
    );
}

/** The trimmed bare URLs in plain text, in order, as typed. */
export function findUrls(text: string, extraStop = ""): string[] {
    const out: string[] = [];
    for (const m of text.matchAll(bareUrlRegex(extraStop))) {
        out.push(trimUrlTail(m[0], text.slice(0, m.index)));
    }
    return out;
}
