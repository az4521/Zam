/**
 * Where a widget frame's dialogs portal to. A frame lives in one of three
 * documents or places: the main body (side panel), the main document's
 * fullscreen wrapper, or its own pop-out / PiP window. A dialog portaled to
 * the main body would be invisible in the last two cases, and a widget
 * waiting on a capability answer never reaches room state.
 *
 * The rule: when the frame's document has a fullscreen element and that
 * element contains the frame, use it (the dialog stays inside the fullscreen
 * layer, which is the only thing the user can see). In the main document, use
 * its body.
 *
 * In another window's document (a pop-out or PiP), use the child of that body
 * which contains the frame. Svelte 5 delegates events to the mount target and
 * to the main document only, so a dialog appended straight to the other
 * window's body sits outside the mount root and its buttons never receive
 * clicks. The body child is that mount root (the surface root div), so the
 * dialog stays inside it. If the frame is not under the body, use the body.
 */
export function pickPortalTarget(frame: Element): HTMLElement {
    const doc = frame.ownerDocument;
    const full = doc.fullscreenElement;
    // Not `instanceof HTMLElement` here or below: elements from another
    // window come from a different realm, so that check would fail for them.
    if (full && full.contains(frame)) return full as HTMLElement;
    if (doc === document) return doc.body;
    let node: Element = frame;
    while (node.parentElement && node.parentElement !== doc.body) {
        node = node.parentElement;
    }
    return node.parentElement === doc.body ? (node as HTMLElement) : doc.body;
}
