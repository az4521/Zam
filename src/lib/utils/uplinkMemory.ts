/**
 * The last settled reading of the upload (utils/uplinkTracker), kept after the
 * video that produced it stops, so the next camera or share starts at a rate
 * the link carries (utils/callStartHint). In memory only: an upload measured
 * on another network or an hour ago says nothing about this one.
 */

/** How long a reading stays useful. */
export const UPLINK_MEMORY_MS = 600_000;
/** How long readings must run before one is kept. Until then WebRTC's
 *  estimate mostly repeats the rate it was started at, and a camera switched
 *  off and on quickly would start lower each time. */
export const UPLINK_SETTLE_MS = 10_000;
/** A longer pause between readings starts the settling again. */
export const UPLINK_GAP_MS = 3_000;

export class UplinkMemory {
    private kept: { bps: number; at: number } | null = null;
    private run: { since: number; last: number } | null = null;
    private route: string | null = null;

    /** Feed one reading (bits/sec) and the route it was taken on
     *  (callStats localRouteKey), null where either is unknown. */
    note(bps: number | null, route: string | null, now: number): void {
        if (bps === null) return;
        if (route !== null && route !== this.route) {
            if (this.route !== null) this.clear();
            this.route = route;
        }
        if (!this.run || now - this.run.last > UPLINK_GAP_MS)
            this.run = { since: now, last: now };
        this.run.last = now;
        if (now - this.run.since >= UPLINK_SETTLE_MS)
            this.kept = { bps, at: now };
    }

    /** The kept reading, or null when it is too old or from another route. */
    recall(route: string | null, now: number): number | null {
        if (!this.kept || now - this.kept.at > UPLINK_MEMORY_MS) return null;
        if (route !== null && this.route !== null && route !== this.route)
            return null;
        return this.kept.bps;
    }

    /** Forget everything (the network changed). */
    clear(): void {
        this.kept = null;
        this.run = null;
        this.route = null;
    }
}
