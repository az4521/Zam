/**
 * Request parameters for a widget's read of an event's relations (MSC3869).
 */

/**
 * Without a limit, servers answer 5 to 30 events a page. 100 is the most that
 * tuwunel and continuwuity give.
 */
export const DEFAULT_RELATIONS_LIMIT = 100;

/** A missing or zero limit means the default; any other value is the widget's choice. */
export function relationsLimit(limit: number | undefined): number {
    return limit || DEFAULT_RELATIONS_LIMIT;
}

/**
 * Event type to send to the server: never in an encrypted room, where the server
 * sees only `m.room.encrypted`, and never without a relation type, which the
 * endpoint needs in front of it.
 */
export function relationsServerType(
    eventType: string | undefined,
    relationType: string | undefined,
    encrypted: boolean,
): string | null {
    if (!eventType || !relationType || encrypted) return null;
    return eventType;
}
