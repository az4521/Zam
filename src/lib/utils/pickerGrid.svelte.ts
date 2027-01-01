// What EmojiPicker and StickerPicker do with their grid of options: measure and
// virtualize it, keep the tab bar in step with the scroll position, and move the
// keyboard cursor over it.

import { tick, untrack } from "svelte";
import { anchoredActiveIndex } from "$lib/utils/listboxAnchor";
import { nextActiveIndex, optionId } from "$lib/utils/listboxNavigation";
import { scrollBehavior } from "$lib/utils/motionPreference";
import {
    buildGridLayout,
    rowAt,
    scrollTopToReveal,
    visibleRowRange,
    type GridSection,
} from "$lib/utils/virtualGrid";

const GAP = 4; // gap-1, between cells and between rows
const HEADER_HEIGHT = 28; // text-xs line (16) + pt-2 (8) + pb-1 (4)
const SECTION_GAP = 8; // mb-2 under each section's grid

interface PickerGridOptions {
    /** The component's `$props.id()`, which the option ids start with. */
    listId: string;
    /** The grid fits as many columns as it can with cells at least this wide. */
    minimumCellSize: number;
    minimumColumns: number;
    search: () => string;
    clearSearch: () => void;
    firstTabId: () => string | undefined;
    sections: () => GridSection[];
    /** Identity of every option, in render order (utils/pickerOptionKeys.ts). */
    optionKeys: () => readonly string[];
    /** Enter was pressed on this option. */
    select: (index: number, shiftKey: boolean) => void;
}

/** Call during component initialization: it registers effects. */
export function createPickerGrid(options: PickerGridOptions) {
    let activeTab = $state("");
    let scrollElement = $state<HTMLDivElement>();
    let tabBarElement = $state<HTMLDivElement>();
    let selectedIndex = $state(-1);
    // The identity of the option `selectedIndex` was placed on. See
    // `moveCursor` below and utils/listboxAnchor.ts for why an index alone is
    // not enough.
    let selectedKey = $state<string | null>(null);

    // Responsive columns, so widening the panel shows MORE options instead of
    // spreading a few apart.
    let columns = $state(options.minimumColumns);
    // The grid is virtualized (only rows near the viewport exist in the DOM):
    // the standard emoji alone are ~1900, plus every custom pack, and building a
    // button for each made the picker take seconds to open. Every row's position
    // is computed from these measurements instead.
    let gridWidth = $state(0);
    let viewHeight = $state(0);
    let scrollTop = $state(0);
    $effect(() => {
        const element = scrollElement;
        if (!element) return;

        const measure = () => {
            const width = element.clientWidth - 16; // minus the px-2 padding
            if (width > 0) {
                gridWidth = width;
                columns = Math.max(
                    options.minimumColumns,
                    Math.floor((width + GAP) / (options.minimumCellSize + GAP)),
                );
            }
            viewHeight = element.clientHeight;
        };
        measure();

        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    });

    // Scroll the tab bar so the active tab button is visible. The first one is
    // visible already, and asking would force a layout while the picker opens.
    let tabShown = false;
    $effect(() => {
        if (!activeTab || !tabBarElement) return;
        if (!tabShown) {
            tabShown = true;
            return;
        }
        const button = tabBarElement.querySelector<HTMLElement>(
            `[data-tabid="${activeTab}"]`,
        );
        button?.scrollIntoView({
            behavior: scrollBehavior(),
            inline: "nearest",
            block: "nearest",
        });
    });

    $effect(() => {
        const first = options.firstTabId();
        if (!activeTab && first !== undefined) activeTab = first;
    });

    // Reset selection, and go back to the top, when search changes
    $effect(() => {
        options.search(); // track
        moveCursor(-1);
        untrack(() => {
            if (scrollElement) scrollElement.scrollTop = 0;
            scrollTop = 0;
        });
    });

    // The cursor, but only while the option it was placed on is still sitting
    // at that index.
    //
    // A clamp alone rescues a cursor that has fallen OUT of range, which is all
    // a list needs if it only ever shrinks. It cannot see the same list
    // rewritten *within* range: if a sync INSERTS an option at the front of a
    // pack, index 40 is still a real option, so aria-activedescendant goes on
    // naming `…-option-40` -- an unchanged reference, so nothing is
    // re-announced -- while aria-selected has quietly slid to a different
    // option and Enter picks it. Anchoring on the option's identity makes that
    // read as "nothing active" instead, which bounces the cursor to the top of
    // the list on the next arrow key and never picks a stranger.
    //
    // This only holds while EVERY write to `selectedIndex` goes through
    // `moveCursor`, which records the identity next to the index. A missed
    // assignment site leaves a stale key beside a fresh index, which reads as
    // "nothing active": Left, Right, Home, End and Enter all no-op, and the
    // next ArrowDown re-enters at 0, yanking whoever was mid-navigation back
    // to the top of the list. The next `moveCursor` re-keys, so it does heal
    // -- but it heals silently, and no other test in the suite can see it,
    // which is why `pickerCursorFunnel.test.ts` reads this file and fails if
    // a second assignment appears.
    const activeIndex = $derived(
        anchoredActiveIndex(selectedIndex, selectedKey, options.optionKeys()),
    );

    // Rows are either a section header or one line of cells, each at a computed
    // `top`, so the scroll box is sized to the whole list while only the rows in
    // view are rendered.
    //
    // Cells are a whole number of screen pixels: the browser rounds each edge of
    // an image to a pixel, which would leave some a pixel narrower than tall.
    const cellSize = $derived.by(() => {
        if (gridWidth <= 0) return 0;
        const exactSize = (gridWidth - GAP * (columns - 1)) / columns;
        return (
            Math.floor(exactSize * window.devicePixelRatio) /
            window.devicePixelRatio
        );
    });
    const layout = $derived(
        buildGridLayout(options.sections(), options.optionKeys().length, {
            cols: columns,
            cellSize,
            gap: GAP,
            headerHeight: HEADER_HEIGHT,
            sectionGap: SECTION_GAP,
        }),
    );

    // Extra px rendered above and below the viewport. None until the picker has
    // slid in, which halves the work of opening it.
    let overscan = $state(0);
    $effect(() => {
        const timer = setTimeout(() => (overscan = 400), 300);
        return () => clearTimeout(timer);
    });
    const visibleRange = $derived(
        visibleRowRange(layout.rows, scrollTop, viewHeight, overscan),
    );
    const visibleRows = $derived(
        layout.rows.slice(visibleRange.from, visibleRange.to),
    );

    // aria-activedescendant may only name an element that is really in the DOM.
    // A selected option outside the rendered window has no element, so report
    // nothing active until the effect below scrolls it into view -- one scroll
    // event later -- rather than emit a dangling reference.
    const activeOptionId = $derived.by(() => {
        if (activeIndex < 0 || activeIndex >= layout.itemRow.length)
            return undefined;
        const row = layout.itemRow[activeIndex];
        if (row < visibleRange.from || row >= visibleRange.to) return undefined;
        return optionId(options.listId, activeIndex);
    });

    // Scroll the selected option into view and follow it with the active tab.
    // Only `activeIndex` is tracked: reading `activeTab` or the scroll position
    // here would re-run this on every scroll and yank the view back.
    $effect(() => {
        const index = activeIndex;
        untrack(() => {
            if (index < 0 || index >= options.optionKeys().length) return;
            const row = layout.rows[layout.itemRow[index]];
            if (!row) return;
            if (!options.search() && activeTab !== row.sectionId)
                activeTab = row.sectionId;
            if (!scrollElement) return;
            const next = scrollTopToReveal(
                row,
                scrollElement.scrollTop,
                scrollElement.clientHeight,
            );
            if (next !== null) scrollElement.scrollTop = next;
        });
    });

    async function scrollToSection(id: string) {
        // The sections come back once the search is gone.
        if (options.search()) {
            options.clearSearch();
            await tick();
        }
        activeTab = id;
        if (!scrollElement) return;
        const row = layout.rows.find((r) => r.sectionId === id);
        if (row)
            scrollElement.scrollTo({
                top: row.top,
                behavior: scrollBehavior(),
            });
    }

    function onScroll() {
        if (!scrollElement) return;
        scrollTop = scrollElement.scrollTop;
        if (options.search()) return;
        const row = layout.rows[rowAt(layout.rows, scrollTop + 8)];
        if (row && row.sectionId !== activeTab) activeTab = row.sectionId;
    }

    /** The ONLY place `selectedIndex` may be assigned. See `activeIndex`.
     *
     *  Reads the option keys, so this belongs in event handlers: a `next >= 0`
     *  call from inside a tracked `$effect` would silently give that effect
     *  everything the keys are derived from, the search text included, as
     *  dependencies. (The search-reset effect gets away with it only because
     *  `-1` short-circuits the read.) Wrap in `untrack` if an effect ever
     *  genuinely needs this. */
    function moveCursor(next: number) {
        selectedIndex = next;
        selectedKey = next >= 0 ? (options.optionKeys()[next] ?? null) : null;
    }

    function onSearchKeydown(e: KeyboardEvent) {
        const count = options.optionKeys().length;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (activeIndex === -1) {
                if (count > 0) moveCursor(0);
            } else {
                moveCursor(Math.min(activeIndex + columns, count - 1));
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (activeIndex < columns) {
                moveCursor(-1);
            } else {
                moveCursor(activeIndex - columns);
            }
        } else if (e.key === "ArrowRight" && activeIndex >= 0) {
            // A step of one along the flat list is exactly a listbox's
            // ArrowDown, so the horizontal keys borrow that arithmetic --
            // with `loop: false`, because walking off the last option has
            // always stopped there rather than wrapping to the first.
            e.preventDefault();
            moveCursor(
                nextActiveIndex(activeIndex, count, "ArrowDown", {
                    loop: false,
                }),
            );
        } else if (e.key === "ArrowLeft" && activeIndex >= 0) {
            e.preventDefault();
            moveCursor(
                nextActiveIndex(activeIndex, count, "ArrowUp", {
                    loop: false,
                }),
            );
        } else if ((e.key === "Home" || e.key === "End") && activeIndex >= 0) {
            // Only once the user is actually navigating the grid: this is an
            // editable text field, so with nothing selected Home/End still
            // belong to the caret and hijacking them would strand it mid-word.
            e.preventDefault();
            moveCursor(nextActiveIndex(activeIndex, count, e.key));
        } else if (e.key === "Enter" && activeIndex >= 0) {
            // `activeIndex`, like every branch above: a raw `selectedIndex`
            // left past the end by a shrinking pack names no option at all.
            e.preventDefault();
            options.select(activeIndex, e.shiftKey);
        }
    }

    return {
        get activeTab() {
            return activeTab;
        },
        get scrollElement() {
            return scrollElement;
        },
        set scrollElement(element) {
            scrollElement = element;
        },
        get tabBarElement() {
            return tabBarElement;
        },
        set tabBarElement(element) {
            tabBarElement = element;
        },
        get columns() {
            return columns;
        },
        get cellSize() {
            return cellSize;
        },
        get totalHeight() {
            return layout.total;
        },
        get visibleRows() {
            return visibleRows;
        },
        get activeIndex() {
            return activeIndex;
        },
        get activeOptionId() {
            return activeOptionId;
        },
        scrollToSection,
        onScroll,
        onSearchKeydown,
    };
}
