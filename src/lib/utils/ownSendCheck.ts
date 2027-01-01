export interface OwnSendView {
    /** The window the view shows instead of the live timeline, if any. */
    context: "read" | "jump" | null;
    /** The view holds the Room object the event was added to. */
    roomCurrent: boolean;
    inList: boolean;
    rowMounted: boolean;
    atBottom: boolean;
}

/**
 * The sync log line for a message of our own that is not on screen, or null
 * when it is. No ids or content: the log gets pasted into bug reports.
 */
export function ownSendProblem(view: OwnSendView): string | null {
    if (view.roomCurrent && view.inList && view.rowMounted) return null;
    const yes = (v: boolean) => (v ? "yes" : "no");
    return (
        `own send not on screen: context=${view.context ?? "no"} ` +
        `room=${view.roomCurrent ? "current" : "stale"} ` +
        `list=${yes(view.inList)} row=${yes(view.rowMounted)} ` +
        `bottom=${yes(view.atBottom)}`
    );
}
