/**
 * DOM helper for finding the tight visual content box (`anchorRect`) inside a
 * message's `[data-sticker-surface]` element.
 */

function toBox(rect: DOMRect): {
    left: number;
    top: number;
    width: number;
    height: number;
} {
    return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
    };
}

function getPlainBodyRect(bodyEl: HTMLElement): DOMRect {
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
            if (rect.width > 0 && rect.height > 0) return rect;
        } catch {
            // Fall back to element box below.
        }
    }
    return bodyEl.getBoundingClientRect();
}

export function getMessageAnchorRect(surfaceEl: HTMLElement): {
    left: number;
    top: number;
    width: number;
    height: number;
} {
    const bubbleEl = surfaceEl.querySelector<HTMLElement>(
        ".own-bubble, .other-bubble",
    );
    if (bubbleEl) {
        const rect = bubbleEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return toBox(rect);
    }

    const bodyEl = surfaceEl.querySelector<HTMLElement>(".message-body");
    if (bodyEl) {
        const rect = getPlainBodyRect(bodyEl);
        if (rect.width > 0 && rect.height > 0) return toBox(rect);
    }

    const mediaEl = surfaceEl.querySelector<HTMLElement>("img, video, canvas");
    if (
        mediaEl &&
        !mediaEl.closest("[data-sticker-layer]") &&
        !mediaEl.closest(".forward-label") &&
        !mediaEl.closest(".forward-source")
    ) {
        const rect = mediaEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return toBox(rect);
    }

    for (const child of surfaceEl.children) {
        if (!(child instanceof HTMLElement)) continue;
        if (
            child.hasAttribute("data-sticker-layer") ||
            child.classList.contains("forward-label") ||
            child.classList.contains("forward-source")
        ) {
            continue;
        }
        const rect = child.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return toBox(rect);
    }

    return toBox(surfaceEl.getBoundingClientRect());
}
