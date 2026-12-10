/**
 * Where a widget frame's dialogs portal to. A frame lives in one of three
 * documents or places: the main body (side panel), the main document's
 * fullscreen wrapper, or its own pop-out / PiP window. A dialog portaled to
 * the main body would be invisible in the last two cases, and a widget
 * waiting on a capability answer never reaches room state.
 *
 * The rule: when the frame's document has a fullscreen element and that
 * element contains the frame, use it (the dialog stays inside the fullscreen
 * layer, which is the only thing the user can see). Otherwise use the frame's
 * own document body.
 */
export function pickPortalTarget(frame: Element): HTMLElement {
    const doc = frame.ownerDocument;
    const full = doc.fullscreenElement;
    if (full instanceof HTMLElement && full.contains(frame)) return full;
    return doc.body;
}
