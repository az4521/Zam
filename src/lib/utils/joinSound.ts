// Custom join sounds: a user picks one of their own soundboard sounds, and
// everyone else in a call hears it when that user joins, in place of the
// built-in peer-join blip. The choice is kept in the user's own sound pack
// (account data, so every device of theirs uses it) and published on their
// call membership as application data, which every client in the call already
// reads: no extra request is needed to learn it. Pure, so unit-testable.

import {
    isMxcUrl,
    normalizeSoundEmoji,
    soundsFromContent,
    soundNameFromText,
    type Sound,
    type SoundPackContent,
} from "./soundboard";

/** Key in the user's own pack content naming the chosen sound's shortcode.
 *  A Zam extra beside `pack`/`sounds`, which withSound/withoutSound keep. */
export const JOIN_SOUND_CHOICE_KEY = "moe.crafty.join_sound";
/** Key in the call membership's application data: `{url, shortcode, emoji?}`. */
export const JOIN_SOUND_MEMBERSHIP_KEY = "moe.crafty.join_sound";
/** At most this many custom join sounds play from one roster change; more
 *  joiners at once get the plain blip. */
export const MAX_JOIN_SOUNDS_AT_ONCE = 3;

export interface JoinSound {
    mxcUrl: string;
    shortcode: string;
    emoji?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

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

/** The application data to put on our call membership for `sound`. Empty when
 *  there is none, which clears an earlier one on a membership update. */
export function joinSoundApplicationData(
    sound: Sound | null,
): Record<string, unknown> {
    if (!sound || !isMxcUrl(sound.mxcUrl)) return {};
    const emoji = normalizeSoundEmoji(sound.emoji);
    return {
        [JOIN_SOUND_MEMBERSHIP_KEY]: {
            url: sound.mxcUrl,
            shortcode: sound.name,
            ...(emoji ? { emoji } : {}),
        },
    };
}

/** A member's join sound from their membership's application data, or null
 *  when absent or malformed. Only mxc references are accepted: the sender
 *  picks what we fetch. */
export function parseJoinSound(applicationData: unknown): JoinSound | null {
    if (!isRecord(applicationData)) return null;
    const raw = applicationData[JOIN_SOUND_MEMBERSHIP_KEY];
    if (!isRecord(raw) || !isMxcUrl(raw.url)) return null;
    const shortcode =
        typeof raw.shortcode === "string" ? raw.shortcode.slice(0, 100) : "";
    const emoji = normalizeSoundEmoji(raw.emoji);
    return { mxcUrl: raw.url, shortcode, ...(emoji ? { emoji } : {}) };
}

export interface RosterEntry {
    /** "userId:deviceId". */
    id: string;
    userId: string;
    joinSound?: JoinSound | null;
}

export interface PeerJoinPlan {
    /** Custom sounds to play, one per joining user. */
    custom: { userId: string; mxcUrl: string }[];
    /** Whether the default blip plays too (a joiner without a usable custom
     *  sound, or too many joiners at once). */
    fallback: boolean;
}

/**
 * Which join sounds a roster change plays. `prev === null` is the initial
 * snapshot and stays silent, as in diffPeerSounds. A user who joins on two
 * devices at once counts once; our own devices never count. With
 * `allowCustom` off everyone gets the default blip.
 */
export function planPeerJoinSounds(
    prev: string[] | null,
    next: RosterEntry[],
    ownUserId: string,
    allowCustom: boolean,
    max = MAX_JOIN_SOUNDS_AT_ONCE,
): PeerJoinPlan {
    const plan: PeerJoinPlan = { custom: [], fallback: false };
    if (prev === null) return plan;
    const before = new Set(prev);
    const joiners = new Map<string, JoinSound | null>();
    for (const entry of next) {
        if (entry.userId === ownUserId || before.has(entry.id)) continue;
        // A user's first device with a sound wins.
        if (!joiners.get(entry.userId))
            joiners.set(entry.userId, entry.joinSound ?? null);
    }
    for (const [userId, sound] of joiners) {
        if (allowCustom && sound && plan.custom.length < max)
            plan.custom.push({ userId, mxcUrl: sound.mxcUrl });
        else plan.fallback = true;
    }
    return plan;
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
