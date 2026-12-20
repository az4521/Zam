/**
 * Sanitiser for custom CSS carried by shareable themes.
 *
 * A theme is applied with one click, so the CSS must never make the browser
 * fetch anything (an IP grabber), now or via tricks. This module is a small,
 * dependency-free tokenizer. It copies the user's text and removes only the
 * pieces that are not allowed (declarations, rules, at-rules), so formatting,
 * whitespace and comments are preserved.
 *
 * url() and src() are allowed only with a data: URL argument, since data: URLs
 * never touch the network. image-set() stays forbidden (its string form can
 * name any URL).
 *
 * No regex lookbehind and no eval, so it runs on old WebViews and iOS Safari.
 */

/** Maximum accepted length (characters) of theme CSS. Longer input yields "". */
export const THEME_CSS_MAX = 32768;

/**
 * Function names that stay forbidden. url() and src() are handled separately:
 * they are allowed only with a data: URL argument (see urlTokenEnd).
 */
const FORBIDDEN_FUNCTIONS = [
    "image",
    "image-set",
    "cross-fade",
    "element",
    "expression",
    "paint",
];

/** Properties that can load script or bind XBL. Matched case-insensitively, with any vendor prefix. */
const FORBIDDEN_PROPERTIES = ["behavior", "-moz-binding"];

/**
 * At-rules allowed with a block. Anything else (@import, @namespace, @charset,
 * @document, @-moz-document, @font-feature-values, unknown) is dropped.
 * @font-face is allowed; its declarations are checked like any other.
 */
const ALLOWED_AT_BLOCKS = new Set([
    "media",
    "supports",
    "container",
    "layer",
    "keyframes",
    "-webkit-keyframes",
    "-moz-keyframes",
    "scope",
    "starting-style",
    "property",
    "page",
    "counter-style",
    "font-face",
]);

/** At-rules allowed in statement form (no block). Only `@layer a, b;` is needed. */
const ALLOWED_AT_STATEMENTS = new Set(["layer"]);

/** Thrown internally to reject the whole input. Converted to "" at the boundary. */
const REJECT = new Error("theme css rejected");

/** C0 control characters except tab, LF, FF and CR. NUL is included. */
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000e-\u001f]/g;

interface ParseState {
    readonly s: string;
    i: number;
}

interface BodyResult {
    /** Output text for the body, excluding the closing brace. */
    readonly text: string;
    /** True when at least one statement in the body was kept. */
    readonly kept: boolean;
}

interface UrlToken {
    /** Index just past the closing ")", or -1 when there is none. */
    readonly end: number;
    /** True when the token is a data: URL that the browser will not fetch. */
    readonly valid: boolean;
}

function isSpace(c: string): boolean {
    return c === " " || c === "\t" || c === "\n" || c === "\r" || c === "\f";
}

function isIdentChar(c: string): boolean {
    const n = c.charCodeAt(0);
    return (
        (n >= 48 && n <= 57) || // 0-9
        (n >= 65 && n <= 90) || // A-Z
        (n >= 97 && n <= 122) || // a-z
        n === 45 || // -
        n === 95 || // _
        n >= 128
    );
}

/** Index just past the string starting at `start` (a quote char). Returns -1 if unterminated. */
function stringEnd(text: string, start: number): number {
    const quote = text.charAt(start);
    let k = start + 1;
    while (k < text.length) {
        const ch = text.charAt(k);
        if (ch === "\\") {
            k += 2;
        } else if (ch === quote) {
            return k + 1;
        } else if (ch === "\n" || ch === "\r" || ch === "\f") {
            return -1;
        } else {
            k++;
        }
    }
    return -1;
}

function isForbiddenFunctionName(ident: string): boolean {
    // ident is lowercased. Matches the name itself or any vendor-prefixed form (-webkit-image-set, x-image).
    return FORBIDDEN_FUNCTIONS.some(
        (name) => ident === name || ident.endsWith("-" + name),
    );
}

/** url and src, with or without a vendor prefix. ident is lowercased. */
function isUrlLikeName(ident: string): boolean {
    return (
        ident === "url" ||
        ident === "src" ||
        ident.endsWith("-url") ||
        ident.endsWith("-src")
    );
}

/** True when `text` starts with "data:" (ASCII case-insensitive), as a literal prefix. */
function startsWithDataScheme(text: string): boolean {
    return text.length >= 5 && text.slice(0, 5).toLowerCase() === "data:";
}

function isBlank(text: string): boolean {
    for (let k = 0; k < text.length; k++) {
        if (!isSpace(text.charAt(k))) return false;
    }
    return true;
}

/**
 * Unquoted data: URL argument. Rejects anything the browser would treat as a
 * bad-url: quotes, parentheses, backslashes and internal whitespace.
 */
function isUnquotedDataUrl(arg: string): boolean {
    if (!startsWithDataScheme(arg) || arg.length === 5) return false;
    for (let k = 0; k < arg.length; k++) {
        const c = arg.charAt(k);
        if (
            isSpace(c) ||
            c === '"' ||
            c === "'" ||
            c === "(" ||
            c === ")" ||
            c === "\\"
        )
            return false;
    }
    return true;
}

/**
 * Reads a url( token whose argument starts at `argStart` (just after "("). The
 * token runs to the first ")" (after the string, for a quoted argument), so
 * ";", "{" and "}" inside it never split a statement.
 */
function urlTokenEnd(text: string, argStart: number): UrlToken {
    let p = argStart;
    while (p < text.length && isSpace(text.charAt(p))) p++;
    const quote = text.charAt(p);
    if (quote === '"' || quote === "'") {
        const sEnd = stringEnd(text, p);
        if (sEnd < 0) return { end: -1, valid: false };
        const close = text.indexOf(")", sEnd);
        if (close < 0) return { end: -1, valid: false };
        const content = text.slice(p + 1, sEnd - 1);
        // Only whitespace may follow the string (no url modifiers).
        const valid =
            startsWithDataScheme(content) && isBlank(text.slice(sEnd, close));
        return { end: close + 1, valid };
    }
    const close = text.indexOf(")", p);
    if (close < 0) return { end: -1, valid: false };
    let arg = text.slice(p, close);
    let e = arg.length;
    while (e > 0 && isSpace(arg.charAt(e - 1))) e--;
    arg = arg.slice(0, e);
    return { end: close + 1, valid: isUnquotedDataUrl(arg) };
}

/**
 * True when `text` (comment-stripped, trimmed or not) contains a forbidden
 * function outside strings: image(), image-set(), cross-fade(), element(),
 * expression(), paint(), any url()/src() that is not a data: URL, or url/src
 * with whitespace before "(".
 */
function hasForbiddenFunction(text: string): boolean {
    let i = 0;
    while (i < text.length) {
        const c = text.charAt(i);
        if (c === '"' || c === "'") {
            const end = stringEnd(text, i);
            i = end < 0 ? text.length : end;
            continue;
        }
        if (isIdentChar(c)) {
            let j = i;
            while (j < text.length && isIdentChar(text.charAt(j))) j++;
            const ident = text.slice(i, j).toLowerCase();
            let k = j;
            while (k < text.length && isSpace(text.charAt(k))) k++;
            if (text.charAt(k) === "(") {
                if (isUrlLikeName(ident)) {
                    if (k !== j) return true;
                    const token = urlTokenEnd(text, k + 1);
                    if (!token.valid) return true;
                    i = token.end;
                    continue;
                }
                if (isForbiddenFunctionName(ident)) return true;
            }
            i = j;
            continue;
        }
        i++;
    }
    return false;
}

/** Lowercased at-rule name of a statement starting with "@". */
function atRuleName(text: string): string {
    let j = 1;
    while (j < text.length && isIdentChar(text.charAt(j))) j++;
    return text.slice(1, j).toLowerCase();
}

function isForbiddenProperty(prop: string): boolean {
    const lower = prop.trim().toLowerCase();
    return FORBIDDEN_PROPERTIES.some(
        (name) => lower === name || lower.endsWith(name),
    );
}

/** Trailing whitespace of `text` (used to keep the line break before a closing brace). */
function trailingSpace(text: string): string {
    let k = text.length;
    while (k > 0 && isSpace(text.charAt(k - 1))) k--;
    return text.slice(k);
}

/**
 * A statement whose raw text has a comment and whose checked text mentions url or
 * src. Comments can split a name from its "(" in ways the browser reads
 * differently, so such statements are dropped.
 */
function commentHazard(raw: string, chk: string): boolean {
    return raw.indexOf("/*") >= 0 && /url|src/i.test(chk);
}

/**
 * Whether a statement (checked text `text`, trimmed, non-empty) may stay.
 * `blocked` is set for backslashes outside strings and comment hazards.
 * `term` is the character that ended it: ";", "}" or "" (end of input).
 */
function isKeptStatement(
    text: string,
    blocked: boolean,
    nested: boolean,
    term: string,
): boolean {
    if (blocked || hasForbiddenFunction(text)) return false;
    if (text.charAt(0) === "@") {
        return term !== "}" && ALLOWED_AT_STATEMENTS.has(atRuleName(text));
    }
    // Top-level declarations cannot apply to anything, so they are dropped.
    if (!nested) return false;
    const colon = text.indexOf(":");
    return colon > 0 && !isForbiddenProperty(text.slice(0, colon));
}

/** Whether a block prelude (checked text, trimmed) may keep its block. */
function isKeptPrelude(text: string, blocked: boolean): boolean {
    if (!text || blocked || hasForbiddenFunction(text)) return false;
    return text.charAt(0) !== "@" || ALLOWED_AT_BLOCKS.has(atRuleName(text));
}

/**
 * Parse statements until a closing brace (nested) or end of input (top level).
 *
 * Each statement keeps two texts: `raw` (the user's original text, comments and
 * whitespace included) and `chk` (the same text with comments removed, which is
 * what the safety checks read). Kept statements are emitted from `raw`; dropped
 * ones are not emitted. Throws REJECT on any structural problem.
 */
function parseBody(st: ParseState, nested: boolean): BodyResult {
    const s = st.s;
    let out = "";
    let kept = false;
    let raw = "";
    let chk = "";
    let esc = false;

    const reset = (): void => {
        raw = "";
        chk = "";
        esc = false;
    };

    /** Emit or drop the pending simple statement (a declaration, @layer statement, or whitespace). */
    const finish = (term: string): void => {
        const text = chk.trim();
        if (!text) {
            // Whitespace and comments only: keep as-is.
            out += raw;
        } else if (
            isKeptStatement(text, esc || commentHazard(raw, chk), nested, term)
        ) {
            out += raw + (term === ";" ? ";" : "");
            kept = true;
        } else if (term === "}") {
            // Dropped declaration right before the closing brace: keep the line break before it.
            out += trailingSpace(raw);
        }
        reset();
    };

    while (st.i < s.length) {
        const c = s.charAt(st.i);

        if (c === "/" && s.charAt(st.i + 1) === "*") {
            const end = s.indexOf("*/", st.i + 2);
            if (end < 0) throw REJECT;
            // Comments are inert: kept in raw, removed from chk so checks see through them.
            raw += s.slice(st.i, end + 2);
            st.i = end + 2;
            continue;
        }

        if (c === '"' || c === "'") {
            const end = stringEnd(s, st.i);
            if (end < 0) throw REJECT;
            const str = s.slice(st.i, end);
            raw += str;
            chk += str;
            st.i = end;
            continue;
        }

        if (isIdentChar(c)) {
            let j = st.i;
            while (j < s.length && isIdentChar(s.charAt(j))) j++;
            const ident = s.slice(st.i, j).toLowerCase();
            if (s.charAt(j) === "(" && isUrlLikeName(ident)) {
                // A url( token is one opaque unit: its ";", "{" and "}" do not split statements.
                const token = urlTokenEnd(s, j + 1);
                if (token.end < 0) throw REJECT;
                const span = s.slice(st.i, token.end);
                raw += span;
                chk += span;
                st.i = token.end;
                continue;
            }
            const run = s.slice(st.i, j);
            raw += run;
            chk += run;
            st.i = j;
            continue;
        }

        if (c === "\\") {
            esc = true;
            raw += c;
            chk += c;
            st.i++;
            continue;
        }

        if (c === ";") {
            finish(";");
            st.i++;
            continue;
        }

        if (c === "{") {
            const prelude = {
                raw,
                chk: chk.trim(),
                blocked: esc || commentHazard(raw, chk),
            };
            reset();
            st.i++;
            // Always parse the block so its end is found, even when the rule is dropped.
            const body = parseBody(st, true);
            if (!isKeptPrelude(prelude.chk, prelude.blocked) || !body.kept)
                continue;
            out += prelude.raw + "{" + body.text + "}";
            kept = true;
            continue;
        }

        if (c === "}") {
            if (!nested) throw REJECT;
            finish("}");
            st.i++;
            return { text: out, kept };
        }

        raw += c;
        chk += c;
        st.i++;
    }

    if (nested) throw REJECT;
    finish("");
    return { text: out, kept };
}

/**
 * Returns the theme CSS with every disallowed piece removed, or "" when the input
 * is not a string, is empty, is over THEME_CSS_MAX, or is malformed (unbalanced
 * braces, unterminated string or comment, url( with no closing parenthesis).
 *
 * Kept text is the user's original text: formatting, whitespace and comments are
 * preserved. Only dropped declarations (with their ";"), dropped rules (with their
 * block) and control characters are removed.
 */
export function sanitizeThemeCss(input: unknown): string {
    if (typeof input !== "string") return "";
    if (input.length > THEME_CSS_MAX) return "";
    const st: ParseState = { s: input.replace(CONTROL_CHARS, ""), i: 0 };
    try {
        return parseBody(st, false).text.trim();
    } catch (err) {
        if (err === REJECT) return "";
        throw err;
    }
}

/** True when sanitising removed or changed anything in `input` (UI warning). */
export function themeCssWasChanged(input: string): boolean {
    return sanitizeThemeCss(input) !== input.trim();
}
