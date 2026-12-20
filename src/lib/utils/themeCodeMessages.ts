// Theme share codes in outgoing messages, for other Matrix clients.
//
// A Zam theme code is a long base64 blob. Zam renders it as a chip (themeCodes.ts),
// but other clients would show the whole blob. On send, each code in the body
// (and formatted_body) is swapped for a short placeholder, and the codes are
// kept, in order, under THEME_CODES_KEY. On render, Zam puts the codes back
// into the placeholder text before the chip pass, so Zam still shows the chip.
//
// Everything here is pure string/DOM work. Codes are only found and decoded by
// findThemeCodeSpans and decodeThemePreset (themeCodes.ts, themeShare.ts).

import { t } from "$lib/i18n";
import { findThemeCodeSpans } from "./themeCodes";
import { decodeThemePreset, type SharedPreset } from "./themeShare";

/** Content key that carries the hidden codes, in placeholder order. */
export const THEME_CODES_KEY = "moe.crafty.theme_codes";

/** Most codes hidden (and accepted) per message. */
const MAX_ENTRIES = 10;
const MAX_CODE_LENGTH = 70000;
const MAX_TEXT_LENGTH = 300;
/** Theme name characters shown in a placeholder. */
const MAX_NAME_CHARS = 100;

export interface ThemeCodeEntry {
    code: string;
    /** The exact placeholder text that replaced the code. */
    text: string;
}

function placeholderFor(preset: SharedPreset): string {
    const name = Array.from((preset.name ?? "").replace(/\s+/g, " ").trim())
        .slice(0, MAX_NAME_CHARS)
        .join("");
    return name
        ? t("themeCode.placeholder", { name })
        : t("themeCode.placeholderUnnamed");
}

function textNodes(root: DocumentFragment): Text[] {
    const out: Text[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        out.push(n as Text);
    }
    return out;
}

/** Replace up to `limit` codes in plain text, appending each to `entries`. */
function hideInText(
    text: string,
    limit: number,
    entries: ThemeCodeEntry[],
): string {
    const spans = findThemeCodeSpans(text)
        .filter((s) => s.code.length <= MAX_CODE_LENGTH)
        .slice(0, limit);
    if (spans.length === 0) return text;
    let out = "";
    let last = 0;
    for (const s of spans) {
        const placeholder = placeholderFor(s.preset);
        out += text.slice(last, s.start) + placeholder;
        entries.push({ code: s.code, text: placeholder });
        last = s.end;
    }
    return out + text.slice(last);
}

/** Same as hideInText, but over the text nodes of an HTML fragment. */
function hideInHtml(
    html: string,
    limit: number,
): { html: string; entries: ThemeCodeEntry[] } {
    const template = document.createElement("template");
    template.innerHTML = html;
    const entries: ThemeCodeEntry[] = [];
    let changed = false;
    for (const node of textNodes(template.content)) {
        const left = limit - entries.length;
        if (left <= 0) break;
        const next = hideInText(node.data, left, entries);
        if (next !== node.data) {
            node.data = next;
            changed = true;
        }
    }
    return { html: changed ? template.innerHTML : html, entries };
}

/**
 * Outgoing content with its theme codes replaced by placeholder text. The
 * formatted_body's codes define the hidden list (that is what Zam renders); a
 * plain body is used only when there is no formatted codes. Returns the same
 * object when there is nothing to hide. Codes beyond the limit are left as is.
 */
export function hideThemeCodes(
    content: Record<string, unknown>,
): Record<string, unknown> {
    const body = content.body;
    const html = content.formatted_body;
    let next: Record<string, unknown> | null = null;
    let entries: ThemeCodeEntry[] = [];

    if (typeof html === "string") {
        const r = hideInHtml(html, MAX_ENTRIES);
        if (r.entries.length > 0) {
            next = { ...content, formatted_body: r.html };
            entries = r.entries;
        }
    }
    if (typeof body === "string") {
        const plain: ThemeCodeEntry[] = [];
        const replaced = hideInText(body, MAX_ENTRIES, plain);
        if (replaced !== body) {
            next = next ?? { ...content };
            next.body = replaced;
            if (entries.length === 0) entries = plain;
        }
    }
    if (!next || entries.length === 0) return content;
    next[THEME_CODES_KEY] = entries;
    return next;
}

/**
 * The hidden codes carried by a message's content. The field is untrusted: a
 * non-array, more than MAX_ENTRIES entries, or a malformed entry yields no
 * entries (or skips just that entry).
 */
export function readThemeCodeEntries(content: unknown): ThemeCodeEntry[] {
    if (!content || typeof content !== "object") return [];
    const raw = (content as Record<string, unknown>)[THEME_CODES_KEY];
    if (!Array.isArray(raw) || raw.length > MAX_ENTRIES) return [];
    const out: ThemeCodeEntry[] = [];
    for (const item of raw) {
        if (!item || typeof item !== "object") continue;
        const { code, text } = item as Record<string, unknown>;
        if (typeof code !== "string" || code.length > MAX_CODE_LENGTH) continue;
        if (typeof text !== "string" || text.length === 0) continue;
        if (text.length > MAX_TEXT_LENGTH) continue;
        if (code.length === 0) continue;
        out.push({ code, text });
    }
    return out;
}

/**
 * Put the codes back in place of their placeholder text, in an already
 * sanitized HTML fragment, so the chip pass (themeCodeChipsHtml) can chip them.
 * Each entry replaces the first remaining occurrence of its text in a text node.
 * Entries whose code does not decode are skipped and their text stays, as do
 * placeholders inside links (the chip pass skips links too).
 */
export function restoreThemeCodesHtml(
    html: string,
    entries: ThemeCodeEntry[],
): string {
    const usable = entries.filter(
        (e) => e.text.length > 0 && decodeThemePreset(e.code) !== null,
    );
    if (usable.length === 0) return html;
    const template = document.createElement("template");
    template.innerHTML = html;
    const nodes = textNodes(template.content).filter(
        (n) => !n.parentElement?.closest("a"),
    );
    let changed = false;
    for (const entry of usable) {
        for (const node of nodes) {
            const at = node.data.indexOf(entry.text);
            if (at < 0) continue;
            node.data =
                node.data.slice(0, at) +
                entry.code +
                node.data.slice(at + entry.text.length);
            changed = true;
            break;
        }
    }
    return changed ? template.innerHTML : html;
}
