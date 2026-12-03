/**
 * Fits the voice panel's control row into the width it has. Controls that fit
 * stay on the row; the rest move into a "More" menu, lowest priority first.
 *
 * Pure so the rules (priority, pinned controls, padding shrink) can be unit
 * tested without a DOM.
 */

export interface ControlFitItem {
    id: string;
    /** Button width at normal padding. */
    width: number;
    /** Button width once the row has shrunk its padding. Defaults to `width`. */
    compactWidth?: number;
    /** Never moves into the overflow menu (hang-up, mic, deafen). */
    pinned?: boolean;
}

export interface ControlFitInput {
    /** Width available to the row. */
    containerWidth: number;
    /** Gap between adjacent items in the row. */
    gap: number;
    /** Width of the "More" button. */
    moreWidth: number;
    /** "More" width once padding has shrunk. Defaults to `moreWidth`. */
    moreCompactWidth?: number;
    /** Items in display order. Visible and overflow ids keep this order. */
    items: ControlFitItem[];
    /** Ids, most important first. Ids not listed rank after these, in display order. */
    priority: string[];
}

export interface ControlFitResult {
    /** Ids shown on the row, in display order. */
    visible: string[];
    /** Ids that move into the "More" menu, in display order. */
    overflow: string[];
    /** True when padding had to shrink for the row to fit. */
    compact: boolean;
}

/** Total width of a row of items laid out with `gap` between each pair. */
function rowWidth(widths: number[], gap: number): number {
    if (widths.length === 0) return 0;
    return widths.reduce((sum, w) => sum + w, 0) + gap * (widths.length - 1);
}

export function fitControlRow(input: ControlFitInput): ControlFitResult {
    const { containerWidth, gap, items, priority } = input;

    const rank = new Map<string, number>();
    priority.forEach((id, i) => {
        if (!rank.has(id)) rank.set(id, i);
    });
    // Fill order: priority first, then unlisted items in display order.
    const fillOrder = items
        .map((item, index) => ({
            item,
            r: rank.get(item.id) ?? priority.length + index,
        }))
        .sort((a, b) => a.r - b.r)
        .map((entry) => entry.item);

    const allIds = items.map((item) => item.id);

    // One pass at a single padding level. Walks by priority and stops at the
    // first droppable item that does not fit, so a lower-priority control never
    // takes the place of a higher-priority one. Pinned items are always kept.
    function solve(compact: boolean): {
        visible: Set<string>;
        overflow: string[];
    } {
        const widthOf = (item: ControlFitItem): number =>
            compact ? (item.compactWidth ?? item.width) : item.width;

        const fullRow = rowWidth(items.map(widthOf), gap);
        if (fullRow <= containerWidth) {
            return { visible: new Set(allIds), overflow: [] };
        }

        const moreW = compact
            ? (input.moreCompactWidth ?? input.moreWidth)
            : input.moreWidth;
        const avail = containerWidth - moreW - gap;

        const visible = new Set<string>();
        let used = 0;
        let stopped = false;
        for (const item of fillOrder) {
            const w = widthOf(item) + (visible.size > 0 ? gap : 0);
            if (item.pinned || (!stopped && used + w <= avail)) {
                visible.add(item.id);
                used += w;
            } else {
                stopped = true;
            }
        }
        const overflow = allIds.filter((id) => !visible.has(id));
        return { visible, overflow };
    }

    // Measures what the row would actually occupy, including the "More" button
    // when something overflowed.
    function occupied(
        compact: boolean,
        solved: { visible: Set<string>; overflow: string[] },
    ): number {
        const widthOf = (item: ControlFitItem): number =>
            compact ? (item.compactWidth ?? item.width) : item.width;
        const widths = items
            .filter((item) => solved.visible.has(item.id))
            .map(widthOf);
        if (solved.overflow.length > 0) {
            widths.push(
                compact
                    ? (input.moreCompactWidth ?? input.moreWidth)
                    : input.moreWidth,
            );
        }
        return rowWidth(widths, gap);
    }

    const normal = solve(false);
    if (occupied(false, normal) <= containerWidth) {
        return finish(normal, false);
    }
    return finish(solve(true), true);

    function finish(
        solved: { visible: Set<string>; overflow: string[] },
        compact: boolean,
    ): ControlFitResult {
        return {
            visible: allIds.filter((id) => solved.visible.has(id)),
            overflow: allIds.filter((id) => !solved.visible.has(id)),
            compact,
        };
    }
}
