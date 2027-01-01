/**
 * Edge-to-edge layout for the iPhone app on iOS 27.1 and later, where iOS
 * reports exactly what the clock and camera cover. ZamViewController.swift
 * sets window.__zamEdge before the page loads; on older iOS it doesn't, and
 * the app keeps the whole safe area as everywhere else.
 *
 * The page covers the whole screen and the clock, camera and Live Activities
 * sit on top of it. On iPhone Duo they take a small block in one corner, so
 * instead of giving up a whole strip, only what would end up under that block
 * moves: header buttons, the space rail, menus and floating cards. Messages
 * scroll underneath.
 *
 * OcclusionView (ZamViewController.swift) reports the blocks as
 * window.__zamOcclusions, a list of [x, y, width, height] in CSS pixels, and
 * fires "zam-occlusions" on changes.
 */
import { PAGE_SLIDE_MS } from "$lib/utils/pageTransition";
import { drift, rest, type Box } from "$lib/utils/restingRect";
import { createSettingsClearance } from "$lib/utils/settingsClearance";

export type { Box };
export interface Insets {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

/** Height assumed for a side block when iOS reports none (with room for a
 *  Live Activity above the clock). */
const SIDE_BLOCK_H = 250;
/** A bar squeezed below this width is moved down instead. */
const MIN_BAR_W = 180;

const overlaps = (a: Box, b: Box) =>
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top;

/**
 * The areas to keep controls out of. iOS's own rectangles are used when they
 * account for the safe area; otherwise the safe area itself is, so a report
 * without the status bar never leaves a button under the clock.
 */
export function blocksFrom(
    reported: readonly (readonly number[])[],
    insets: Insets,
    vw: number,
    vh = Infinity,
): Box[] {
    const boxes = reported
        .filter((r) => r.length === 4 && r.every(Number.isFinite))
        .filter((r) => r[2] > 0 && r[3] > 0)
        .map(([x, y, w, h]) => ({
            left: x,
            top: y,
            right: x + w,
            bottom: y + h,
        }));
    if (insets.top > 0) {
        // The status area: wide, or hanging from the top edge (a narrow pill
        // with only the clock and Wi-Fi in it). A camera dot or the Dynamic
        // Island sits below the edge, and the clock beside it isn't reported.
        const status = boxes.some(
            (b) =>
                b.top < insets.top &&
                (b.top <= 1 || b.right - b.left >= 150) &&
                b.bottom >= insets.top * 0.6,
        );
        if (!status)
            boxes.push({ left: 0, top: 0, right: vw, bottom: insets.top });
    }
    for (const side of ["left", "right"] as const) {
        const inset = insets[side];
        if (inset <= 0) continue;
        const strip =
            side === "left"
                ? { left: 0, right: inset }
                : { left: vw - inset, right: vw };
        const inStrip = boxes.filter(
            (b) => b.left < strip.right && b.right > strip.left,
        );
        // A block low on that side (the camera of a closed iPhone Duo held
        // sideways, in the bottom corner) takes the strip only beside itself:
        // reaching up from it to the top would push in every line on the way.
        const isLow = (b: Box) => b.top + b.bottom > vh;
        const low = inStrip.filter(isLow);
        for (const b of low)
            boxes.push({ ...strip, top: b.top, bottom: b.bottom });
        const high = inStrip.filter((b) => !isLow(b));
        if (low.length > 0 && high.length === 0) continue;
        const status = high.some((b) => b.right - b.left >= inset * 0.8);
        boxes.push({
            ...strip,
            top: 0,
            bottom: status
                ? Math.max(...high.map((b) => b.bottom))
                : SIDE_BLOCK_H,
        });
    }
    return boxes;
}

/** Room a bar at the top has to leave: at its sides, or above it when what is
 *  left beside a block would be too narrow. */
export function barOffsets(
    bar: Box,
    blocks: readonly Box[],
): { left: number; right: number; down: number } {
    let left = 0;
    let right = 0;
    let down = 0;
    for (const b of blocks) {
        if (!overlaps(bar, b)) continue;
        const before = b.left - bar.left;
        const after = bar.right - b.right;
        if (Math.max(before, after) < MIN_BAR_W)
            down = Math.max(down, b.bottom - bar.top);
        else if (before >= after) right = Math.max(right, bar.right - b.left);
        else left = Math.max(left, b.right - bar.left);
    }
    if (down === 0 && bar.right - bar.left - left - right < MIN_BAR_W) {
        for (const b of blocks)
            if (overlaps(bar, b)) down = Math.max(down, b.bottom - bar.top);
    }
    return down > 0 ? { left: 0, right: 0, down } : { left, right, down };
}

/** Room a bar at the bottom (the composer) has to leave at its sides. It never
 *  moves up: the camera of a closed iPhone Duo held sideways is a dot in a
 *  bottom corner, so the buttons beside it just move in. */
export function sideOffsets(
    bar: Box,
    blocks: readonly Box[],
): { left: number; right: number } {
    let left = 0;
    let right = 0;
    for (const b of blocks) {
        if (!overlaps(bar, b)) continue;
        if (b.left + b.right >= bar.left + bar.right)
            right = Math.max(right, bar.right - b.left);
        else left = Math.max(left, b.right - bar.left);
    }
    return { left, right };
}

/** How far a floating element moves to clear the blocks. */
export function floatShift(
    el: Box,
    blocks: readonly Box[],
    vw: number,
): { x: number; y: number } {
    const hit = blocks.filter((b) => overlaps(el, b));
    if (hit.length === 0) return { x: 0, y: 0 };
    const minLeft = Math.min(...hit.map((b) => b.left));
    const maxRight = Math.max(...hit.map((b) => b.right));
    const toLeft = minLeft - 8 - el.right;
    if (el.left + toLeft >= 8) return { x: toLeft, y: 0 };
    const toRight = maxRight + 8 - el.left;
    if (el.right + toRight <= vw - 8) return { x: toRight, y: 0 };
    return { x: 0, y: Math.max(...hit.map((b) => b.bottom)) + 8 - el.top };
}

const BARS =
    '.h-12.border-b, [role="dialog"] > .border-b.py-4, [role="dialog"] > .border-b.py-3';
const RAIL = '[data-zam-region="space-sidebar"]';
const COMPOSER = '[data-zam-region="composer"]';
const FLOATS =
    ".fixed.shadow-xl:not(.inset-0):not(.touch-none), .fixed.top-4, .fixed.top-16, " +
    ".fixed.inset-0 .absolute.top-3.z-10";
const ALL = `${BARS}, ${RAIL}, ${COMPOSER}, ${FLOATS}`;

/** Whether the app lays itself out edge to edge (the native side says so). */
export function edgeToEdgeActive(): boolean {
    if (typeof window === "undefined") return false;
    return (window as unknown as { __zamEdge?: boolean }).__zamEdge === true;
}

export function startEdgeToEdge(): void {
    if (!edgeToEdgeActive()) return;
    const w = window as unknown as { __zamOcclusions?: number[][] };
    const root = document.documentElement;
    root.dataset.edge = "1";

    const probe = document.createElement("div");
    probe.style.cssText =
        "position:fixed;visibility:hidden;pointer-events:none;" +
        "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) " +
        "env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
    document.body.append(probe);

    const applied = new Map<
        HTMLElement,
        {
            left: number;
            right: number;
            down: number;
            pl: number;
            pr: number;
            pt: number;
        }
    >();

    function layoutBar(el: HTMLElement, blocks: Box[]): void {
        const isRail = el.matches(RAIL);
        let s = applied.get(el);
        // Where it will rest, if its page is still sliding in.
        const r = rest(el.getBoundingClientRect(), drift(el.parentElement));
        if (r.right <= r.left) return;
        if (!s) {
            const css = getComputedStyle(el);
            s = {
                left: 0,
                right: 0,
                down: 0,
                pl: parseFloat(css.paddingLeft) || 0,
                pr: parseFloat(css.paddingRight) || 0,
                pt: parseFloat(css.paddingTop) || 0,
            };
        }
        // Where it would be without what was applied before.
        const at = isRail
            ? { ...r, bottom: r.top + 60 }
            : { ...r, top: r.top - s.down, bottom: r.bottom - s.down };
        const o = el.matches(COMPOSER)
            ? { ...sideOffsets(at, blocks), down: 0 }
            : barOffsets(at, blocks);
        if (o.left === s.left && o.right === s.right && o.down === s.down)
            return;
        el.style.paddingLeft = o.left ? `${s.pl + o.left}px` : "";
        el.style.paddingRight = o.right ? `${s.pr + o.right}px` : "";
        if (isRail) el.style.paddingTop = o.down ? `${s.pt + o.down}px` : "";
        else el.style.marginTop = o.down ? `${o.down}px` : "";
        applied.set(el, { ...s, ...o });
    }

    const settings = createSettingsClearance();

    const shifted = new WeakMap<HTMLElement, { x: number; y: number }>();
    function layoutFloat(el: HTMLElement, blocks: Box[]): void {
        const was = shifted.get(el) ?? { x: 0, y: 0 };
        const r = rest(el.getBoundingClientRect(), drift(el.parentElement));
        if (r.right <= r.left) return;
        const at = {
            left: r.left - was.x,
            right: r.right - was.x,
            top: r.top - was.y,
            bottom: r.bottom - was.y,
        };
        const to = floatShift(at, blocks, window.innerWidth);
        if (to.x === was.x && to.y === was.y) return;
        // The `translate` property, so an element's own transform stays.
        el.style.translate = to.x || to.y ? `${to.x}px ${to.y}px` : "";
        shifted.set(el, to);
    }

    function layout(): void {
        const css = getComputedStyle(probe);
        const insets: Insets = {
            top: parseFloat(css.paddingTop) || 0,
            right: parseFloat(css.paddingRight) || 0,
            bottom: parseFloat(css.paddingBottom) || 0,
            left: parseFloat(css.paddingLeft) || 0,
        };
        const blocks = blocksFrom(
            w.__zamOcclusions ?? [],
            insets,
            window.innerWidth,
            window.innerHeight,
        );
        for (const el of applied.keys())
            if (!el.isConnected) applied.delete(el);
        // Twice: moving one bar can move the ones below it.
        for (let pass = 0; pass < 2; pass++)
            for (const el of document.querySelectorAll<HTMLElement>(
                `${BARS}, ${RAIL}, ${COMPOSER}`,
            ))
                layoutBar(el, blocks);
        settings.layout(blocks);
        for (const el of document.querySelectorAll<HTMLElement>(FLOATS))
            layoutFloat(el, blocks);
    }

    let queued = false;
    const schedule = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            watchComposers();
            layout();
        });
    };
    let later: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
        schedule();
        clearTimeout(later);
        later = setTimeout(schedule, PAGE_SLIDE_MS + 40);
    };
    const relevant = (n: Node) =>
        n instanceof HTMLElement &&
        (n.matches(ALL) || n.querySelector(ALL) !== null);
    new MutationObserver((changes) => {
        for (const c of changes) {
            for (const n of c.addedNodes)
                if (relevant(n)) {
                    // Now, before it is first drawn: a page that slides in
                    // arrives with its bars already clear.
                    watchComposers();
                    layout();
                    return settle();
                }
            for (const n of c.removedNodes) if (relevant(n)) return settle();
        }
    }).observe(document.body, { childList: true, subtree: true });
    // A page that slides in is somewhere else when it appears, so look again
    // once it has arrived: at Svelte's introend, or after a slide's time.
    document.addEventListener("introend", schedule, true);
    document.addEventListener("outroend", schedule, true);
    window.addEventListener("zam-occlusions", schedule);
    window.addEventListener("resize", schedule);
    // WebKit can settle the page (and the safe area) after both of those
    // during a rotation, so also look again whenever the page or the composer
    // changes size. Border box: the padding set here doesn't change it.
    const sized = new ResizeObserver(schedule);
    sized.observe(root, { box: "border-box" });
    const watched = new WeakSet<Element>();
    const watchComposers = () => {
        for (const el of document.querySelectorAll(COMPOSER))
            if (!watched.has(el)) {
                watched.add(el);
                sized.observe(el, { box: "border-box" });
            }
    };
    keepBarsInView(schedule);
    schedule();
}

const clips = (el: Element) => {
    const o = getComputedStyle(el).overflowY;
    return o === "hidden" || o === "clip";
};

/** Space kept between a revealed field and the keyboard, in CSS pixels. */
const REVEAL_MARGIN = 12;

/**
 * How far to scroll a box so that `field` shows within `view` (both in
 * viewport coordinates): positive scrolls down, negative up, 0 when it
 * already shows. A field taller than the view keeps its top in sight.
 */
export function revealScroll(
    field: { top: number; bottom: number },
    view: { top: number; bottom: number },
    margin = REVEAL_MARGIN,
): number {
    const top = view.top + margin;
    const bottom = view.bottom - margin;
    if (field.top < top) return field.top - top;
    if (field.bottom > bottom)
        return Math.min(field.bottom - bottom, field.top - top);
    return 0;
}

const scrolls = (el: Element) => {
    const o = getComputedStyle(el).overflowY;
    return (
        (o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight
    );
};

/**
 * Scroll the focused field's list so it shows above the keyboard. With the
 * app resized to what the keyboard leaves (and the page pinned at the top),
 * iOS doesn't do this itself, so a field low on a page stayed under the
 * keyboard. Only real scroll boxes move: the page and clipping boxes are
 * pinned by keepBarsInView.
 */
function revealFocused(): void {
    const field = document.activeElement;
    if (
        !(field instanceof HTMLElement) ||
        !(
            field instanceof HTMLInputElement ||
            field instanceof HTMLTextAreaElement ||
            field.isContentEditable
        )
    )
        return;
    let box = field.parentElement;
    while (box && box !== document.body && !scrolls(box))
        box = box.parentElement;
    if (!box || box === document.body) return;
    const r = box.getBoundingClientRect();
    const k = (window as unknown as { __zamKeyboard?: { top: number } | null })
        .__zamKeyboard;
    const floor = k ? k.top : (window.visualViewport?.height ?? r.bottom);
    const by = revealScroll(field.getBoundingClientRect(), {
        top: Math.max(r.top, 0),
        bottom: Math.min(r.bottom, floor),
    });
    if (by !== 0) box.scrollTop += by;
}

// After the resize has been laid out; and once more when the keyboard has
// finished rising, as WebKit can settle the layout late.
let revealTimer: ReturnType<typeof setTimeout> | undefined;
function revealFocusedSoon(): void {
    requestAnimationFrame(revealFocused);
    clearTimeout(revealTimer);
    revealTimer = setTimeout(revealFocused, 300);
}

/**
 * Focusing a field or jumping to a message can scroll boxes that only clip
 * their content, or the page itself, and nobody can scroll those back: the
 * header with the menu button is gone until a restart. So undo it as it
 * happens. With the keyboard open, the app is made as tall as what is left of
 * the screen, so that iOS has no reason to push it up.
 */
export function keepBarsInView(onChange: () => void): void {
    const undo = (el: Element | null) => {
        if (!el || el.scrollTop === 0) return;
        const page = el === document.documentElement || el === document.body;
        if (page || (clips(el) && el.querySelector(`${BARS}, ${RAIL}`)))
            el.scrollTop = 0;
    };
    document.addEventListener(
        "scroll",
        (e) =>
            undo(
                e.target instanceof Element
                    ? e.target
                    : document.scrollingElement,
            ),
        true,
    );

    const vv = window.visualViewport;
    if (!vv) return;
    // The native side reports where the keyboard's top edge is, or null when
    // it's down (keyboardLayoutGuide, OcclusionView in ZamViewController.swift).
    // That is used as is: WebKit may or may not have shrunk innerHeight for the
    // keyboard already, so nothing is subtracted from it. visualViewport is
    // only a guess for when there is no report: mid-animation it can still be
    // the old size.
    const w = window as unknown as {
        __zamKeyboard?: { top: number } | null;
    };
    const fit = () => {
        const app = document.querySelector<HTMLElement>(
            '[data-zam-region="app"]',
        );
        const native = w.__zamKeyboard;
        const reported = native !== undefined;
        const open = reported
            ? native !== null
            : vv.scale === 1 && window.innerHeight - vv.height > 120;
        const left = native ? native.top : vv.height;
        document.documentElement.toggleAttribute("data-keyboard", open);
        // For overlays outside the app (full-screen settings, see app.css).
        document.documentElement.style.setProperty(
            "--keyboard-top",
            open ? `${left}px` : null,
        );
        if (app) {
            app.style.height = open ? `${left}px` : "";
            app.style.bottom = open ? "auto" : "0px";
            // What fitAboveKeyboard sets otherwise (it stands aside here): the
            // home indicator's space and the height left for lists.
            app.toggleAttribute("data-keyboard-open", open);
            app.style.setProperty("--fitted-height", open ? `${left}px` : null);
        }
        window.scrollTo(0, 0);
        onChange();
        if (open) revealFocusedSoon();
    };
    vv.addEventListener("resize", fit);
    window.addEventListener("zam-keyboard", fit);
    // A field tapped while the keyboard is already up gets no new report.
    document.addEventListener("focusin", () => {
        if (document.documentElement.hasAttribute("data-keyboard"))
            revealFocusedSoon();
    });
    vv.addEventListener("scroll", () => {
        if (vv.scale === 1 && vv.offsetTop > 0) window.scrollTo(0, 0);
    });
}
