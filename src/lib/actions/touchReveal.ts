/**
 * Svelte action: on a touch screen, where nothing hovers, mark the element
 * `data-touched` for a moment after each tap inside it, so overlay buttons
 * that show on hover (download, favourite) can show for that moment too
 * (`group-data-[touched]/<name>:opacity-100`) instead of always or never.
 * Mouse and pen input are left to `:hover`.
 */

/** How long overlays stay after a tap, in ms. */
export const TOUCH_REVEAL_MS = 3000;

export function touchReveal(
    node: HTMLElement,
    durationMs: number = TOUCH_REVEAL_MS,
): { update(ms: number): void; destroy(): void } {
    let ms = durationMs;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const hide = () => {
        timer = null;
        node.removeAttribute("data-touched");
    };
    const onPointerDown = (e: PointerEvent) => {
        if (e.pointerType !== "touch") return;
        node.setAttribute("data-touched", "");
        if (timer) clearTimeout(timer);
        timer = setTimeout(hide, ms);
    };

    node.addEventListener("pointerdown", onPointerDown, { passive: true });
    return {
        update(next: number) {
            ms = next;
        },
        destroy() {
            node.removeEventListener("pointerdown", onPointerDown);
            if (timer) clearTimeout(timer);
        },
    };
}
