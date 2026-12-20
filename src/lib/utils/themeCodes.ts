// Theme share codes inside chat messages. A code is what encodeThemePreset
// (themeShare.ts) emits. Two formats are recognised:
//   v2 (current): the literal prefix "zam-theme:2." followed by base64url
//                 (A-Z a-z 0-9 - _), no padding.
//   v1 (legacy):  the literal prefix "zam-theme:" followed by standard base64
//                 (A-Z a-z 0-9 + /) with at most two trailing "=" pads.
// A code is only recognised when it decodes to a theme, so arbitrary text that
// merely starts with a prefix stays plain.
//
// findThemeCodeSpans is pure. themeCodeChipsHtml works on a parsed DOM (a
// <template>), rewriting only text nodes, and the chips are built with
// createElement and textContent, so a theme name is never parsed as markup.

import { decodeThemePreset, type SharedPreset } from "./themeShare";

const PREFIX_V1 = "zam-theme:";
const PREFIX_V2 = "zam-theme:2.";

/** Class on the chip button; the delegated click handler keys on the
 *  `data-zam-theme-code` attribute, not this class. */
export const THEME_CODE_CHIP_CLASS =
    "zam-theme-code inline-flex items-center gap-1 align-baseline rounded-md border border-zam-divider bg-zam-backgroundTertiary px-1.5 py-0.5 text-xs text-zam-textPrimary cursor-pointer hover:border-zam-accent transition-colors";

export interface ThemeCodeSpan {
    /** Index of the code's first character (the "z" of the prefix). */
    start: number;
    /** Index just past the code's last character. */
    end: number;
    code: string;
    preset: SharedPreset;
}

function isBase64(c: string | undefined): boolean {
    return (
        c !== undefined &&
        ((c >= "A" && c <= "Z") ||
            (c >= "a" && c <= "z") ||
            (c >= "0" && c <= "9") ||
            c === "+" ||
            c === "/")
    );
}

function isBase64Url(c: string | undefined): boolean {
    return (
        c !== undefined &&
        ((c >= "A" && c <= "Z") ||
            (c >= "a" && c <= "z") ||
            (c >= "0" && c <= "9") ||
            c === "-" ||
            c === "_")
    );
}

/** Characters that glue a code to surrounding text: a code next to them is
 *  part of a longer token (a word, a path, a base64 blob) and is skipped. */
function isGlue(c: string | undefined): boolean {
    return isBase64(c) || c === "=" || c === "-" || c === "_";
}

/**
 * Every decodable theme code in plain text, in order, non-overlapping. A
 * candidate is a prefix (v2 or v1), then one or more body characters of that
 * format (v1 may end with up to two "=" pads), bounded on both sides by a
 * non-glue character (or the string edge).
 */
export function findThemeCodeSpans(text: string): ThemeCodeSpan[] {
    const spans: ThemeCodeSpan[] = [];
    let from = 0;
    for (;;) {
        const start = text.indexOf(PREFIX_V1, from);
        if (start < 0) break;
        const v2 = text.startsWith(PREFIX_V2, start);
        const bodyStart = start + (v2 ? PREFIX_V2.length : PREFIX_V1.length);
        from = bodyStart;
        if (start > 0 && isGlue(text[start - 1])) continue;

        const inBody = v2 ? isBase64Url : isBase64;
        let bodyEnd = bodyStart;
        while (bodyEnd < text.length && inBody(text[bodyEnd])) bodyEnd++;
        if (bodyEnd === bodyStart) continue;

        let end = bodyEnd;
        if (!v2) {
            while (
                end < text.length &&
                end - bodyEnd < 2 &&
                text[end] === "="
            ) {
                end++;
            }
        }
        if (end < text.length && isGlue(text[end])) continue;

        const code = text.slice(start, end);
        const preset = decodeThemePreset(code);
        if (preset) {
            spans.push({ start, end, code, preset });
            from = end;
        }
    }
    return spans;
}

const PALETTE_ICON_SVG =
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>';

let paletteIcon: Element | null = null;

function makePaletteIcon(): Element {
    if (!paletteIcon) {
        const tpl = document.createElement("template");
        tpl.innerHTML = PALETTE_ICON_SVG;
        paletteIcon = tpl.content.firstElementChild as Element;
    }
    return paletteIcon.cloneNode(true) as Element;
}

function makeChip(code: string, label: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.setAttribute("type", "button");
    button.setAttribute("class", THEME_CODE_CHIP_CLASS);
    button.setAttribute("data-zam-theme-code", code);
    button.setAttribute("title", code);
    button.appendChild(makePaletteIcon());
    const span = document.createElement("span");
    // textContent, never innerHTML: the label is an untrusted theme name.
    span.textContent = label;
    button.appendChild(span);
    return button;
}

/**
 * Replace theme codes in the TEXT of a rendered HTML fragment with chip
 * buttons. The fragment is parsed into a <template> and only text nodes are
 * rewritten, so tags, attribute values and anything inside an anchor are left
 * exactly as they are. Codes inside <code>/<pre> are processed. Input must
 * already be sanitized HTML; the output is re-serialized from the DOM.
 */
export function themeCodeChipsHtml(
    html: string,
    label: (preset: SharedPreset) => string,
): string {
    if (!html.includes(PREFIX_V1)) return html;
    const template = document.createElement("template");
    template.innerHTML = html;
    const root = template.content;

    const texts: Text[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        texts.push(n as Text);
    }

    for (const node of texts) {
        const data = node.data;
        if (!data.includes(PREFIX_V1)) continue;
        if (node.parentElement?.closest("a")) continue;
        const spans = findThemeCodeSpans(data);
        if (spans.length === 0) continue;
        const frag = document.createDocumentFragment();
        let last = 0;
        for (const s of spans) {
            frag.appendChild(
                document.createTextNode(data.slice(last, s.start)),
            );
            frag.appendChild(makeChip(s.code, label(s.preset)));
            last = s.end;
        }
        frag.appendChild(document.createTextNode(data.slice(last)));
        node.replaceWith(frag);
    }
    return template.innerHTML;
}
