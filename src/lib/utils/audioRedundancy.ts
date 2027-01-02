// When the mic is sent with RED (a copy of the previous Opus frame in every
// packet, about double the audio bitrate). It is a waste on a clean link, so
// it comes on only while the far end reports loss. Encrypted calls can also
// turn it off once the link is quiet again, since they switch redundancy
// inside the packet without republishing. Unencrypted calls cannot: changing
// RED republishes the mic and briefly cuts the other end's audio, so those
// stay on once they have come on. The thresholds have a wide gap and a
// minimum on-time either way.

/** Mean loss over the last ON_SAMPLES samples that turns RED on, provided
 *  at least two of them show some loss: one bad report is not a lossy link. */
export const RED_ON_LOSS = 0.02;
export const RED_ON_SOME_LOSS = 0.01;
export const RED_ON_SAMPLES = 3;
/** Every one of the last OFF_SAMPLES samples must be under this to turn off. */
export const RED_OFF_LOSS = 0.005;
export const RED_OFF_SAMPLES = 10;
/** Mean loss over the last ON_SAMPLES samples above which two earlier frames
 *  are sent instead of one (encrypted calls). */
export const RED_HIGH_LOSS = 0.08;
/** RED stays on at least this long after it came on. */
export const RED_MIN_ON_MS = 60_000;

export class RedundancyController {
    private samples: number[] = [];
    private onSince = 0;
    on = false;

    /** `holdOn` keeps redundancy on after it first comes on. Unencrypted
     *  calls need it because switching RED off republishes the mic, which
     *  drops the other end's audio; encrypted calls switch for free and
     *  leave it off. */
    constructor(private readonly holdOn = false) {}

    /** Take back a change `push` returned that could not be carried out, so
     *  the next sample reaches the same decision again. */
    undo(change: boolean): void {
        this.on = !change;
    }

    /** How many earlier frames to carry per packet: 0 while off, 1 on a
     *  lossy link, 2 on a very lossy one. */
    depth(): 0 | 1 | 2 {
        if (!this.on) return 0;
        const recent = this.samples.slice(-RED_ON_SAMPLES);
        const mean = recent.reduce((a, b) => a + b, 0) / (recent.length || 1);
        return mean >= RED_HIGH_LOSS ? 2 : 1;
    }

    /**
     * Feed one outgoing-loss sample (a 0..1 fraction, null when the stats
     * had none yet). Returns the new state when it changed, else null.
     */
    push(loss: number | null, now: number): boolean | null {
        if (loss === null || !Number.isFinite(loss)) return null;
        this.samples.push(loss);
        if (this.samples.length > RED_OFF_SAMPLES) this.samples.shift();
        if (!this.on) {
            const recent = this.samples.slice(-RED_ON_SAMPLES);
            if (recent.length < RED_ON_SAMPLES) return null;
            const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
            if (mean < RED_ON_LOSS) return null;
            if (recent.filter((s) => s >= RED_ON_SOME_LOSS).length < 2)
                return null;
            this.on = true;
            this.onSince = now;
            return true;
        }
        if (this.holdOn) return null;
        if (now - this.onSince < RED_MIN_ON_MS) return null;
        if (this.samples.length < RED_OFF_SAMPLES) return null;
        if (this.samples.some((s) => s >= RED_OFF_LOSS)) return null;
        this.on = false;
        return false;
    }
}

/** Round trip above its recent lowest that means the copies fill a queue on
 *  the way out (as UPLINK_QUEUE_MS in uplinkTracker). */
export const CONGESTION_RISE_MS = 150;
/** Below this the queue is gone. */
export const CONGESTION_CALM_MS = 75;
/** How long a round trip counts for the lowest. */
export const CONGESTION_FLOOR_MS = 120_000;
/** How long the link must be calm before a copy is allowed again. */
export const CONGESTION_HOLD_MS = 30_000;
export const CONGESTION_HOLD_MAX_MS = 240_000;

/**
 * How many copies the uplink has room for. Loss asks for copies, but on a
 * full uplink they only make the queue longer, and everyone hears us later.
 * The cap falls by one with every sample that shows a queue and rises by one
 * once the link has been calm for a while. That wait doubles each time the
 * queue comes back soon after a rise.
 */
export class CongestionCap {
    private cap: 0 | 1 | 2 = 2;
    private route: string | null = null;
    private roundTrips: { ms: number; at: number }[] = [];
    private hold = CONGESTION_HOLD_MS;
    private calmSince: number | null = null;
    private raisedAt: number | null = null;

    /**
     * Feed one publisher round trip (null when the stats had none) and the
     * network it was measured on (callStats localRouteKey). Returns how many
     * copies may be sent.
     */
    sample(rttMs: number | null, route: string | null, now: number): 0 | 1 | 2 {
        if (route !== null && route !== this.route) {
            this.route = route;
            this.roundTrips = [];
            this.cap = 2;
            this.hold = CONGESTION_HOLD_MS;
            this.calmSince = null;
            this.raisedAt = null;
        }
        if (rttMs === null || !Number.isFinite(rttMs) || rttMs <= 0)
            return this.cap;
        while (
            this.roundTrips.length &&
            now - this.roundTrips[0].at > CONGESTION_FLOOR_MS
        )
            this.roundTrips.shift();
        this.roundTrips.push({ ms: rttMs, at: now });
        let lowest = rttMs;
        for (const r of this.roundTrips) lowest = Math.min(lowest, r.ms);
        const rise = rttMs - lowest;
        if (rise >= CONGESTION_RISE_MS) {
            this.calmSince = null;
            if (this.raisedAt !== null && now - this.raisedAt <= this.hold)
                this.hold = Math.min(this.hold * 2, CONGESTION_HOLD_MAX_MS);
            // One relapse counts once, however many samples it lasts.
            this.raisedAt = null;
            if (this.cap > 0) this.cap = this.cap === 2 ? 1 : 0;
        } else if (rise < CONGESTION_CALM_MS) {
            this.calmSince ??= now;
            if (this.cap < 2 && now - this.calmSince >= this.hold) {
                this.cap = this.cap === 0 ? 1 : 2;
                this.calmSince = now;
                this.raisedAt = now;
            }
        } else {
            this.calmSince = null;
        }
        return this.cap;
    }
}
