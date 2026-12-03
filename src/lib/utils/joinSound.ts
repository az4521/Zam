// Custom join sounds: a user picks one of their own soundboard sounds. When
// they join a call, they send it as an ordinary soundboard play, and everyone
// else hears that play in place of the built-in peer-join blip. The choice is
// kept in the user's own sound pack (account data, so every device of theirs
// uses it). Pure, so unit-testable.

import {
    soundsFromContent,
    soundNameFromText,
    type Sound,
    type SoundPackContent,
} from "./soundboard";

/** Key in the user's own pack content naming the chosen sound's shortcode.
 *  A Zam extra beside `pack`/`sounds`, which withSound/withoutSound keep. */
export const JOIN_SOUND_CHOICE_KEY = "moe.crafty.join_sound";
/** At most this many custom join sounds play within one window; more
 *  joiners resolved in that window get the plain blip. */
export const MAX_JOIN_SOUNDS_AT_ONCE = 3;
/** The window MAX_JOIN_SOUNDS_AT_ONCE is counted over. */
export const JOIN_SOUND_WINDOW_MS = 2000;
/** A joiner's blip plays this long after their LiveKit participant connects
 *  (their join sound, if any, is sent right after that). */
export const JOIN_BLIP_CONNECT_MS = 750;
/** A joiner's blip plays this long after their membership appears, at the
 *  latest. */
export const JOIN_BLIP_TIMEOUT_MS = 4000;

/** The shortcode the user chose, or null for the default sound. */
export function chosenJoinSoundName(
    content: SoundPackContent | undefined | null,
): string | null {
    const raw = content?.[JOIN_SOUND_CHOICE_KEY];
    return typeof raw === "string" && raw !== "" ? raw : null;
}

/** The chosen sound, or null when none is chosen or it is no longer in the
 *  pack (a removed sound falls back to the default). */
export function chosenJoinSound(
    content: SoundPackContent | undefined | null,
): Sound | null {
    const name = chosenJoinSoundName(content);
    if (name === null) return null;
    return soundsFromContent(content).find((s) => s.name === name) ?? null;
}

/** Content with the join sound set to `name`, or cleared for null. Every
 *  other key is kept. */
export function withJoinSoundChoice(
    content: SoundPackContent | undefined | null,
    name: string | null,
): SoundPackContent {
    const next: SoundPackContent = { ...(content ?? {}) };
    if (name === null) delete next[JOIN_SOUND_CHOICE_KEY];
    else next[JOIN_SOUND_CHOICE_KEY] = name;
    return next;
}

/** One device in the call roster, "userId:deviceId" as `id`. */
export interface RosterEntry {
    id: string;
    userId: string;
}

export interface JoinBlipClock {
    now(): number;
    setTimer(run: () => void, ms: number): unknown;
    clearTimer(handle: unknown): void;
}

export interface JoinBlipOptions {
    clock: JoinBlipClock;
    /** Plays the default peer-join blip for `userId`. */
    onBlip: (userId: string) => void;
    max?: number;
    windowMs?: number;
    connectMs?: number;
    timeoutMs?: number;
}

/** What to do with an incoming soundboard play from a pending joiner. */
export interface JoinPlayVerdict {
    /** Play the clip as a normal soundboard play. */
    play: boolean;
    /** Play the default blip instead. */
    blip: boolean;
}

interface PendingJoin {
    joinedAt: number;
    timer: unknown;
    connected: boolean;
}

/**
 * Peer-join blips that wait for a joiner's join sound. A joiner's membership
 * appears, then their LiveKit participant connects, and their join sound (a
 * soundboard play) follows. A blip is played unless that play shows up first,
 * which then replaces it. Timers come from `clock`, so tests drive them.
 */
export class PendingJoinBlips {
    private readonly pending = new Map<string, PendingJoin>();
    private readonly connectedAt = new Map<string, number>();
    private playedAt: number[] = [];
    private readonly max: number;
    private readonly windowMs: number;
    private readonly connectMs: number;
    private readonly timeoutMs: number;

    constructor(private readonly opts: JoinBlipOptions) {
        this.max = opts.max ?? MAX_JOIN_SOUNDS_AT_ONCE;
        this.windowMs = opts.windowMs ?? JOIN_SOUND_WINDOW_MS;
        this.connectMs = opts.connectMs ?? JOIN_BLIP_CONNECT_MS;
        this.timeoutMs = opts.timeoutMs ?? JOIN_BLIP_TIMEOUT_MS;
    }

    /** Whether a blip for `userId` is still waiting. */
    isPending(userId: string): boolean {
        return this.pending.has(userId);
    }

    /** A user's first device appeared in the call. Later devices of a user
     *  already waiting change nothing. */
    joined(userId: string): void {
        if (this.pending.has(userId)) return;
        const now = this.opts.clock.now();
        const connected = this.connectedAt.get(userId);
        // Already connected before the membership showed up: the short wait
        // runs from that connect, but never past the timeout from now.
        const delay =
            connected === undefined
                ? this.timeoutMs
                : Math.min(
                      this.timeoutMs,
                      Math.max(0, connected + this.connectMs - now),
                  );
        this.pending.set(userId, {
            joinedAt: now,
            timer: this.opts.clock.setTimer(() => this.fire(userId), delay),
            connected: connected !== undefined,
        });
    }

    /** A joiner's LiveKit participant connected. Starts the short wait for
     *  their join sound, unless the timeout comes first. */
    connected(userId: string): void {
        const now = this.opts.clock.now();
        if (!this.connectedAt.has(userId)) this.connectedAt.set(userId, now);
        const entry = this.pending.get(userId);
        if (!entry || entry.connected) return;
        entry.connected = true;
        // Due at the earlier of 750 ms after this connect and the timeout
        // measured from the membership.
        const due = Math.min(
            now + this.connectMs,
            entry.joinedAt + this.timeoutMs,
        );
        this.opts.clock.clearTimer(entry.timer);
        entry.timer = this.opts.clock.setTimer(
            () => this.fire(userId),
            Math.max(0, due - now),
        );
    }

    /** A user left the call before their blip resolved: drop it silently. */
    left(userId: string): void {
        this.connectedAt.delete(userId);
        this.drop(userId);
    }

    /**
     * A soundboard play from `userId` arrived. While their blip waits, the
     * play is their join sound: the blip is cancelled. `custom` is whether
     * join sounds are heard here, `blip` whether the default blip may play.
     */
    play(userId: string, custom: boolean, blip: boolean): JoinPlayVerdict {
        if (!this.drop(userId)) return { play: true, blip: false };
        if (!custom) return { play: false, blip };
        const now = this.opts.clock.now();
        this.playedAt = this.playedAt.filter((t) => t > now - this.windowMs);
        if (this.playedAt.length >= this.max) return { play: false, blip };
        this.playedAt.push(now);
        return { play: true, blip: false };
    }

    /** Forget everything: the call ended. */
    clear(): void {
        for (const entry of this.pending.values())
            this.opts.clock.clearTimer(entry.timer);
        this.pending.clear();
        this.connectedAt.clear();
        this.playedAt = [];
    }

    private fire(userId: string): void {
        if (!this.pending.delete(userId)) return;
        this.opts.onBlip(userId);
    }

    /** Cancel and forget a waiting blip. False when there was none. */
    private drop(userId: string): boolean {
        const entry = this.pending.get(userId);
        if (!entry) return false;
        this.opts.clock.clearTimer(entry.timer);
        this.pending.delete(userId);
        return true;
    }
}

/** A sound heard in a call, kept so the listener can copy it. */
export interface HeardSound {
    mxcUrl: string;
    name: string;
    emoji?: string;
    /** Who played it. */
    userId: string;
    at: number;
}

/** How many heard sounds are remembered. */
export const MAX_HEARD_SOUNDS = 12;

/** `list` with `sound` at the front, an earlier entry of the same media
 *  dropped, cut to `max`. */
export function rememberHeardSound(
    list: readonly HeardSound[],
    sound: HeardSound,
    max = MAX_HEARD_SOUNDS,
): HeardSound[] {
    return [sound, ...list.filter((s) => s.mxcUrl !== sound.mxcUrl)].slice(
        0,
        max,
    );
}

/** A shortcode to store a copied sound under: the sender's, cleaned to the
 *  shortcode grammar, or "sound" when nothing usable is left. */
export function copiedSoundName(shortcode: string): string {
    return soundNameFromText(shortcode) || "sound";
}
