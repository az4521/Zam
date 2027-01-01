/** Parameters for the {@link focusTrap} action. */
export interface FocusTrapParams {
    /** Called when Escape is pressed while focus is inside the trap. */
    onEscape?: () => void;
}

/** Parameters for the {@link activeFocusTrap} action. */
export interface ActiveFocusTrapParams extends FocusTrapParams {
    /** Whether the trap is active. */
    active: boolean;
}

/**
 * Pure focus-cycle logic for a focus trap. Given the number of focusable
 * elements, the index of the currently-focused one (`-1` when focus is
 * outside the trap), and whether Shift is held, returns the index to move
 * focus to when Tab must wrap — or `null` to let the browser handle a
 * normal in-range Tab.
 */
export function focusWrapTarget(
    count: number,
    activeIndex: number,
    shift: boolean,
): number | null {
    if (count <= 0) return null;
    if (count === 1) return 0; // trap keeps focus on the only element
    if (activeIndex === -1) return shift ? count - 1 : 0; // pull focus back in
    if (!shift && activeIndex === count - 1) return 0; // forward off the end
    if (shift && activeIndex === 0) return count - 1; // backward off the start
    return null; // in-range: browser handles it
}

const FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
].join(",");

function focusableWithin(node: HTMLElement): HTMLElement[] {
    const doc = node.ownerDocument;
    return Array.from(
        node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    ).filter(
        (el) =>
            (el.offsetParent !== null || el === doc.activeElement) &&
            !el.closest("[inert]"),
    );
}

/**
 * Svelte action: trap keyboard focus within `node` while it is mounted.
 * Moves focus into the node on mount, cycles Tab/Shift+Tab within it, calls
 * `onEscape` on Escape (and then stops that event propagating, so the global
 * handler cannot dismiss a second layer with the same keypress), and restores
 * focus to the previously-focused element on destroy. Pure cycle logic lives
 * in {@link focusWrapTarget}.
 */
export function focusTrap(node: HTMLElement, params: FocusTrapParams = {}) {
    let p = params;
    let focusRaf = 0;
    // The node may live in another window (a widget pop-out or PiP window):
    // focus and frames belong to that window, not the main document.
    const doc = node.ownerDocument;
    const win = doc.defaultView ?? window;
    const previouslyFocused = doc.activeElement as HTMLElement | null;

    // Focus must not scroll: a page that slides in is still off screen here, and
    // the browser would scroll its container sideways to reveal it.
    function focusFirst() {
        const items = focusableWithin(node);
        // A dialog can nominate the control the user actually came for (its
        // search field, not its close button) with `data-autofocus`. Selecting
        // it here rather than in a component `$effect` avoids racing this
        // rAF-deferred call, which would otherwise always win and land focus
        // on whatever happens to be first in DOM order.
        const nominated = items.find((el) => el.hasAttribute("data-autofocus"));
        const first = nominated ?? items[0];
        if (first) {
            first.focus({ preventScroll: true });
        } else {
            node.setAttribute("tabindex", "-1");
            node.focus({ preventScroll: true });
        }
    }

    function onKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") {
            // Only claim Escape when this trap actually handles it. AppShell's
            // window-level handler dismisses the topmost slot (modal, else
            // sidebar), and `onEscape` has usually already cleared the modal
            // synchronously by the time the event gets there — so letting it
            // bubble would dismiss the panel UNDERNEATH us too. Traps with no
            // `onEscape` depend on that global handler to be dismissed at all,
            // so they must keep bubbling.
            if (!p.onEscape) return;
            p.onEscape();
            e.stopPropagation();
            return;
        }
        if (e.key !== "Tab") return;
        const items = focusableWithin(node);
        const activeIndex = items.indexOf(doc.activeElement as HTMLElement);
        const target = focusWrapTarget(items.length, activeIndex, e.shiftKey);
        if (target !== null) {
            e.preventDefault();
            items[target]?.focus();
        }
    }

    node.addEventListener("keydown", onKeydown);
    // Defer initial focus to the next frame so the node is not only laid out
    // but also revealed: some openers (e.g. the context-menu `positionMenu`
    // action) mount hidden and un-hide inside their own rAF. Because Svelte
    // runs `use:` directives in declaration order, an opener listed before
    // `focusTrap` registers its reveal rAF first and it fires first, so
    // `focusFirst` lands on a visible element. Focusing a `visibility:hidden`
    // element (which a microtask-timed focus would hit) is a browser no-op.
    focusRaf = win.requestAnimationFrame(focusFirst);

    return {
        update(next: FocusTrapParams) {
            p = next;
        },
        destroy() {
            win.cancelAnimationFrame(focusRaf);
            node.removeEventListener("keydown", onKeydown);
            // A sheet stays mounted while it slides out, and by then the dialog
            // that replaced it may already hold the focus.
            const focused = doc.activeElement;
            const movedOn =
                focused && focused !== doc.body && !node.contains(focused);
            if (movedOn) return;
            if (previouslyFocused?.isConnected)
                previouslyFocused.focus({ preventScroll: true });
        },
    };
}

/**
 * Svelte action: conditionally activate a focus trap. While `active` is true,
 * runs `focusTrap` with the given `onEscape`. Destroys the trap when `active`
 * flips false or the node unmounts, and re-creates it when `active` flips true
 * again. Useful for modals that mount once and toggle visibility.
 */
export function activeFocusTrap(
    node: HTMLElement,
    params: ActiveFocusTrapParams,
) {
    let p = params;
    let handle: ReturnType<typeof focusTrap> | null = null;

    function activate() {
        if (handle) return;
        handle = focusTrap(node, { onEscape: p.onEscape });
    }

    function deactivate() {
        if (!handle) return;
        handle.destroy();
        handle = null;
    }

    if (p.active) {
        activate();
    }

    return {
        update(next: ActiveFocusTrapParams) {
            const wasActive = p.active;
            p = next;
            if (p.active && !wasActive) {
                activate();
            } else if (!p.active && wasActive) {
                deactivate();
            } else if (p.active && handle?.update) {
                handle.update({ onEscape: p.onEscape });
            }
        },
        destroy() {
            deactivate();
        },
    };
}
