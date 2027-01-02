/** Delay between a pointer entering the node and the early start. */
const JUMP_INTENT_DELAY_MS = 120;

/**
 * Svelte action: calls `start` when a mouse or pen pointer rests on or presses
 * the node, so a jump or a room can begin loading before the click. Touch is
 * ignored (it has no hover, and a press there is already the click), and so is
 * a button that does not click (the right one opens a menu).
 */
export function jumpIntent(
    node: HTMLElement,
    start: (how: "hover" | "press") => void,
): { update(next: typeof start): void; destroy(): void } {
    let current = start;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clear = () => {
        if (timer !== undefined) clearTimeout(timer);
        timer = undefined;
    };
    const onEnter = (ev: PointerEvent) => {
        if (ev.pointerType === "touch") return;
        clear();
        timer = setTimeout(() => {
            timer = undefined;
            current("hover");
        }, JUMP_INTENT_DELAY_MS);
    };
    const onLeave = () => clear();
    const onDown = (ev: PointerEvent) => {
        if (ev.pointerType === "touch" || ev.button > 0) return;
        clear();
        current("press");
    };

    node.addEventListener("pointerenter", onEnter);
    node.addEventListener("pointerleave", onLeave);
    node.addEventListener("pointercancel", onLeave);
    node.addEventListener("pointerdown", onDown);

    return {
        update(next) {
            current = next;
        },
        destroy() {
            node.removeEventListener("pointerenter", onEnter);
            node.removeEventListener("pointerleave", onLeave);
            node.removeEventListener("pointercancel", onLeave);
            node.removeEventListener("pointerdown", onDown);
            clear();
        },
    };
}
