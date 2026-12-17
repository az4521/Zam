// Right-click on a message row in the web/PWA build (no Electron menu bridge).
// Zam's message options menu opens in place of the browser's menu, except where
// the browser's own menu is what the user wants: selected text, links, media,
// editable fields, or Shift held (the standard override). On desktop
// (Electron), links and media open Zam's menu too: it carries their own
// actions (open/copy link, copy/save image), and a second right-click still
// shows the native menu.

const LINK_SELECTOR = "a[href]";
const MEDIA_SELECTOR = "img, video, audio, canvas";
const EDITABLE_SELECTOR =
    "input, textarea, [contenteditable]:not([contenteditable='false'])";

export interface ContextTargetInfo {
    inLink: boolean;
    inMedia: boolean;
    inEditable: boolean;
}

export interface WebMessageMenuInput {
    shiftKey: boolean;
    hasSelection: boolean;
    inLink: boolean;
    inMedia: boolean;
    inEditable: boolean;
    /** Desktop shell: links and media open Zam's menu too. */
    desktop?: boolean;
}

/** True when the right-click should open Zam's menu (and suppress the browser's). */
export function shouldOpenWebMessageMenu(input: WebMessageMenuInput): boolean {
    return !(
        input.shiftKey ||
        input.hasSelection ||
        (!input.desktop && (input.inLink || input.inMedia)) ||
        input.inEditable
    );
}

/** Whether a selection holds some text (a collapsed caret does not count). */
export function hasTextSelection(sel: Selection | null | undefined): boolean {
    if (!sel || sel.isCollapsed) return false;
    return sel.toString().trim() !== "";
}

/** What the right-click landed on, from the event target. */
export function classifyContextTarget(
    target: EventTarget | null,
): ContextTargetInfo {
    const el = target as Element | null;
    const closest = (sel: string) =>
        typeof el?.closest === "function" ? el.closest(sel) !== null : false;
    return {
        inLink: closest(LINK_SELECTOR),
        inMedia: closest(MEDIA_SELECTOR),
        inEditable: closest(EDITABLE_SELECTOR),
    };
}

/**
 * The absolute URL of the `<a href>` the event target is on (or inside), or
 * null when the target is not on a link. Resolved against the document's base
 * so a relative href copies the address the link actually points to.
 */
export function linkHrefOf(target: EventTarget | null): string | null {
    const el = target as Element | null;
    if (typeof el?.closest !== "function") return null;
    const anchor = el.closest("a[href]");
    if (!anchor) return null;
    const raw = anchor.getAttribute("href")?.trim();
    if (!raw) return null;
    try {
        return new URL(raw, anchor.ownerDocument.baseURI).href;
    } catch {
        return null;
    }
}

// The last pointer type seen, so a touch-capable device with a mouse can tell
// a mouse right-click from a touch long-press (both fire `contextmenu`).
let lastPointerType = "";
let trackerInstalled = false;

/** Start recording pointer types. Idempotent; a no-op outside the browser. */
export function installPointerTypeTracker(): void {
    if (trackerInstalled || typeof window === "undefined") return;
    trackerInstalled = true;
    window.addEventListener(
        "pointerdown",
        (e) => {
            lastPointerType = e.pointerType;
        },
        { capture: true, passive: true },
    );
}

/** True when the most recent pointer press was a mouse. */
export function lastPointerWasMouse(): boolean {
    return lastPointerType === "mouse";
}

// Desktop with Zam's message menu on (a debug setting): a right-click while
// that menu is open shows the native menu instead. The menu closes on the
// press (dismissOnOutsidePointer), before the click's `contextmenu`, so the
// press is noted here and read by the row's handler.
const RIGHT_DISMISS_WINDOW_MS = 1000;
let rightDismissAt = -Infinity;

/** Zam's message menu was just closed by a right-button press outside it. */
export function noteMenuRightDismiss(now = performance.now()): void {
    rightDismissAt = now;
}

/** Whether this right-click follows a right press that closed Zam's menu.
 *  Clears the note, so only the one right-click counts. */
export function takeMenuRightDismiss(now = performance.now()): boolean {
    const hit = now - rightDismissAt < RIGHT_DISMISS_WINDOW_MS;
    rightDismissAt = -Infinity;
    return hit;
}
