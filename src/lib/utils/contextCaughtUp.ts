interface Shown {
    getId(): string | undefined;
    getSender(): string | undefined;
    getTs(): number;
}

/**
 * Whether a context window already shows everything other people have said:
 * the live timeline holds nothing of theirs that is newer than the window's
 * last row. Such a window has no history the user's own send would take them
 * away from, and staying in it hides what they send.
 */
export function contextCaughtUp(
    window: readonly Shown[],
    live: readonly Shown[],
    ownUserId: string | null,
): boolean {
    const last = window[window.length - 1];
    if (!last) return true;
    const ids = new Set(window.map((e) => e.getId()));
    return live.every(
        (e) =>
            e.getSender() === ownUserId ||
            ids.has(e.getId()) ||
            e.getTs() <= last.getTs(),
    );
}
