// Narrow a settings search hit from its section anchor to the one row that
// holds the setting. Many index entries share a section anchor (every toggle
// in "Messages" points at `cust-messages`), so flashing the anchor lit up the
// whole section instead of the setting the user picked.

const CONTROL_SELECTOR =
    'input, select, textarea, button, [role="switch"], [role="radio"], [role="slider"], [role="combobox"]';

const normalize = (s: string | null | undefined) =>
    (s ?? "").replace(/\s+/g, " ").trim().toLowerCase();

/** Text the element shows itself, not counting its child elements' text. */
function ownText(el: Element): string {
    let text = "";
    for (const node of el.childNodes) {
        if (node.nodeType === 3) text += node.textContent ?? "";
    }
    return normalize(text);
}

/**
 * The row inside `section` whose label is `label`: the element showing that
 * text, widened to its nearest ancestor that also holds a control. Exact text
 * wins over a prefix match (a description that merely mentions another
 * setting's name never counts). Falls back to `section` when no element shows
 * the label.
 */
export function findSettingRow(
    section: HTMLElement,
    label: string,
): HTMLElement {
    const want = normalize(label);
    if (!want) return section;
    let exact: HTMLElement | null = null;
    let prefix: HTMLElement | null = null;
    for (const el of section.querySelectorAll<HTMLElement>("*")) {
        const text = ownText(el);
        if (!text) continue;
        if (text === want) {
            exact = el;
            break;
        }
        if (!prefix && text.startsWith(want)) prefix = el;
    }
    const hit = exact ?? prefix;
    if (!hit) return section;
    let row: HTMLElement = hit;
    while (row !== section && !row.querySelector(CONTROL_SELECTOR)) {
        if (row.matches(CONTROL_SELECTOR)) return row;
        const parent = row.parentElement;
        if (!parent) return section;
        row = parent;
    }
    return row;
}
