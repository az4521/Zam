// Pure gesture-ownership decisions for the layout swipe handlers (drawers, the
// swipe-to-reply row pan, long press, bottom-sheet drag). Zero SDK imports.
//
// On iOS, moving the caret in the composer (long-pressing the space bar and
// sliding, or dragging inside the field) produces ordinary touch events whose
// target is the editable element. The horizontal drawer handlers read that as
// a swipe and open the member list (leftward) or the room list (rightward). A
// touch that begins inside an editable field belongs to the field, so no
// layout gesture may claim it.

/** Elements that own their own touch gestures: caret placement, text
 *  selection and drag-select. `contenteditable="false"` is not editable. */
export const EDITABLE_GESTURE_SELECTOR =
    'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

function asElement(target: EventTarget | null): Element | null {
    if (!target) return null;
    if (typeof Element !== "undefined" && target instanceof Element)
        return target;
    // A text node (or other Node) reports its parent element instead.
    const parent = (target as Node).parentElement;
    return parent ?? null;
}

/** True when a touch that starts on `target` lands inside an editable field
 *  (the composer, an inline edit box, a search input). */
export function isEditableGestureTarget(target: EventTarget | null): boolean {
    const el = asElement(target);
    return !!el && el.closest(EDITABLE_GESTURE_SELECTOR) !== null;
}

/** True when an editable field is focused and holds a non-collapsed selection,
 *  i.e. a selection or caret drag is in progress in the field. Defensive: a
 *  touch that began elsewhere but turns into a caret drag must not open a
 *  drawer either. */
export function isEditingSelectionActive(
    active: Element | null,
    selection: { isCollapsed: boolean } | null,
): boolean {
    if (!active || !selection) return false;
    return !selection.isCollapsed && isEditableGestureTarget(active);
}

/** Whether a layout swipe/drag handler may begin tracking a touch that started
 *  on `target`. `editingSelection` is the result of isEditingSelectionActive. */
export function shouldStartSwipe(
    target: EventTarget | null,
    editingSelection = false,
): boolean {
    if (editingSelection) return false;
    return !isEditableGestureTarget(target);
}

/** DOM-reading form of shouldStartSwipe for touchstart handlers: checks the
 *  touch target and the live focus/selection state. */
export function canStartLayoutSwipe(target: EventTarget | null): boolean {
    if (typeof document === "undefined") return true;
    return shouldStartSwipe(
        target,
        isEditingSelectionActive(
            document.activeElement,
            document.getSelection(),
        ),
    );
}
