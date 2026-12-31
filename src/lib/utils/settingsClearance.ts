/**
 * Keeps settings pages clear of the clock and camera (edge to edge on the
 * iPhone, utils/edgeToEdge.ts). Settings pages hold every kind of content, so instead
 * of a list of row types, every full-width line of a page is found: the
 * deepest elements about as wide as the page. A line that would sit under a
 * block gives up the part it covers, on that side.
 *
 * Nothing may change height while a page scrolls: the page would jump, and
 * at the end of a bounce iOS would settle in the wrong place. So each line is
 * tried once at the narrower width. One that stays as tall (a row, a rule, a
 * field, a button) moves in only while it is beside a block, and slides there
 * on the compositor (a `translate` animation of its parts), so the move keeps
 * the display's full frame rate. One that grows (text that wraps) does the same,
 * but always keeps the height it has when narrower.
 *
 * The scroll path reads nothing from the layout but scroll offsets: where each
 * line is was measured when the page last changed.
 */
import { motionOK } from "$lib/utils/motionPreference";
import { drift, rest, type Box } from "$lib/utils/restingRect";

/** The scrolling part of a settings page. */
const SCROLLER = ".settings-dialog .overflow-y-auto";
/** Lines this narrow or less of the page aren't lines. */
const MIN_LINE = 0.5;
/** Never broken up further: they are one thing on screen. */
const WHOLE =
    "button, a, input, select, textarea, hr, pre, img, svg, video, canvas, iframe, table, [role='switch'], .overflow-y-auto, .overflow-auto, .overflow-x-auto";
/** Gap kept between a line and the block it moves away from. */
const GAP = 8;
const SLIDE_MS = 220;
const SLIDE_EASING = "cubic-bezier(0.2, 0, 0, 1)";

/** How far a line must leave each side to clear a block beside it. */
export function intrusion(
    line: Box,
    block: Box,
): { left: number; right: number } {
    if (line.left >= block.right || line.right <= block.left)
        return { left: 0, right: 0 };
    // The side the block is nearer to.
    if (block.left + block.right >= line.left + line.right)
        return { left: 0, right: Math.max(0, line.right - block.left + GAP) };
    return { left: Math.max(0, block.right - line.left + GAP), right: 0 };
}

interface Line {
    el: HTMLElement;
    /** Top and bottom in the page's own coordinates (unaffected by scroll). */
    top: number;
    bottom: number;
    /** Per block: the vertical span it covers (in the viewport) and the room
     *  the line has to leave. */
    needs: { top: number; bottom: number; left: number; right: number }[];
    /** Holds the height it has when narrower (its text wraps then), so that
     *  moving never changes the height of the page. */
    reserved: boolean;
    /** What is applied now. */
    left: number;
    right: number;
    /** Its own max-width, for combining with the one set here. */
    maxWidth: string;
}

interface Page {
    scroller: HTMLElement;
    lines: Line[];
    /** The scroller's top in the viewport when measured. */
    viewTop: number;
}

function apply(line: Line, left: number, right: number): void {
    const s = line.el.style;
    s.marginLeft = left ? `${left}px` : "";
    s.marginRight = right ? `${right}px` : "";
    // A width of 100% (w-full) would otherwise just overflow by the margin.
    const room = left + right;
    if (!room) s.maxWidth = "";
    else if (line.maxWidth === "none") s.maxWidth = `calc(100% - ${room}px)`;
    else s.maxWidth = `min(${line.maxWidth}, calc(100% - ${room}px))`;
    line.left = left;
    line.right = right;
}

/** The lines of one page: the deepest elements at least half its width. */
function findLines(scroller: HTMLElement): HTMLElement[] {
    const width = scroller.clientWidth;
    const found: HTMLElement[] = [];
    const wide = (el: HTMLElement) => {
        const css = getComputedStyle(el);
        if (css.display === "none" || css.display === "contents") return false;
        if (css.display.startsWith("inline") && !el.matches(WHOLE))
            return false;
        if (css.position === "absolute" || css.position === "fixed")
            return false;
        return el.getBoundingClientRect().width >= width * MIN_LINE;
    };
    // Side by side (a row of label and switch, a table): one line, or the
    // small part at its end would be left behind.
    const across = (el: HTMLElement) => {
        const css = getComputedStyle(el);
        if (css.display.endsWith("flex"))
            return !css.flexDirection.startsWith("column");
        if (css.display.endsWith("grid"))
            return css.gridTemplateColumns.trim().split(/\s+/).length > 1;
        return false;
    };
    const visit = (parent: Element): boolean => {
        let any = false;
        for (const child of parent.children) {
            if (!(child instanceof HTMLElement) || !wide(child)) continue;
            any = true;
            if (child.matches(WHOLE) || across(child) || !visit(child))
                found.push(child);
        }
        return any;
    };
    visit(scroller);
    return found;
}

export function createSettingsClearance() {
    const pages = new Map<HTMLElement, Page>();
    let blocks: Box[] = [];
    let measuredAt = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const slides = new WeakMap<Element, Animation>();

    /** Finds and measures every page's lines again. */
    function measure(): void {
        measuredAt = performance.now();
        for (const page of pages.values())
            for (const line of page.lines) {
                apply(line, 0, 0);
                if (line.reserved) line.el.style.minHeight = "";
            }
        pages.clear();
        if (!blocks.length) return;
        const scrollers = [
            ...document.querySelectorAll<HTMLElement>(SCROLLER),
        ].filter((s) => !s.parentElement?.closest(SCROLLER));
        // All reads first, then all writes, then all reads again: three
        // layouts in all, however many lines.
        const found: Page[] = [];
        const drifts = new Map<HTMLElement, { x: number; y: number }>();
        for (const scroller of scrollers) {
            const d = drift(scroller);
            drifts.set(scroller, d);
            const raw = scroller.getBoundingClientRect();
            if (raw.width <= 0 || raw.height <= 0) continue;
            const view = rest(raw, d);
            const page: Page = { scroller, lines: [], viewTop: view.top };
            for (const el of findLines(scroller)) {
                const r = rest(el.getBoundingClientRect(), d);
                const needs = blocks
                    // Only blocks beside the visible part of the page.
                    .filter((b) => b.bottom > view.top && b.top < view.bottom)
                    .map((b) => ({
                        top: b.top,
                        bottom: b.bottom,
                        ...intrusion(r, b),
                    }))
                    .filter((n) => n.left > 0 || n.right > 0);
                if (!needs.length) continue;
                page.lines.push({
                    el,
                    top: 0,
                    bottom: r.bottom - r.top,
                    needs,
                    reserved: false,
                    left: 0,
                    right: 0,
                    maxWidth: getComputedStyle(el).maxWidth,
                });
            }
            if (page.lines.length) found.push(page);
        }
        // Try every line at its narrowest.
        const most = (l: Line) => ({
            left: Math.max(...l.needs.map((n) => n.left)),
            right: Math.max(...l.needs.map((n) => n.right)),
        });
        for (const page of found)
            for (const line of page.lines) {
                const m = most(line);
                apply(line, m.left, m.right);
            }
        const narrow = found.map((page) =>
            page.lines.map((line) => line.el.getBoundingClientRect().height),
        );
        // Every line goes back until it is beside a block. One that grew
        // keeps that height, so the page never changes height as it scrolls.
        found.forEach((page, p) =>
            page.lines.forEach((line, i) => {
                apply(line, 0, 0);
                if (narrow[p][i] - line.bottom > 0.5) {
                    line.el.style.minHeight = `${narrow[p][i]}px`;
                    line.reserved = true;
                }
            }),
        );
        for (const page of found) {
            const d = drifts.get(page.scroller) ?? { x: 0, y: 0 };
            const view = rest(page.scroller.getBoundingClientRect(), d);
            page.viewTop = view.top;
            const scrolled = page.scroller.scrollTop;
            for (const line of page.lines) {
                const r = rest(line.el.getBoundingClientRect(), d);
                line.top = r.top - view.top + scrolled;
                line.bottom = r.bottom - view.top + scrolled;
            }
            pages.set(page.scroller, page);
        }
        for (const page of pages.values()) follow(page, false);
    }

    /** Moves the lines of a page that are beside a block now. Reads only the
     *  scroll offset, plus the parts of lines that move. */
    function follow(page: Page, animate: boolean): void {
        const shift = page.viewTop - page.scroller.scrollTop;
        const changes: [Line, number, number][] = [];
        for (const line of page.lines) {
            const top = line.top + shift;
            const bottom = line.bottom + shift;
            let left = 0;
            let right = 0;
            for (const n of line.needs)
                if (bottom > n.top && top < n.bottom) {
                    left = Math.max(left, n.left);
                    right = Math.max(right, n.right);
                }
            if (left !== line.left || right !== line.right)
                changes.push([line, left, right]);
        }
        if (!changes.length) return;
        const slide = animate && motionOK();
        // First: where the parts are on screen now (mid-slide included).
        const parts = slide
            ? changes.map(([line]) =>
                  [...line.el.children].map((c) => ({
                      c,
                      x: c.getBoundingClientRect().left,
                  })),
              )
            : [];
        for (const [line, left, right] of changes) apply(line, left, right);
        if (!slide) return;
        // Last, and slide each part from where it was.
        for (const group of parts)
            for (const { c, x } of group) {
                slides.get(c)?.cancel();
                const dx = x - c.getBoundingClientRect().left;
                if (Math.abs(dx) < 0.5) continue;
                slides.set(
                    c,
                    c.animate(
                        [{ translate: `${dx}px 0` }, { translate: "0 0" }],
                        { duration: SLIDE_MS, easing: SLIDE_EASING },
                    ),
                );
            }
    }

    let queued = false;
    const onScroll = (e: Event) => {
        if (!(e.target instanceof HTMLElement) || !pages.has(e.target)) return;
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            for (const page of pages.values()) follow(page, true);
        });
    };
    document.addEventListener("scroll", onScroll, {
        capture: true,
        passive: true,
    });

    // A page that appears (settings open, a section opens) is measured at once,
    // before it is first drawn, so it slides in with its lines already clear.
    const measureNow = () => {
        clearTimeout(pending);
        pending = undefined;
        measure();
    };
    // A page that changes (a log grows) is measured again, at most a few
    // times a second.
    const remeasure = () => {
        if (pending) return;
        const wait = Math.max(0, 250 - (performance.now() - measuredAt));
        pending = setTimeout(() => {
            pending = undefined;
            requestAnimationFrame(measure);
        }, wait);
    };
    const opensPage = (n: Node) =>
        n instanceof Element &&
        (n.matches(`.settings-dialog, ${SCROLLER}`) ||
            n.querySelector(".overflow-y-auto") !== null);
    new MutationObserver((changes) => {
        let changed = false;
        for (const c of changes) {
            const t =
                c.target instanceof Element ? c.target : c.target.parentElement;
            const inside = t?.closest(".settings-dialog");
            for (const n of c.addedNodes)
                if (
                    n instanceof Element &&
                    (n.matches(".settings-dialog") ||
                        n.querySelector(".settings-dialog") ||
                        (inside && opensPage(n)))
                )
                    return measureNow();
            if (inside) changed = true;
        }
        if (changed) remeasure();
    }).observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
    });

    return {
        /** The blocks have changed, or something moved: measure again. */
        layout(next: Box[]): void {
            const same =
                next.length === blocks.length &&
                next.every(
                    (b, i) =>
                        b.left === blocks[i].left &&
                        b.top === blocks[i].top &&
                        b.right === blocks[i].right &&
                        b.bottom === blocks[i].bottom,
                );
            blocks = next;
            if (!same) {
                clearTimeout(pending);
                pending = undefined;
                measure();
            } else remeasure();
        },
    };
}
