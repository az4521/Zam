/** A `/context` response, as the server sent it. */
export interface RawContext<E> {
    /** Token for messages older than `events_before`. */
    start?: string;
    /** Token for messages newer than `events_after`. */
    end?: string;
    event?: E;
    /** Newest first. */
    events_before?: E[];
    /** Oldest first. */
    events_after?: E[];
    state?: E[];
}

/** A `/context` response's messages as one list, newest first, each id once. */
export function contextEventsNewestFirst<E extends { event_id?: unknown }>(
    res: RawContext<E>,
): E[] {
    const seen = new Set<string>();
    return [
        // Not toReversed(): iOS 15 lacks it.
        ...[...(res.events_after ?? [])].reverse(),
        ...(res.event ? [res.event] : []),
        ...(res.events_before ?? []),
    ].filter(({ event_id }) => {
        if (typeof event_id !== "string" || seen.has(event_id)) return false;
        seen.add(event_id);
        return true;
    });
}
