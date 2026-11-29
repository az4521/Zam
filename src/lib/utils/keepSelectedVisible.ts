/**
 * Svelte action for a scrollable suggestion list: keeps the child at
 * `selectedIdx` inside the visible area when the keyboard moves the selection.
 * Adjusts only the list's own scrollTop (scrollIntoView would also scroll the
 * page or the timeline behind it).
 */
export function keepSelectedVisible(node: HTMLElement, selectedIdx: number) {
    function reveal(idx: number) {
        const item = node.children[idx] as HTMLElement | undefined;
        if (!item) return;
        const top = item.offsetTop;
        const bottom = top + item.offsetHeight;
        if (top < node.scrollTop) node.scrollTop = top;
        else if (bottom > node.scrollTop + node.clientHeight)
            node.scrollTop = bottom - node.clientHeight;
    }
    reveal(selectedIdx);
    return {
        update(idx: number) {
            reveal(idx);
        },
    };
}
