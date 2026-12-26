/** Height of the part of the page that the on-screen keyboard covers, in px. */
export function keyboardInset(win: Window = window): number {
    const viewport = win.visualViewport;
    if (!viewport) return 0;
    return Math.max(0, win.innerHeight - viewport.height - viewport.offsetTop);
}

/** Calls `onChange` with the keyboard's height now and whenever it changes. */
export function watchKeyboardInset(
    onChange: (inset: number) => void,
    win: Window = window,
): () => void {
    const viewport = win.visualViewport;
    const update = () => onChange(keyboardInset(win));
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    update();
    return () => {
        viewport?.removeEventListener("resize", update);
        viewport?.removeEventListener("scroll", update);
    };
}

/**
 * Svelte action for an element fixed to the bottom of the screen: lifts it above the
 * on-screen keyboard, and sets `--keyboard-inset` so its height can shrink to fit.
 */
export function aboveKeyboard(node: HTMLElement) {
    const stop = watchKeyboardInset((inset) => {
        node.style.bottom = `${inset}px`;
        node.style.setProperty("--keyboard-inset", `${inset}px`);
    });
    return { destroy: stop };
}
