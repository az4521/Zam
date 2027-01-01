/**
 * Discord-flavoured markdown → Matrix HTML
 *
 * Supported syntax:
 *   ***bold italic***   **bold**   *italic*   _italic_   __underline__
 *   ~~strikethrough~~   ||spoiler||   `inline code`
 *   ```lang\ncode block\n```
 *   # / ## / ### headings
 *   > blockquote
 *   - unordered list item
 *   1. ordered list item
 *   -# subtext (smaller muted text)
 *   <t:UNIX> / <t:UNIX:STYLE> inline timestamps (see inlineTimestamp.ts)
 *   <https://url> link without a preview (see urlPreviews.ts)
 */

import { inlineTimestampHtml, timestampTokenPattern } from "./inlineTimestamp";
import { hrefOf, replaceUrls } from "./urlTail";

export function escapeHtml(s: string): string {
    return s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function processInline(raw: string): { html: string; changed: boolean } {
    // Pull code spans, URLs, and emoji shortcodes out first so their content is never processed
    const spans: string[] = [];
    let s = raw.replace(/`([^`\n]+)`/g, (_, code) => {
        spans.push(`<code>${escapeHtml(code)}</code>`);
        return `\x02${spans.length - 1}\x03`;
    });
    // Timestamps before URLs and emoji: `<t:1700000000:F>` would otherwise
    // lose its colons to the emoji stash. A valid token becomes its <time>
    // element; an invalid one stays literal text.
    s = s.replace(timestampTokenPattern(), (token, secs: string, style) => {
        const html = inlineTimestampHtml(Number(secs), style);
        if (html === null) return token;
        spans.push(html);
        return `\x02${spans.length - 1}\x03`;
    });
    // `<https://...>` is a markdown autolink: a link without the brackets.
    // The brackets also mean "no preview" (see utils/urlPreviews.ts).
    s = s.replace(/<(https?:\/\/[^\s<>\x02]+)>/gi, (_, url: string) => {
        spans.push(
            `<a href="${escapeHtml(hrefOf(url))}">${escapeHtml(url)}</a>`,
        );
        return `\x02${spans.length - 1}\x03`;
    });
    // \x02 is excluded so a URL stops before a stashed span placeholder.
    // Where a URL ends (parens, markers around it...) is urlTail.ts's rule.
    s = replaceUrls(
        s,
        (url) => {
            spans.push(
                `<a href="${escapeHtml(hrefOf(url))}">${escapeHtml(url)}</a>`,
            );
            return `\x02${spans.length - 1}\x03`;
        },
        { extraStop: "\\x02" },
    );
    // Stash :emoji_shortcodes: so underscores/asterisks in names aren't formatted
    s = s.replace(/:[a-zA-Z0-9_+-]+:/g, (token) => {
        spans.push(escapeHtml(token));
        return `\x02${spans.length - 1}\x03`;
    });
    const hadSpans = spans.length > 0;
    // Keep the shrug whole: its `\_` is an arm, not an escape, and `_(ツ)_`
    // would italicise. Typed with 0-3 backslashes it comes out as ¯\_(ツ)_/¯.
    // Stashed after hadSpans so a bare shrug still sends as plain text.
    s = s.replace(/¯\\{0,3}_\(ツ\)\\?_\/¯/g, () => {
        spans.push("¯\\_(ツ)_/¯");
        return `\x02${spans.length - 1}\x03`;
    });

    // Stash backslash-escaped characters so they survive formatting passes
    const escaped: string[] = [];
    s = s.replace(/\\([\\`*_~|#>![\](){}])/g, (_, ch) => {
        escaped.push(escapeHtml(ch));
        return `\x04${escaped.length - 1}\x05`;
    });

    // Escape remaining HTML entities
    s = escapeHtml(s);

    // Apply inline formatting — longest/greedier markers first
    s = s.replace(/\|\|(.+?)\|\|/g, '<span data-mx-spoiler="">$1</span>');
    s = s.replace(/~~(.+?)~~/g, "<del>$1</del>");
    s = s.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    // `(^|\W)` stands in for a lookbehind (Safari < 16.4 can't parse one)
    // and is put back. Same matches: a previous match ends in `_`, a word
    // character, so it never takes a boundary the next one needed.
    s = s.replace(/(^|\W)__(.+?)__(?!\w)/g, "$1<u>$2</u>");
    s = s.replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");
    s = s.replace(/(^|\W)_([^_\n]+?)_(?!\w)/g, "$1<em>$2</em>");

    // Restore escaped characters and code spans
    s = s.replace(/\x04(\d+)\x05/g, (_, i) => escaped[+i]);
    s = s.replace(/\x02(\d+)\x03/g, (_, i) => spans[+i]);

    return {
        html: s,
        changed: hadSpans || escaped.length > 0 || s !== escapeHtml(raw),
    };
}

const BLOCK_HTML = /^<(?:pre|h[1-3]|ul|ol)\b/;

/**
 * Block elements bring their own spacing, so blank lines next to one would
 * show up as a second gap.
 */
function dropBlankLinesAroundBlocks(parts: string[]): string[] {
    const isBlock = (part: string | undefined) =>
        part !== undefined && BLOCK_HTML.test(part);
    const isBesideBlock = (index: number, step: 1 | -1) => {
        let neighbour = index + step;
        while (parts[neighbour] === "") neighbour += step;
        return isBlock(parts[neighbour]);
    };

    return parts.filter(
        (part, index) =>
            part !== "" ||
            (!isBesideBlock(index, -1) && !isBesideBlock(index, 1)),
    );
}

export function parseMarkdown(input: string): {
    formattedBody: string;
    hasFormatting: boolean;
} {
    let hasFormatting = false;
    const lines = input.split("\n");
    const parts: string[] = [];
    let i = 0;

    while (i < lines.length) {
        const raw = lines[i];
        // Strip a leading backslash that escapes a block-level marker
        const line = /^\\([>`#\-])/.test(raw) ? raw.slice(1) : raw;
        const blockEscaped = line !== raw;

        // Fenced code block
        if (!blockEscaped && line.trimStart().startsWith("```")) {
            const langMatch = line.trimStart().match(/^```(\w*)/);
            const lang = langMatch?.[1] ?? "";
            const codeLines: string[] = [];
            i++;
            while (
                i < lines.length &&
                !lines[i].trimStart().startsWith("```")
            ) {
                codeLines.push(escapeHtml(lines[i]));
                i++;
            }
            // If no content but a language was specified, use the language string as content
            let langAttr = "";
            let codeContent: string;
            if (codeLines.length === 0 && lang) {
                codeContent = escapeHtml(lang);
            } else {
                langAttr = lang ? ` class="language-${escapeHtml(lang)}"` : "";
                codeContent = codeLines.join("\n");
            }
            parts.push(`<pre><code${langAttr}>${codeContent}</code></pre>`);
            hasFormatting = true;
            i++;
            continue;
        }

        // Blockquote
        const isQuoteLine = (l: string | undefined) =>
            l !== undefined && (l.startsWith("> ") || l === ">");
        const quoteContent = line.startsWith("> ") ? line.slice(2) : "";
        // A bare ">" is only a blank line inside a quote; on its own it is
        // literal text, not an empty (invisible) blockquote.
        if (
            !blockEscaped &&
            isQuoteLine(line) &&
            (quoteContent.trim() !== "" ||
                isQuoteLine(lines[i - 1]) ||
                isQuoteLine(lines[i + 1]))
        ) {
            const content = quoteContent;
            const { html } = processInline(content);
            parts.push(`<blockquote>${html}</blockquote>`);
            hasFormatting = true;
            i++;
            continue;
        }

        // Headings (# / ## / ###)
        const hMatch = !blockEscaped ? line.match(/^(#{1,3})\s+(.+)/) : null;
        if (hMatch) {
            const level = hMatch[1].length;
            const { html } = processInline(hMatch[2]);
            parts.push(`<h${level}>${html}</h${level}>`);
            hasFormatting = true;
            i++;
            continue;
        }

        // Subtext (-# prefix)
        if (!blockEscaped && line.startsWith("-# ")) {
            const { html } = processInline(line.slice(3));
            parts.push(`<small>${html}</small>`);
            hasFormatting = true;
            i++;
            continue;
        }

        // Unordered list (lines starting with "- ")
        if (!blockEscaped && (line.startsWith("- ") || line === "-")) {
            const items: string[] = [];
            while (
                i < lines.length &&
                (lines[i].startsWith("- ") || lines[i] === "-")
            ) {
                const content = lines[i].startsWith("- ")
                    ? lines[i].slice(2)
                    : "";
                const { html } = processInline(content);
                items.push(`<li>${html}</li>`);
                i++;
            }
            parts.push(`<ul>${items.join("")}</ul>`);
            hasFormatting = true;
            continue;
        }

        // Ordered list (lines starting with "N. ")
        if (!blockEscaped && /^\d{1,9}\.\s/.test(line)) {
            // Blank lines or text between items split them into separate lists,
            // so each one carries the number it was typed with. Longer
            // numbers than nine digits stay plain text: browsers ignore them as
            // a start value and would show 1.
            const start = parseInt(line, 10);
            const startAttr = start !== 1 ? ` start="${start}"` : "";
            const items: string[] = [];
            while (i < lines.length && /^\d{1,9}\.\s/.test(lines[i])) {
                const content = lines[i].replace(/^\d+\.\s+/, "");
                const { html } = processInline(content);
                items.push(`<li>${html}</li>`);
                i++;
            }
            parts.push(`<ol${startAttr}>${items.join("")}</ol>`);
            hasFormatting = true;
            continue;
        }

        // Regular line with inline formatting
        const { html, changed } = processInline(line);
        if (changed) hasFormatting = true;
        parts.push(html);
        i++;
    }

    return {
        formattedBody: dropBlankLinesAroundBlocks(parts).join("<br>\n"),
        hasFormatting,
    };
}
