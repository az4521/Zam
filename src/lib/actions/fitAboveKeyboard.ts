/** Less than this is a browser toolbar or an accessory bar, not a keyboard. */
const MIN_KEYBOARD_PX = 100;

/** The keyboard has slid in or out by then, and iOS has settled its sizes. */
const SETTLE_MS = [100, 300, 600, 1000, 1600];

/** What opens the on-screen keyboard. */
const TEXT_FIELD =
    'textarea, [contenteditable]:not([contenteditable="false"]), input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not([type="color"]):not([type="button"]):not([type="submit"])';

/**
 * Svelte action for the full-screen app: while a text field in it has the on-screen
 * keyboard open, the app takes up the area the keyboard leaves free, so the
 * composer sits right above the keyboard.
 *
 * iOS only slides the page up until the field shows, by the height it believes the
 * keyboard has at that moment. Keyboards from the App Store (Gboard, SwiftKey) can
 * get their height later, and the composer stayed behind them.
 *
 * Scrollers marked `data-keep-bottom` keep what is at their bottom edge in view.
 * `data-keyboard-open` is set while fitted: the home indicator's space is behind
 * the keyboard then, see `--safe-bottom` in app.css. `--fitted-height` is the height
 * that is left, for lists above the composer.
 */
export function fitAboveKeyboard(node: HTMLElement) {
    const viewport = window.visualViewport;
    if (!viewport) return;

    // The height without a keyboard. Remembered, because a Home Screen app on iOS
    // can report a window as short as the visible area while the keyboard opens.
    let full = { width: 0, height: 0 };
    let fitted = "";
    let timers: ReturnType<typeof setTimeout>[] = [];

    const typing = () => {
        const field = document.activeElement;
        return !!field && node.contains(field) && field.matches(TEXT_FIELD);
    };

    function apply(area: { top: number; height: number } | null) {
        const next = area ? `${area.top}/${area.height}` : "";
        if (next === fitted) return;
        fitted = next;
        const scrollers = [
            ...node.querySelectorAll<HTMLElement>("[data-keep-bottom]"),
        ].map((el) => ({ el, bottom: el.scrollTop + el.clientHeight }));

        node.style.top = area ? `${area.top}px` : "0px";
        node.style.bottom = area ? "auto" : "0px";
        node.style.height = area ? `${area.height}px` : "";
        node.style.setProperty(
            "--fitted-height",
            area ? `${area.height}px` : null,
        );
        node.toggleAttribute("data-keyboard-open", !!area);

        for (const { el, bottom } of scrollers) {
            const top = bottom - el.clientHeight;
            if (Math.abs(el.scrollTop - top) >= 1) el.scrollTop = top;
        }
    }

    function fit() {
        // Zoomed in, the visible area is a part of the app the user picked.
        if (!viewport || viewport.scale > 1.01) return;
        const width = window.innerWidth;
        if (width !== full.width) full = { width, height: 0 };
        full.height = Math.max(
            full.height,
            window.innerHeight,
            viewport.height,
        );
        const open =
            typing() && full.height - viewport.height >= MIN_KEYBOARD_PX;
        const wasOpen = fitted !== "";
        apply(
            open
                ? {
                      top: Math.max(0, viewport.offsetTop),
                      height: viewport.height,
                  }
                : null,
        );
        // iOS can leave the page slid up after the keyboard is gone. The app
        // fills the window, so the page itself has nothing to scroll to.
        if (wasOpen && !open && (window.scrollY || viewport.offsetTop))
            window.scrollTo(0, 0);
    }

    // The resize event can come before the keyboard has its final height, with
    // none after it. So look again for a while.
    function fitUntilSettled() {
        timers.forEach(clearTimeout);
        timers = SETTLE_MS.map((ms) => setTimeout(fit, ms));
    }

    // Nothing changes at once when the field loses focus: the app would grow
    // back under a finger that is on its way to a button.
    const events: [EventTarget, string, () => void][] = [
        [viewport, "resize", fit],
        [viewport, "scroll", fit],
        [node, "focusin", fitUntilSettled],
        [node, "focusout", fitUntilSettled],
        // The keyboard can be put away with the field still focused; a tap
        // brings it back without a focus event.
        [node, "click", () => typing() && fitUntilSettled()],
        [document, "visibilitychange", fitUntilSettled],
    ];
    for (const [target, type, listener] of events)
        target.addEventListener(type, listener);
    fit();

    return {
        destroy() {
            timers.forEach(clearTimeout);
            for (const [target, type, listener] of events)
                target.removeEventListener(type, listener);
        },
    };
}
