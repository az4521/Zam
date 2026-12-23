/**
 * Lattice's way of saying who watches whose screen share, so its users and
 * ours count in each other's viewer lists. Lattice (an Element Call fork)
 * sends an Olm-encrypted to-device message to every device in the call,
 * carrying the sender's whole state each time. Zam clients tell each other
 * over the call itself (utils/shareWatchers); this is only for the others.
 *
 * Written from the message format. No Matrix SDK or LiveKit import, so it is
 * testable.
 */

/** The to-device type. Only honoured when it arrived encrypted. */
export const LATTICE_WATCHING_TYPE = "io.intercom.watching";
const VERSION = 1;
/** The most shares one message names; Lattice reads no more either. */
const MAX_ENTRIES = 32;
const MAX_SHARE_NUMBER = 16;
const MAX_ID_LENGTH = 255;

/** A change of what we watch is sent this long after it. */
export const LATTICE_CHANGE_DELAY_MS = 250;
/** Newcomers are told together after this long. It must stay well under the
 *  10 s after which Lattice counts a silent device as watching everything,
 *  and gives Zam clients time to announce themselves over the call. */
export const LATTICE_NEWCOMER_DELAY_MS = 1000;
/** How long the state of a device that is not in the call is kept: it may
 *  arrive before the membership does, or the membership may only blip. */
export const LATTICE_ABSENT_MS = 30_000;
const MAX_ABSENT = 64;

export interface CallDevice {
    userId: string;
    deviceId: string;
}

/** The call identity of a device, "@user:server:DEVICE". */
export function deviceIdentity({ userId, deviceId }: CallDevice): string {
    return `${userId}:${deviceId}`;
}

/** A device whose share we watch, with the numbers of its shares. A device
 *  sending one share has share 1. */
export interface WatchedDevice extends CallDevice {
    shares: readonly number[];
}

export interface LatticeWatchingContent {
    v: number;
    room_id: string;
    device_id: string;
    /** The devices whose first share is watched (Lattice versions that know
     *  one share per device). */
    watching: { user_id: string; device_id: string }[];
    shares: { user_id: string; device_id: string; share: number }[];
}

export function encodeLatticeWatching(
    roomId: string,
    ownDeviceId: string,
    watched: readonly WatchedDevice[],
): LatticeWatchingContent {
    const sorted = [...watched].sort((a, b) =>
        deviceIdentity(a) < deviceIdentity(b) ? -1 : 1,
    );
    return {
        v: VERSION,
        room_id: roomId,
        device_id: ownDeviceId,
        watching: sorted.slice(0, MAX_ENTRIES).map((d) => ({
            user_id: d.userId,
            device_id: d.deviceId,
        })),
        shares: sorted
            .flatMap((d) =>
                [...new Set(d.shares)]
                    .sort((a, b) => a - b)
                    .map((share) => ({
                        user_id: d.userId,
                        device_id: d.deviceId,
                        share,
                    })),
            )
            .slice(0, MAX_ENTRIES),
    };
}

/** The number of a screen share, from its LiveKit track name: Lattice names
 *  a further share "screen:2"; anything else is a device's first. */
export function shareNumberOfTrack(trackName: string | undefined): number {
    const match = /^screen:([1-9]\d?)$/.exec(trackName ?? "");
    return match ? Number(match[1]) : 1;
}

function isId(value: unknown): value is string {
    return (
        typeof value === "string" &&
        value.length > 0 &&
        value.length <= MAX_ID_LENGTH
    );
}

function entryIdentity(entry: unknown, numbered: boolean): string | null {
    if (typeof entry !== "object" || entry === null) return null;
    const e = entry as Record<string, unknown>;
    if (!isId(e.user_id) || !e.user_id.startsWith("@") || !isId(e.device_id))
        return null;
    if (numbered) {
        const n = e.share;
        if (typeof n !== "number" || !Number.isInteger(n)) return null;
        if (n < 1 || n > MAX_SHARE_NUMBER) return null;
    }
    return deviceIdentity({ userId: e.user_id, deviceId: e.device_id });
}

/**
 * What a received message says: the sending device and the identities whose
 * share it watches. Null when it is not a message for `roomId`'s call that we
 * understand. Who sent it is the caller's to check; bad entries are skipped.
 */
export function decodeLatticeWatching(
    content: unknown,
    roomId: string,
): { deviceId: string; watching: string[] } | null {
    if (typeof content !== "object" || content === null) return null;
    const c = content as Record<string, unknown>;
    if (c.v !== VERSION || c.room_id !== roomId || !isId(c.device_id))
        return null;
    if (!Array.isArray(c.watching)) return null;
    // `shares` names every share; without it, `watching` is all there is.
    const numbered = Array.isArray(c.shares);
    const entries = (numbered ? c.shares : c.watching) as unknown[];
    const watching = new Set<string>();
    for (const entry of entries.slice(0, MAX_ENTRIES)) {
        const identity = entryIdentity(entry, numbered);
        if (identity) watching.add(identity);
    }
    return { deviceId: c.device_id, watching: [...watching].sort() };
}

/** What the devices of one call last said they watch. */
export class LatticeWatchers {
    private states = new Map<
        string,
        { watching: string[]; absentSince: number | null }
    >();
    private present = new Set<string>();

    constructor(private readonly now: () => number = Date.now) {}

    /** The identities in the call now. */
    setPresent(identities: Iterable<string>): void {
        // First, so nobody returns to a state that already ran out.
        this.prune();
        this.present = new Set(identities);
        for (const [identity, state] of this.states) {
            if (this.present.has(identity)) state.absentSince = null;
            else state.absentSince ??= this.now();
        }
    }

    receive(identity: string, watching: string[]): void {
        this.states.delete(identity);
        this.states.set(identity, {
            watching,
            absentSince: this.present.has(identity) ? null : this.now(),
        });
        this.prune();
    }

    /** What `identity` watches; undefined when it is not in the call or has
     *  said nothing. */
    watchedBy(identity: string): string[] | undefined {
        if (!this.present.has(identity)) return undefined;
        return this.states.get(identity)?.watching;
    }

    private prune(): void {
        const absent: string[] = [];
        for (const [identity, { absentSince }] of this.states) {
            if (absentSince === null) continue;
            if (this.now() - absentSince >= LATTICE_ABSENT_MS)
                this.states.delete(identity);
            else absent.push(identity);
        }
        for (const identity of absent.slice(
            0,
            Math.max(0, absent.length - MAX_ABSENT),
        ))
            this.states.delete(identity);
    }
}

export interface LatticeAnnouncerDeps {
    /** Whether our own membership is in the call yet. */
    joined: () => boolean;
    /** Every other device in the call. */
    members: () => CallDevice[];
    /** Whether a device already hears this from us over the call. */
    knowsZam: (device: CallDevice) => boolean;
    content: () => LatticeWatchingContent;
    send: (to: CallDevice[], content: LatticeWatchingContent) => void;
}

/** Decides when to tell whom what we watch: everyone when it changes, and a
 *  newcomer once. */
export class LatticeAnnouncer {
    private told = new Set<string>();
    private lastSent: string | null = null;
    private timer: ReturnType<typeof setTimeout> | null = null;
    private dueAt = Infinity;

    constructor(private readonly deps: LatticeAnnouncerDeps) {}

    /** Call whenever the members or what we watch may have changed. */
    update(): void {
        if (!this.deps.joined()) return;
        const ids = new Set(this.deps.members().map(deviceIdentity));
        for (const id of this.told) if (!ids.has(id)) this.told.delete(id);
        if (this.changed(JSON.stringify(this.deps.content())))
            this.schedule(LATTICE_CHANGE_DELAY_MS);
        else if ([...ids].some((id) => !this.told.has(id)))
            this.schedule(LATTICE_NEWCOMER_DELAY_MS);
    }

    stop(): void {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
        this.dueAt = Infinity;
    }

    private changed(key: string): boolean {
        return this.lastSent !== null && this.lastSent !== key;
    }

    private schedule(ms: number): void {
        const at = Date.now() + ms;
        if (this.timer && this.dueAt <= at) return;
        this.stop();
        this.dueAt = at;
        this.timer = setTimeout(() => this.flush(), ms);
    }

    private flush(): void {
        this.stop();
        if (!this.deps.joined()) return;
        const content = this.deps.content();
        const key = JSON.stringify(content);
        const everyone = this.changed(key);
        const members = this.deps.members();
        const to = members.filter(
            (d) =>
                (everyone || !this.told.has(deviceIdentity(d))) &&
                !this.deps.knowsZam(d),
        );
        this.lastSent = key;
        for (const d of members) this.told.add(deviceIdentity(d));
        if (to.length > 0) this.deps.send(to, content);
    }
}
