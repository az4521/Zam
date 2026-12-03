/**
 * `zam.dom`: plugin access to Zam's own DOM through a few stable hooks
 * (`data-zam-region`, `data-event-id`, ...) instead of Tailwind classes and
 * nesting depth. One MutationObserver on <body> serves every plugin's
 * `observe()`; `style()` remembers what it overwrote so disposing (or the
 * plugin unloading) puts it back. Every plugin callback is try/catch-wrapped.
 */
import type { Disposable, DomObserver, ZamRegion } from "./types";

export const ZAM_REGIONS: readonly ZamRegion[] = [
    "app",
    "space-sidebar",
    "room-list",
    "room-header",
    "timeline",
    "composer",
    "member-list",
    "call",
];

export function regionElement(name: ZamRegion): HTMLElement | null {
    if (!ZAM_REGIONS.includes(name)) return null;
    return document.querySelector<HTMLElement>(`[data-zam-region="${name}"]`);
}

export function messageElement(eventId: string): HTMLElement | null {
    if (typeof eventId !== "string" || eventId === "") return null;
    return document.querySelector<HTMLElement>(
        `[data-zam-region="timeline"] [data-event-id="${CSS.escape(eventId)}"]`,
    );
}

interface Watch {
    selector: string;
    observer: DomObserver;
    /** Matched elements and the cleanup each `added` returned. */
    seen: Map<HTMLElement, (() => void) | undefined>;
    /** Whether `selector` can match based on a node's `class` attribute. */
    usesClass: boolean;
    /** If every branch of `selector` starts with `[data-zam-region="..."]`,
     *  the set of those regions; otherwise null (whole document). */
    regions: Set<string> | null;
}

/** Strip quoted attribute values so dots inside e.g. `a[href*="matrix.to"]`
 *  are not mistaken for class selectors. */
function stripQuoted(selector: string): string {
    return selector.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
}

function selectorUsesClass(selector: string): boolean {
    const stripped = stripQuoted(selector);
    return stripped.includes(".") || /\[\s*class\b/i.test(stripped);
}

/** Split a selector list on top-level commas (outside quotes and brackets). */
function splitSelectorList(selector: string): string[] {
    const parts: string[] = [];
    let quote: string | null = null;
    let bracketDepth = 0;
    let parenDepth = 0;
    let start = 0;
    for (let i = 0; i < selector.length; i++) {
        const ch = selector[i];
        if (quote) {
            if (ch === "\\") i++;
            else if (ch === quote) quote = null;
            continue;
        }
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === "[") bracketDepth++;
        else if (ch === "]" && bracketDepth > 0) bracketDepth--;
        else if (ch === "(") parenDepth++;
        else if (ch === ")" && parenDepth > 0) parenDepth--;
        else if (ch === "," && bracketDepth === 0 && parenDepth === 0) {
            parts.push(selector.slice(start, i));
            start = i + 1;
        }
    }
    parts.push(selector.slice(start));
    return parts;
}

const LEADING_REGION_RE =
    /^\[data-zam-region=(?:"([^"]+)"|'([^']+)'|([a-z-]+))\]/i;

function selectorRegions(selector: string): Set<string> | null {
    const regions = new Set<string>();
    for (const rawPart of splitSelectorList(selector)) {
        const part = rawPart.trim();
        const m = LEADING_REGION_RE.exec(part);
        if (!m) return null;
        const rest = part.slice(m[0].length);
        // A sibling combinator immediately after the region can match outside it.
        if (/^\s*[+~]/.test(rest)) return null;
        regions.add(m[1] ?? m[2] ?? m[3]);
    }
    return regions.size > 0 ? regions : null;
}

function isInsideRegions(target: Node, regions: Set<string>): boolean {
    let el = target instanceof Element ? target : target.parentElement;
    while (el) {
        const region = el.getAttribute("data-zam-region");
        if (region && regions.has(region)) return true;
        el = el.parentElement;
    }
    return false;
}

/** Nearest enclosing non-"app" region, or null when outside leaf regions. */
function nearestLeafRegion(target: Node): string | null {
    let el = target instanceof Element ? target : target.parentElement;
    while (el) {
        const region = el.getAttribute("data-zam-region");
        if (region) return region === "app" ? null : region;
        el = el.parentElement;
    }
    return null;
}

const watches = new Set<Watch>();
const dirtyWatches = new Set<Watch>();
let mutationObserver: MutationObserver | null = null;
let observingClass = false;
let scanQueued = false;

function runCleanup(fn: (() => void) | undefined): void {
    try {
        fn?.();
    } catch (e) {
        console.error("[zam] dom.observe cleanup threw", e);
    }
}

function scan(w: Watch): void {
    let matches: NodeListOf<HTMLElement>;
    try {
        matches = document.querySelectorAll<HTMLElement>(w.selector);
    } catch {
        return;
    }
    const now = new Set<HTMLElement>(matches);
    for (const [el, cleanup] of w.seen) {
        if (!now.has(el) || !el.isConnected) {
            w.seen.delete(el);
            runCleanup(cleanup);
        }
    }
    for (const el of now) {
        if (w.seen.has(el)) continue;
        let cleanup: void | (() => void) = undefined;
        try {
            cleanup = w.observer.added(el);
        } catch (e) {
            console.error("[zam] dom.observe added threw", e);
        }
        w.seen.set(el, typeof cleanup === "function" ? cleanup : undefined);
    }
}

// Batched to one scan per frame: a timeline re-render adds hundreds of nodes
// in one go, and a full querySelectorAll per watch is cheaper than walking
// every added subtree.
function queueScan(): void {
    if (scanQueued || dirtyWatches.size === 0) return;
    scanQueued = true;
    requestAnimationFrame(() => {
        scanQueued = false;
        const pending = [...dirtyWatches];
        dirtyWatches.clear();
        for (const w of pending) {
            if (watches.has(w)) scan(w);
        }
    });
}

function onMutations(records: MutationRecord[]): void {
    if (watches.size === 0) return;
    for (const record of records) {
        if (dirtyWatches.size === watches.size) break;
        if (record.type === "attributes" && record.attributeName === "class") {
            for (const w of watches) {
                if (dirtyWatches.has(w) || !w.usesClass) continue;
                if (
                    w.regions === null ||
                    isInsideRegions(record.target, w.regions)
                ) {
                    dirtyWatches.add(w);
                }
            }
            continue;
        }
        if (
            record.type === "attributes" &&
            record.attributeName === "data-event-id"
        ) {
            for (const w of watches) {
                if (dirtyWatches.has(w)) continue;
                if (
                    w.regions === null ||
                    isInsideRegions(record.target, w.regions)
                ) {
                    dirtyWatches.add(w);
                }
            }
            continue;
        }
        if (record.type === "childList") {
            const leaf = nearestLeafRegion(record.target);
            for (const w of watches) {
                if (dirtyWatches.has(w)) continue;
                if (
                    leaf === null ||
                    w.regions === null ||
                    w.regions.has("app") ||
                    w.regions.has(leaf)
                ) {
                    dirtyWatches.add(w);
                }
            }
            continue;
        }
        // data-zam-region changed: any watch could be affected.
        for (const w of watches) dirtyWatches.add(w);
    }
    queueScan();
}

function syncObserver(): void {
    if (watches.size === 0) {
        if (mutationObserver) {
            mutationObserver.disconnect();
            mutationObserver = null;
            observingClass = false;
        }
        return;
    }
    let needsClass = false;
    for (const w of watches) {
        if (w.usesClass) {
            needsClass = true;
            break;
        }
    }
    if (mutationObserver && observingClass === needsClass) return;
    if (!mutationObserver) {
        mutationObserver = new MutationObserver(onMutations);
    } else {
        mutationObserver.disconnect();
    }
    observingClass = needsClass;
    mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: needsClass
            ? ["class", "data-event-id", "data-zam-region"]
            : ["data-event-id", "data-zam-region"],
    });
}

export function observeDom(
    selector: string,
    observer: DomObserver,
): Disposable {
    // Throws a SyntaxError for a bad selector here, where the plugin can see
    // it, rather than silently inside the frame callback.
    document.querySelector(selector);
    const w: Watch = {
        selector,
        observer,
        seen: new Map(),
        usesClass: selectorUsesClass(selector),
        regions: selectorRegions(selector),
    };
    watches.add(w);
    syncObserver();
    scan(w);
    return {
        dispose() {
            if (!watches.delete(w)) return;
            dirtyWatches.delete(w);
            for (const cleanup of w.seen.values()) runCleanup(cleanup);
            w.seen.clear();
            syncObserver();
        },
    };
}

export function styleElement(
    el: HTMLElement,
    props: Record<string, string>,
): Disposable {
    const before: [string, string, string][] = [];
    for (const [name, value] of Object.entries(props)) {
        before.push([
            name,
            el.style.getPropertyValue(name),
            el.style.getPropertyPriority(name),
        ]);
        el.style.setProperty(name, String(value));
    }
    return {
        dispose() {
            for (const [name, value, priority] of before.reverse()) {
                if (value) el.style.setProperty(name, value, priority);
                else el.style.removeProperty(name);
            }
        },
    };
}
