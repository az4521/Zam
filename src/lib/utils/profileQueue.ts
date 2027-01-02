/**
 * Waiting line for profile requests. An opened profile card goes before
 * everything else, and member list rows go last.
 */

/** Most urgent first. */
const LANES = ["card", "normal", "row"] as const;
export type ProfileLane = (typeof LANES)[number];

/** The more urgent of two lanes. */
export function higherLane(a: ProfileLane, b: ProfileLane): ProfileLane {
    return LANES.indexOf(a) <= LANES.indexOf(b) ? a : b;
}

export interface ProfileQueue {
    readonly size: number;
    has(id: string): boolean;
    /** Queue `id`, or move a waiting one up. Never moves it down. */
    add(id: string, lane: ProfileLane): void;
    /** The lane `next` would serve, or undefined when nothing waits. */
    nextLane(): ProfileLane | undefined;
    /** Take the oldest id of the most urgent lane. */
    next(): string | undefined;
    /** Drop the waiting rows that are not in `ids`. */
    keepRows(ids: ReadonlySet<string>): void;
    clear(): void;
}

export function createProfileQueue(): ProfileQueue {
    // A Set keeps insertion order, so its first id waited longest.
    const lanes: Record<ProfileLane, Set<string>> = {
        card: new Set(),
        normal: new Set(),
        row: new Set(),
    };
    const laneOf = (id: string) => LANES.find((lane) => lanes[lane].has(id));
    const nextLane = () => LANES.find((lane) => lanes[lane].size > 0);

    return {
        get size() {
            return lanes.card.size + lanes.normal.size + lanes.row.size;
        },
        has: (id) => laneOf(id) !== undefined,
        add(id, lane) {
            const current = laneOf(id);
            if (current) {
                if (higherLane(current, lane) === current) return;
                lanes[current].delete(id);
            }
            lanes[lane].add(id);
        },
        nextLane,
        next() {
            const lane = nextLane();
            if (!lane) return undefined;
            const [id] = lanes[lane];
            lanes[lane].delete(id);
            return id;
        },
        keepRows(ids) {
            for (const id of lanes.row) if (!ids.has(id)) lanes.row.delete(id);
        },
        clear() {
            for (const lane of LANES) lanes[lane].clear();
        },
    };
}
