const TEXT_FIELDS =
    'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not([type="color"]):not(:disabled)';

/** What a group of fields is, when nothing narrower says so. */
const FIELD_GROUP = 'form, [role="dialog"], [data-bottom-sheet], section';

/**
 * Makes Enter do what the on-screen keyboard's key says in a group of fields. Put it
 * on the element around them: `next` moves to the following field, `done` closes
 * the keyboard. Returns whether the key press was handled.
 */
export function focusNextField(
    event: KeyboardEvent,
    group = event.currentTarget as ParentNode,
): boolean {
    const field = event.target;
    if (
        event.key !== "Enter" ||
        event.isComposing ||
        !(field instanceof HTMLInputElement)
    )
        return false;

    const hint = field.getAttribute("enterkeyhint");
    if (hint !== "next" && hint !== "done") return false;
    event.preventDefault();

    if (hint === "done") {
        field.blur();
        return true;
    }
    const fields = [...group.querySelectorAll<HTMLInputElement>(TEXT_FIELDS)];
    const nextField = fields[fields.indexOf(field) + 1];
    if (nextField) nextField.focus();
    else field.blur();
    return true;
}

/**
 * The same for the whole page, on touchscreens: runs after a field's own Enter
 * handler, and does nothing when that one took the key press over. `search`
 * closes the keyboard so the results are visible.
 */
export function followEnterKeyHint(event: KeyboardEvent): void {
    const field = event.target;
    if (
        event.key !== "Enter" ||
        event.defaultPrevented ||
        event.isComposing ||
        !(field instanceof HTMLInputElement)
    )
        return;

    const hint = field.getAttribute("enterkeyhint");
    if (hint === "search") {
        // The browser submits the form on the key press that follows, which goes
        // nowhere once the field has lost focus.
        if (field.form) {
            event.preventDefault();
            field.form.requestSubmit();
        }
        field.blur();
        return;
    }
    // Enter submits a real form, which this must not stand in the way of.
    if (hint === "done" && field.form) return;
    focusNextField(event, field.closest(FIELD_GROUP) ?? document);
}
