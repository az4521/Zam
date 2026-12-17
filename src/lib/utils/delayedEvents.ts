// Delayed events (MSC4140, stable in spec v1.20): the SDK-free parts. Which
// API a homeserver speaks (stable `/delayed_event` or the MSC4140 unstable
// prefix matrix-js-sdk 45 still uses), how the stable capability reads, and
// how the stable GET response maps to our list item.
import type { DelayedEventItem } from "$lib/utils/scheduledMessages";

/** Which delayed-events API to call: the stable spec one, the MSC4140 unstable
 *  prefix, or null when the homeserver offers neither. */
export type DelayedEventsMode = "stable" | "unstable" | null;

type Caps = Record<string, Record<string, unknown>>;

function positiveNumber(v: unknown): v is number {
    return typeof v === "number" && Number.isFinite(v) && v > 0;
}

/**
 * Pick the delayed-events API from `/versions` unstable_features and
 * `/capabilities`. A stable `m.delayed_events` capability with a zero limit
 * means the server has disabled delayed events, so it is null even if an
 * unstable flag is also set. A malformed stable capability is ignored.
 */
export function pickDelayedEventsMode(
    unstableFeatures: Record<string, boolean> | undefined,
    caps: Caps,
): DelayedEventsMode {
    const stable = caps["m.delayed_events"];
    if (
        stable &&
        typeof stable.max_delay_ms === "number" &&
        typeof stable.max_scheduled === "number"
    ) {
        return positiveNumber(stable.max_delay_ms) &&
            positiveNumber(stable.max_scheduled)
            ? "stable"
            : null;
    }
    if (
        unstableFeatures?.["org.matrix.msc4140"] === true ||
        caps["org.matrix.msc4140.delayed_events"]?.enabled === true
    ) {
        return "unstable";
    }
    return null;
}

/** The server's maximum delay in ms from the stable capability, if advertised. */
export function maxDelayFromCaps(caps: Caps): number | undefined {
    const max = caps["m.delayed_events"]?.max_delay_ms;
    return positiveNumber(max) ? max : undefined;
}

/**
 * Map a stable `GET /_matrix/client/v1/delayed_events/{delayId}` body to a
 * list item. Null for a finalised event (sent, cancelled or failed) or a body
 * missing required fields.
 */
export function stableDelayedItem(json: unknown): DelayedEventItem | null {
    if (!json || typeof json !== "object") return null;
    const r = json as Record<string, unknown>;
    if (r.finalised !== undefined) return null;
    if (
        typeof r.delay_id !== "string" ||
        typeof r.room_id !== "string" ||
        typeof r.type !== "string" ||
        typeof r.delay_ms !== "number" ||
        typeof r.delayed_since_ts !== "number" ||
        !r.content ||
        typeof r.content !== "object"
    ) {
        return null;
    }
    return {
        delayId: r.delay_id,
        roomId: r.room_id,
        type: r.type,
        content: r.content as Record<string, unknown>,
        stateKey: typeof r.state_key === "string" ? r.state_key : undefined,
        delay: r.delay_ms,
        runningSince: r.delayed_since_ts,
    };
}

/** Whether a request failed because the delay is longer than the server allows. */
export function isDelayTooLarge(err: unknown): boolean {
    if (!err || typeof err !== "object") return false;
    const code = (err as { errcode?: unknown }).errcode;
    return code === "M_DELAY_TOO_LARGE" || code === "M_MAX_DELAY_EXCEEDED";
}
