// Per-frame DOM writes for the mobile drawers while a finger moves them.
//
// A drag must not write $state on every touchmove: each write runs a Svelte
// flush that rebuilds style strings, and a changing backdrop colour repaints the
// viewport. Instead the drag reports its translate here, and this module writes
// `transform` on the drawer, `opacity` on the backdrop and on the edge shadow
// straight to the DOM, at most once per animation frame. $state is only written
// when a drag is recognised and when it ends.
//
// The settle after release starts from the finger's last position: that position
// is written without a transition, the layout is flushed, and only then is the
// target written with the transition, so the animation starts where the finger
// let go.

/** Movement before a drag is recognised (px). The drawer is offset by it. */
export const DRAG_SLOP_PX = 6;

/** Which screen edge the drawer parks off-screen on. */
export type DrawerSide = "left" | "right";

/** Backdrop opacity at a translate: 0 when closed, 0.5 when fully open. */
export function backdropOpacityAt(translate: number, width: number): number {
    if (!(width > 0) || !Number.isFinite(translate)) return 0;
    return 0.5 * (1 - Math.min(1, Math.abs(translate) / width));
}

/** Edge shadow opacity at a translate: 0 when closed, 1 when fully open. */
export function shadowOpacityAt(translate: number, width: number): number {
    if (!(width > 0) || !Number.isFinite(translate)) return 0;
    return 1 - Math.min(1, Math.abs(translate) / width);
}

/**
 * Blur the focused element when a drag is recognised, but only when it takes
 * text input. Blurring a button or link would drop focus for nothing.
 */
export function blurEditableFocus(doc: Document = document): void {
    const el = doc.activeElement as HTMLElement | null;
    if (!el) return;
    const editable =
        el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.isContentEditable;
    if (editable) el.blur();
}

export interface DrawerFrameOptions {
    drawer: HTMLElement;
    backdrop?: HTMLElement | null;
    /** Edge shadow strip, a child of the drawer so it moves in the same layer. */
    shadow?: HTMLElement | null;
    /** Full drawer width in px. Read when needed, since text scale can change it. */
    width: () => number;
    /** The translate the drawer is at when the frame is created. */
    initial: number;
    /** Reads the computed transform. Defaults to getComputedStyle; tests inject one. */
    readTransform?: (el: HTMLElement) => string;
    requestFrame?: (cb: () => void) => number;
    cancelFrame?: (id: number) => void;
}

export interface DrawerSettleOptions {
    /** Transition length in ms. 0 finishes at once (reduced motion). */
    durationMs: number;
    easing: string;
    /** Called once, when the settle ends by transitionend, timeout or instantly. */
    onDone?: () => void;
}

export interface DrawerFrame {
    /** The translate most recently requested, readable before its frame runs. */
    readonly latest: number;
    /** Whether a settle is running. */
    readonly settling: boolean;
    /** Request a translate. Coalesces to one DOM write per animation frame. */
    move(translate: number): void;
    /** Drop a pending frame without writing it. */
    cancelFrame(): void;
    /**
     * A drag was recognised: freeze a running settle where it is, turn
     * transitions off and return the frozen translate, which the drag continues from.
     */
    beginDrag(): number;
    /**
     * Animate to `target` from the last requested position. A call for the same
     * target while that settle is still running is ignored, so an effect that
     * follows a drag release does not restart it.
     */
    settle(target: number, options: DrawerSettleOptions): void;
    destroy(): void;
}

/**
 * The horizontal translate in a computed `transform` value (a matrix or
 * matrix3d string), or null when there is no transform to read. Used to start a
 * new settle from where a running one has got to, not from its target.
 */
export function translateXFromComputed(transform: string): number | null {
    const m = /^matrix(3d)?\((.+)\)$/.exec(transform.trim());
    if (!m) return null;
    const parts = m[2].split(",").map((s) => Number(s.trim()));
    const tx = m[1] ? parts[12] : parts[4];
    return tx !== undefined && Number.isFinite(tx) ? tx : null;
}

/** Extra wait past the transition length before giving up on transitionend. */
const FALLBACK_SLACK_MS = 100;

export function createDrawerFrame(options: DrawerFrameOptions): DrawerFrame {
    const { drawer, backdrop = null, shadow = null } = options;
    const requestFrame =
        options.requestFrame ??
        ((cb: () => void) =>
            typeof requestAnimationFrame === "function"
                ? requestAnimationFrame(() => cb())
                : (setTimeout(cb, 16) as unknown as number));
    const cancelFrame =
        options.cancelFrame ??
        ((id: number) =>
            typeof cancelAnimationFrame === "function"
                ? cancelAnimationFrame(id)
                : clearTimeout(id));

    const readTransform =
        options.readTransform ??
        ((el: HTMLElement) => getComputedStyle(el).transform);

    let latest = options.initial;
    let frameId: number | null = null;
    let settling = false;
    let settleTarget = 0;
    let settleDone: (() => void) | undefined;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    /**
     * Where the drawer is right now. While a settle runs this is read from the
     * computed transform, so it must be called before clearSettle().
     */
    function positionNow(): number {
        if (!settling) return latest;
        return translateXFromComputed(readTransform(drawer)) ?? latest;
    }

    function write(translate: number) {
        latest = translate;
        drawer.style.transform = `translateX(${translate}px)`;
        const w = options.width();
        if (backdrop)
            backdrop.style.opacity = String(backdropOpacityAt(translate, w));
        if (shadow)
            shadow.style.opacity = String(shadowOpacityAt(translate, w));
    }

    function setTransitions(transform: string, fade: string) {
        drawer.style.transition = transform;
        if (backdrop) backdrop.style.transition = fade;
        if (shadow) shadow.style.transition = fade;
    }

    function cancelPendingFrame() {
        if (frameId !== null) cancelFrame(frameId);
        frameId = null;
    }

    function onTransitionEnd(e: Event) {
        const te = e as TransitionEvent;
        if (te.target !== drawer || te.propertyName !== "transform") return;
        finish();
    }

    function clearSettle() {
        if (fallbackTimer !== null) clearTimeout(fallbackTimer);
        fallbackTimer = null;
        drawer.removeEventListener("transitionend", onTransitionEnd);
        settling = false;
        settleDone = undefined;
    }

    /** Ends the running settle and runs its callback once. */
    function finish() {
        const done = settleDone;
        clearSettle();
        done?.();
    }

    // Put the rest state on the elements now, so the edge shadow and backdrop
    // match the drawer before the first drag, whatever the mount order.
    write(latest);

    return {
        get latest() {
            return latest;
        },
        get settling() {
            return settling;
        },
        move(translate: number) {
            latest = translate;
            if (frameId !== null) return;
            frameId = requestFrame(() => {
                frameId = null;
                write(latest);
            });
        },
        cancelFrame() {
            cancelPendingFrame();
        },
        beginDrag() {
            const pos = positionNow();
            cancelPendingFrame();
            clearSettle();
            setTransitions("none", "none");
            write(pos);
            return pos;
        },
        settle(target: number, opts: DrawerSettleOptions) {
            if (settling && target === settleTarget) return;
            // A settle already running is read where it has got to, so a
            // reversal leaves from the drawer's current place, not its target.
            const from = positionNow();
            cancelPendingFrame();
            clearSettle();
            // Start from the last position with no transition...
            setTransitions("none", "none");
            write(from);
            // ...flush layout so that position is the committed start...
            void drawer.offsetHeight;
            settleTarget = target;
            settleDone = opts.onDone;
            if (opts.durationMs <= 0 || from === target) {
                write(target);
                finish();
                return;
            }
            // ...then animate to the target.
            setTransitions(
                `transform ${opts.durationMs}ms ${opts.easing}`,
                `opacity ${opts.durationMs}ms ${opts.easing}`,
            );
            write(target);
            settling = true;
            drawer.addEventListener("transitionend", onTransitionEnd);
            fallbackTimer = setTimeout(
                finish,
                opts.durationMs + FALLBACK_SLACK_MS,
            );
        },
        destroy() {
            cancelPendingFrame();
            clearSettle();
        },
    };
}
