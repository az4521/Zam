/** Delay between a pointer entering a jump button and the early start. */
const JUMP_INTENT_DELAY_MS = 120;

/**
 * Svelte action: calls `start` when a mouse or pen pointer rests on or presses
 * the node, so a jump can begin loading before the click. Touch is ignored
 * (it has no hover, and a press there is already the click).
 */
export function jumpIntent(
    node: HTMLElement,
    start: () => void,
): { update(next: () => void): void; destroy(): void } {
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
            current();
        }, JUMP_INTENT_DELAY_MS);
    };
    const onLeave = () => clear();
    const onDown = (ev: PointerEvent) => {
        if (ev.pointerType === "touch") return;
        clear();
        current();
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
