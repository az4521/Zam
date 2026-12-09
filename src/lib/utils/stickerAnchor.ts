/**
 * DOM helper for finding the tight visual content box (`anchorRect`) inside a
 * message's `[data-sticker-surface]` element.
 */

export interface AnchorBox {
    left: number;
    top: number;
    width: number;
    height: number;
}

function toBox(
    rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
): AnchorBox {
    return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
    };
}

function getPlainBodyRect(bodyEl: HTMLElement): AnchorBox {
    const children = [...bodyEl.childNodes].filter((node) => {
        if (
            node instanceof HTMLElement &&
            node.hasAttribute("data-receipt-spacer")
        ) {
            return false;
        }
        return true;
    });

    if (children.length > 0 && typeof document.createRange === "function") {
        try {
            const range = document.createRange();
            range.setStartBefore(children[0]);
            range.setEndAfter(children[children.length - 1]);
            const rect = range.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) return toBox(rect);
        } catch {
            // Fall back to element box below.
        }
    }
    return toBox(bodyEl.getBoundingClientRect());
}

function isContentsWrapper(el: HTMLElement): boolean {
    if (
        el.classList.contains("contents") ||
        el.classList.contains("forward-block")
    ) {
        return true;
    }
    if (typeof getComputedStyle === "function") {
        return getComputedStyle(el).display === "contents";
    }
    return false;
}

function isIgnoredAnchorElement(el: HTMLElement): boolean {
    if (
        el.hasAttribute("data-sticker-layer") ||
        el.hasAttribute("data-sticker-anchor-ignore") ||
        el.classList.contains("forward-label") ||
        el.classList.contains("forward-source")
    ) {
        return true;
    }
    if (
        el.getAttribute("aria-hidden") === "true" &&
        el.tagName === "SPAN" &&
        el.classList.contains("w-px") &&
        el.classList.contains("h-px")
    ) {
        return true;
    }
    return false;
}

function collectVisualRects(container: HTMLElement, rects: AnchorBox[]): void {
    for (const child of container.children) {
        if (!(child instanceof HTMLElement)) continue;
        if (isIgnoredAnchorElement(child)) {
            continue;
        }

        if (
            child.classList.contains("own-bubble") ||
            child.classList.contains("other-bubble")
        ) {
            const rect = child.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) rects.push(toBox(rect));
            continue;
        }

        if (child.classList.contains("message-body")) {
            const rect = getPlainBodyRect(child);
            if (rect.width > 0 && rect.height > 0) rects.push(rect);
            continue;
        }

        if (isContentsWrapper(child)) {
            collectVisualRects(child, rects);
            continue;
        }

        const rect = child.getBoundingClientRect();
        if (
            child.getAttribute("aria-hidden") === "true" &&
            rect.width <= 1 &&
            rect.height <= 1
        ) {
            continue;
        }
        if (rect.width > 0 && rect.height > 0) rects.push(toBox(rect));
    }
}

/**
 * Direct visual children inside `surfaceEl` (unwrapping `display: contents`
 * wrappers) that should be observed with `ResizeObserver` so late-loading media
 * and asynchronously swapped link/video previews trigger re-measurement.
 */
export function collectObservedAnchorTargets(
    surfaceEl: HTMLElement,
): HTMLElement[] {
    const targets: HTMLElement[] = [];
    const visit = (container: HTMLElement) => {
        for (const child of container.children) {
            if (!(child instanceof HTMLElement)) continue;
            if (isIgnoredAnchorElement(child)) continue;
            if (isContentsWrapper(child)) {
                visit(child);
                continue;
            }
            targets.push(child);
        }
    };
    visit(surfaceEl);
    return targets;
}

export function getMessageAnchorRect(surfaceEl: HTMLElement): AnchorBox {
    const rects: AnchorBox[] = [];
    collectVisualRects(surfaceEl, rects);

    if (rects.length === 0) {
        return toBox(surfaceEl.getBoundingClientRect());
    }

    let minLeft = rects[0].left;
    let minTop = rects[0].top;
    let maxRight = rects[0].left + rects[0].width;
    let maxBottom = rects[0].top + rects[0].height;

    for (let i = 1; i < rects.length; i++) {
        const r = rects[i];
        if (r.left < minLeft) minLeft = r.left;
        if (r.top < minTop) minTop = r.top;
        const right = r.left + r.width;
        const bottom = r.top + r.height;
        if (right > maxRight) maxRight = right;
        if (bottom > maxBottom) maxBottom = bottom;
    }

    return {
        left: minLeft,
        top: minTop,
        width: maxRight - minLeft,
        height: maxBottom - minTop,
    };
}
