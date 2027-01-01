import { escapeHtml } from "./markdown";
import { createLruMemo } from "./lruMemo";
import { renderHtml } from "./twemoji";

// Names are drawn in every message and member row. Text without any of these
// has no emoji, so it skips the DOM pass: pictographs, flag letters, keycaps,
// lone skin tones and the one private-use glyph Twemoji draws.
const MAY_HAVE_EMOJI =
    /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20E3\u{1F3FB}-\u{1F3FF}\uE50A]/u;

const cache = createLruMemo<string>(1000);

/**
 * Render untrusted PLAIN TEXT (a display name, a room name) as HTML with its
 * emoji replaced by Twemoji <img> tags.
 *
 * `renderHtml` in ./twemoji expects HTML and will happily pass markup through,
 * so the text MUST be escaped first — this wrapper is the only sanctioned way
 * to put a name behind `{@html}`. Never call `renderHtml` on raw text.
 */
export function renderPlainTextWithTwemoji(
    text: string,
    className = "name-twemoji",
): string {
    const escaped = escapeHtml(text);
    if (!MAY_HAVE_EMOJI.test(text)) return escaped;
    return cache.get(`${className}\u0000${text}`, () =>
        renderHtml(escaped, className),
    );
}
