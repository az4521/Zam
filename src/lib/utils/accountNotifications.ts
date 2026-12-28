// Which of an inactive account's server notifications (GET /notifications) are
// new enough to show. Pure: the polling, decryption and posting live in
// $lib/inactiveAccountNotifier.ts.

/** One entry of the `/notifications` response, as untrusted JSON. */
export interface ServerNotification {
    actions?: unknown[];
    event?: {
        event_id?: unknown;
        type?: unknown;
        sender?: unknown;
        content?: unknown;
        room_id?: unknown;
        origin_server_ts?: unknown;
    };
    read?: unknown;
    room_id?: unknown;
    ts?: unknown;
}

export interface PickedNotifications {
    /** Unread notifications to show, oldest first. */
    fresh: ServerNotification[];
    /** The newest `ts` seen so far: the next poll's cursor. */
    cursor: number;
}

/**
 * The notifications newer than `cursor` that are unread and not already shown.
 * With no cursor yet (the first poll for an account) nothing is fresh: the
 * cursor is only set, so opening the app never replays a backlog. At most
 * `max` are returned, the newest ones, since a burst after a long gap is
 * better summarised by its latest messages than flooded.
 */
export function pickNewNotifications(
    list: readonly ServerNotification[],
    cursor: number | null,
    alreadyShown: (eventId: string) => boolean,
    max = 5,
): PickedNotifications {
    let newest = cursor ?? 0;
    for (const n of list) {
        if (typeof n.ts === "number" && n.ts > newest) newest = n.ts;
    }
    if (cursor === null) return { fresh: [], cursor: newest };
    const fresh = list
        .filter((n) => {
            const id = n.event?.event_id;
            return (
                typeof n.ts === "number" &&
                n.ts > cursor &&
                n.read !== true &&
                typeof n.room_id === "string" &&
                typeof id === "string" &&
                !alreadyShown(id)
            );
        })
        .sort((a, b) => (a.ts as number) - (b.ts as number))
        .slice(-max);
    return { fresh, cursor: newest };
}

/** A message a push gateway told this device about. */
export interface PushedEvent {
    roomId: string;
    eventId: string;
    /** The account's push tag, or its user id from an old pusher. */
    account: string;
    loud: boolean;
}

/**
 * The event a gateway's push names, or null for anything else (a badge
 * refresh, or one that does not say whose it is). Reads the account from the
 * places unwrapPushPayload in static/sw.js does.
 */
export function parsePushedEvent(raw: string): PushedEvent | null {
    const isObject = (v: unknown): v is Record<string, unknown> =>
        typeof v === "object" && v !== null && !Array.isArray(v);
    let json: unknown;
    try {
        json = JSON.parse(raw);
    } catch {
        return null;
    }
    if (!isObject(json)) return null;
    const n = isObject(json.notification) ? json.notification : json;
    const devices = (Array.isArray(n.devices) ? n.devices : []).filter(
        isObject,
    );
    const account = [
        n,
        json,
        ...devices.map((d) => isObject(d.data) && d.data.default_payload),
    ]
        .filter(isObject)
        .flatMap((o) => [o.zam_tag, o.zam_account])
        .find((v): v is string => typeof v === "string" && v !== "");
    if (
        !account ||
        typeof n.room_id !== "string" ||
        !n.room_id ||
        typeof n.event_id !== "string" ||
        !n.event_id
    )
        return null;
    return {
        roomId: n.room_id,
        eventId: n.event_id,
        account,
        // "event_id_only" pushes carry no tweaks. Servers send "low" for a
        // message without a sound.
        loud: n.prio !== "low",
    };
}

/** Whether the push actions ask for a sound (the "loud" tier). */
export function isLoudNotification(actions: unknown): boolean {
    return (
        Array.isArray(actions) &&
        actions.some(
            (a) =>
                !!a &&
                typeof a === "object" &&
                (a as { set_tweak?: unknown }).set_tweak === "sound",
        )
    );
}
