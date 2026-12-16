// Pure helpers for mention badge counts. A room's mention count is the larger of
// the server's highlight count (unencrypted rooms only) and the locally detected
// loud notifications (the only source for encrypted rooms, where the server
// cannot count mentions). Kept free of SDK imports so it is unit-testable.

/** Mentions for one room: max of the server highlight count and local loud count. */
export function mentionCount(
    serverHighlight: number,
    localLoud: number,
): number {
    return Math.max(serverHighlight || 0, localLoud || 0, 0);
}

/** Sum of per-room mention counts (e.g. over the rooms a space covers). */
export function sumMentionCounts(counts: Iterable<number>): number {
    let total = 0;
    for (const n of counts) total += n > 0 ? n : 0;
    return total;
}

/** Badge label: the exact number up to 99, then "99+". */
export function formatMentionBadge(n: number): string {
    return n > 99 ? "99+" : String(n);
}
