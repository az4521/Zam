import {
    EventTimeline,
    RoomEvent,
    THREAD_RELATION_TYPE,
    TimelineWindow,
    type EventTimelineSet,
    type IEvent,
    type MatrixClient,
    type MatrixEvent,
    type Room,
} from "matrix-js-sdk";
import {
    contextEventsNewestFirst,
    type RawContext,
} from "$lib/utils/contextPage";

/**
 * Put a `/context` response into `set` as one timeline, so that a
 * TimelineWindow on the set finds `eventId` there and sends no request of its
 * own (the SDK's asks for the target alone). Handles the events the way the
 * SDK handles a `/messages` page: thread replies stay out.
 *
 * Returns the thread roots among the messages, for the caller to start their
 * threads, or null when the target is not a message of the main timeline (a
 * thread reply, or a reaction to an unknown message).
 */
export function fillContextTimeline(
    client: MatrixClient,
    room: Room,
    set: EventTimelineSet,
    eventId: string,
    res: RawContext<Partial<IEvent>>,
): MatrixEvent[] | null {
    const mapper = client.getEventMapper();
    const timeline = set.addTimeline();
    timeline.initialiseState((res.state ?? []).map((e) => mapper(e)));
    timeline.setPaginationToken(res.end ?? null, EventTimeline.FORWARDS);
    const [main, , unknownRelations] = room.partitionThreadedEvents(
        contextEventsNewestFirst(res).map((e) => mapper(e)),
    );
    set.addEventsToTimeline(main, true, false, timeline, res.start ?? null);
    client.processAggregatedTimelineEvents(room, main);
    for (const relation of unknownRelations)
        room.relations.aggregateChildEvent(relation);
    if (!set.getTimelineForEvent(eventId)) return null;
    return main.filter((e) =>
        e.getServerAggregatedRelation(THREAD_RELATION_TYPE.name),
    );
}

/**
 * A TimelineWindow on a set the room does not know. Its constructor adds a
 * `Room.timeline` listener and never removes it, which kept every window ever
 * built in memory for as long as its room. The listener only follows events
 * removed from the room's own sets, so a window on a private set does without.
 */
export function createDetachedWindow(
    client: MatrixClient,
    room: Room,
    set: EventTimelineSet,
): TimelineWindow {
    const before = new Set(room.listeners(RoomEvent.Timeline));
    const window = new TimelineWindow(client, set);
    for (const listener of room.listeners(RoomEvent.Timeline))
        if (!before.has(listener))
            room.off(RoomEvent.Timeline, listener as () => void);
    return window;
}
