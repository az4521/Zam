// Pure volume helpers for soundboard uploads: the slider's percent <-> gain
// mapping, the clip check, when a file must be re-encoded, and the merge that
// points a pack's entries at re-encoded media. Kept free of the Matrix client
// and Web Audio so it is unit-testable.

import type { SoundInfo, SoundPackContent } from "./soundboard";

export const VOLUME_MIN_PERCENT = 10;
export const VOLUME_MAX_PERCENT = 400;
export const VOLUME_DEFAULT_PERCENT = 100;

/** Gains this close to 1 are unchanged, so the file is uploaded as it is. */
const UNITY_TOLERANCE = 0.01;
/** A pack sound this many dB (or more) off the target is re-encoded. */
const NORMALIZE_THRESHOLD_DB = 1;

/** Round to a whole percent and keep it in the slider's range. */
export function clampPercent(percent: number): number {
    if (!Number.isFinite(percent)) return VOLUME_DEFAULT_PERCENT;
    return Math.min(
        VOLUME_MAX_PERCENT,
        Math.max(VOLUME_MIN_PERCENT, Math.round(percent)),
    );
}

/** Linear gain for a slider percent (100% is 1). */
export function percentToGain(percent: number): number {
    return clampPercent(percent) / 100;
}

/** The slider percent nearest to a linear gain, kept in range. */
export function gainToPercent(gain: number): number {
    if (!Number.isFinite(gain) || gain <= 0) return VOLUME_MIN_PERCENT;
    return clampPercent(gain * 100);
}

/** Amplitude change in dB for a linear gain. */
export function gainDb(gain: number): number {
    return gain > 0 ? 20 * Math.log10(gain) : -Infinity;
}

/** Whether a gain leaves the clip as it is (within UNITY_TOLERANCE of 1). */
export function isUnityGain(gain: number): boolean {
    return Math.abs(gain - 1) < UNITY_TOLERANCE;
}

/** Whether a clip with this peak (dBFS) would exceed full scale at `gain`. */
export function clipsAt(peakDb: number, gain: number): boolean {
    return Number.isFinite(peakDb) && peakDb + gainDb(gain) > 0;
}

/** Whether an upload must be re-encoded: the gain changes the sound, or the
 *  original file is too big to upload as it is. */
export function needsReencode(
    gain: number,
    size: number,
    maxBytes: number,
): boolean {
    return !isUnityGain(gain) || size > maxBytes;
}

/** Whether normalizing a sound at this gain is worth re-encoding: it is at
 *  least 1 dB off the target. */
export function isWorthNormalizing(gain: number): boolean {
    return Math.abs(gainDb(gain)) >= NORMALIZE_THRESHOLD_DB;
}

/** The new media for one entry of a pack. `fromMxc` is the URL the entry had
 *  when the copy was made; the entry is only changed while it still has it. */
export interface SoundFileReplacement {
    fromMxc: string;
    mxcUrl: string;
    info: SoundInfo;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Point entries of a pack at new media, changing only their `url` and
 *  `info`. An entry that is gone, or whose url is no longer `fromMxc` (it was
 *  replaced meanwhile), is left alone. Returns the names changed; `content`
 *  itself is returned untouched when none were. */
export function replaceSoundEntries(
    content: SoundPackContent,
    replacements: ReadonlyMap<string, SoundFileReplacement>,
): { content: SoundPackContent; applied: string[] } {
    const sounds: Record<string, unknown> = { ...(content.sounds ?? {}) };
    const applied: string[] = [];
    for (const [name, replacement] of replacements) {
        const entry = sounds[name];
        if (!isRecord(entry) || entry.url !== replacement.fromMxc) continue;
        sounds[name] = {
            ...entry,
            url: replacement.mxcUrl,
            info: replacement.info,
        };
        applied.push(name);
    }
    if (applied.length === 0) return { content, applied };
    return {
        content: { ...content, sounds: sounds as SoundPackContent["sounds"] },
        applied,
    };
}
