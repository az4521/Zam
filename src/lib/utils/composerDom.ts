// Caret and text plumbing for the rich contenteditable editors (the composer
// and the inline message editor). Their model is a plain string where line
// breaks are "\n"; the DOM is that string decorated by decorateComposerText.
// With "Hide emoji codes" on, a custom emoji is one <img> that stands for its
// whole `:shortcode:`.

/** Marks an <img> that replaces a custom emoji's code; its alt is the `:shortcode:`. */
export const EMOJI_IMAGE_CLASS = "composer-emoji-only";

/** The model text an emoji image stands for, or null for any other node. */
function emojiImageToken(node: Node): string | null {
    if (node.nodeName !== "IMG") return null;
    const img = node as HTMLImageElement;
    return img.classList.contains(EMOJI_IMAGE_CLASS) ? img.alt : null;
}

/** Model length of a node that isn't text: a <br> or an emoji image. */
function elementLength(node: Node): number {
    if (node.nodeName === "BR") return 1;
    return emojiImageToken(node)?.length ?? 0;
}

/**
 * Length of a node's content in model characters: text length plus one per
 * <br> and the shortcode of each emoji image. Range.toString() and text-node walks don't see <br> elements at all,
 * so using them uncorrected desyncs every caret offset by one per line break
 * above it, scrambling edits and pastes in multiline messages.
 */
export function modelLength(root: Node): number {
    let length = 0;
    const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    );
    let node = walker.nextNode();
    while (node) {
        if (node.nodeType === Node.TEXT_NODE) {
            length += node.textContent?.length ?? 0;
        } else {
            length += elementLength(node);
        }
        node = walker.nextNode();
    }
    return length;
}

/** `root.innerText`, with the shortcode of each emoji image, which it skips. */
function innerTextWithEmoji(root: HTMLElement): string {
    let out = "";
    const visit = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? "";
        else if (node.nodeName === "BR") out += "\n";
        else {
            // Not in our own markup, but dropped text can bring blocks.
            const isBlock = node.nodeName === "DIV" || node.nodeName === "P";
            if (isBlock && node !== root && out && !out.endsWith("\n"))
                out += "\n";
            out += emojiImageToken(node) ?? "";
            node.childNodes.forEach(visit);
        }
    };
    visit(root);
    return out;
}

/** The editor's model text. */
export function editorText(root: HTMLElement): string {
    const text = root.querySelector(`img.${EMOJI_IMAGE_CLASS}`)
        ? innerTextWithEmoji(root)
        : root.innerText;
    const raw = text.replace(/ /g, " ");
    // The canonical DOM keeps a placeholder <br> after a trailing line break
    // (and browsers keep one in an emptied contenteditable), which innerText
    // reports as one extra newline: drop exactly one.
    return raw.replace(/\n$/, "");
}

/**
 * `modelLength(range.cloneContents())`, computed on the live DOM.
 *
 * Cloning copies every node the range touches just to count characters on each
 * keystroke. This walks the range's common ancestor instead and applies the
 * same rules the clone produces:
 *  - a text node counts the characters inside the range (clipped where the
 *    range starts or ends inside it);
 *  - a <br> the range touches counts 1 (cloneContents keeps a partially
 *    selected element as an empty copy, so a boundary inside a <br> counts it);
 *  - an emoji image counts its whole shortcode, the same way;
 *  - other elements add nothing themselves, only what they contain.
 * `Range.intersectsNode` gives the touched test, so the walk skips subtrees
 * outside the range without visiting them.
 */
function rangeModelLength(range: Range): number {
    if (range.collapsed) return 0;
    return touchedLength(range.commonAncestorContainer, range);
}

function touchedLength(node: Node, range: Range): number {
    if (node.nodeType === Node.TEXT_NODE) {
        const from = node === range.startContainer ? range.startOffset : 0;
        const to =
            node === range.endContainer
                ? range.endOffset
                : (node.textContent?.length ?? 0);
        return Math.max(0, to - from);
    }
    let length = elementLength(node);
    for (let child = node.firstChild; child; child = child.nextSibling) {
        if (range.intersectsNode(child)) length += touchedLength(child, range);
    }
    return length;
}

/** The caret's model offset in `root`, or `fallback` when it isn't inside. */
export function caretOffset(root: HTMLElement, fallback: number): number {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return fallback;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.endContainer)) return fallback;
    const preCaret = document.createRange();
    preCaret.setStart(root, 0);
    preCaret.setEnd(range.endContainer, range.endOffset);
    return rangeModelLength(preCaret);
}

/**
 * The selection's model offsets in `root`, or null when the selection isn't
 * inside it (both ends must be, so a drag that left the composer is ignored).
 */
export function selectionOffsets(
    root: HTMLElement,
): { start: number; end: number } | null {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    if (
        !root.contains(range.startContainer) ||
        !root.contains(range.endContainer)
    )
        return null;
    const pre = document.createRange();
    pre.setStart(root, 0);
    pre.setEnd(range.startContainer, range.startOffset);
    const start = rangeModelLength(pre);
    return { start, end: start + rangeModelLength(range) };
}

/** Model length of the selection inside `root` (0 when collapsed or outside). */
export function selectedLength(root: HTMLElement): number {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return 0;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.endContainer)) return 0;
    return rangeModelLength(range);
}

/**
 * Put a collapsed caret at model `offset` in `root` (clamped to its text).
 * An offset inside an emoji's shortcode goes after its image.
 */
export function setCaretOffset(root: HTMLElement, offset: number): void {
    const target = Math.max(0, Math.min(offset, editorText(root).length));
    const place = (setup: (range: Range) => void) => {
        const range = document.createRange();
        const selection = window.getSelection();
        setup(range);
        range.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(range);
    };
    const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    );
    let remaining = target;
    let node = walker.nextNode();
    while (node) {
        if (node.nodeType === Node.TEXT_NODE) {
            const len = node.textContent?.length ?? 0;
            if (remaining <= len) {
                const textNode = node;
                place((r) => r.setStart(textNode, remaining));
                return;
            }
            remaining -= len;
        } else if ((node as Element).tagName === "BR") {
            if (remaining === 0) {
                const br = node;
                place((r) => r.setStartBefore(br));
                return;
            }
            remaining -= 1;
        } else if (emojiImageToken(node) !== null) {
            const img = node;
            if (remaining === 0) {
                place((r) => r.setStartBefore(img));
                return;
            }
            remaining -= elementLength(img);
            if (remaining <= 0) {
                place((r) => r.setStartAfter(img));
                return;
            }
        }
        node = walker.nextNode();
    }
    const range = document.createRange();
    const selection = window.getSelection();
    range.selectNodeContents(root);
    range.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(range);
}

/**
 * Plain text from a paste: text/plain, else text/html projected to text.
 * Line endings become "\n": Windows clipboards carry "\r\n", and a stray "\r"
 * left in the model renders as a second line break beside each <br>.
 */
export function pastedPlainText(data: DataTransfer | null): string {
    let pasted = data?.getData("text/plain") ?? "";
    if (!pasted) {
        const html = data?.getData("text/html");
        // Parsing does not execute scripts; textContent drops all markup.
        if (html)
            pasted =
                new DOMParser().parseFromString(html, "text/html").body
                    .textContent ?? "";
    }
    return pasted.replace(/\r\n?/g, "\n");
}

/**
 * Replace `root`'s content with `html`, carrying over each `<img>` the old
 * content had for the same src. Setting innerHTML alone makes a fresh `<img>`
 * per custom emote on every keystroke. Where the page has no service worker
 * to authenticate media, that fresh one fails, and the media healer has to
 * fetch it again and swap in a blob URL; until then it has no width, so the
 * emote blinks and the text after it jumps. The same happens wherever the
 * browser has let go of the decoded image. The old element keeps its image and
 * takes the new one's shortcode, so the model text is unchanged.
 */
export function replaceKeepingImages(
    root: HTMLElement,
    html: string,
    /** Runs on the parsed, still inert markup before it enters the page. */
    prepare?: (fragment: DocumentFragment) => void,
): void {
    const old = new Map<string, HTMLImageElement[]>();
    for (const img of Array.from(root.querySelectorAll("img"))) {
        // A healed image's src is now its blob URL; the markup still names
        // the URL it was healed from (installMediaHealer records it).
        const src = img.dataset.mediaHealed || img.src;
        if (!src) continue;
        const list = old.get(src);
        if (list) list.push(img);
        else old.set(src, [img]);
    }
    if (prepare) {
        // A <template>'s content has no browsing context: nothing in it
        // loads until it is moved into the page.
        const tpl = root.ownerDocument.createElement("template");
        tpl.innerHTML = html;
        prepare(tpl.content);
        root.replaceChildren(tpl.content);
    } else {
        root.innerHTML = html;
    }
    if (old.size === 0) return;
    for (const img of Array.from(root.querySelectorAll("img"))) {
        const src = img.dataset.mediaHealed || img.src;
        const kept = src ? old.get(src)?.shift() : undefined;
        if (!kept) continue;
        // Same markup otherwise, so take the new element's other attributes;
        // src stays as it is (it may be the healed blob URL).
        for (const attr of Array.from(img.attributes)) {
            if (attr.name === "src") continue;
            if (kept.getAttribute(attr.name) !== attr.value)
                kept.setAttribute(attr.name, attr.value);
        }
        // Differs with "Hide emoji codes", which can change in between.
        if (!img.hasAttribute("contenteditable"))
            kept.removeAttribute("contenteditable");
        img.replaceWith(kept);
    }
}
