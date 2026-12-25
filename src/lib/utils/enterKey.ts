const TEXT_FIELDS =
    'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not([type="color"]):not(:disabled)';

/**
 * Makes Enter do what the on-screen keyboard's key says in a group of fields. Put it
 * on the element around them: `next` moves to the following field, `done` closes
 * the keyboard. Returns whether the key press was handled.
 */
export function focusNextField(event: KeyboardEvent): boolean {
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
    const group = event.currentTarget as HTMLElement;
    const fields = [...group.querySelectorAll<HTMLInputElement>(TEXT_FIELDS)];
    fields[fields.indexOf(field) + 1]?.focus();
    return true;
}
