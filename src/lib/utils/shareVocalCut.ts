/**
 * "Mall music" vocal cut for the sound of someone's screen share: a dip in
 * the band where speech lives, so a voice in the call stays clear over a
 * game, video or music being shared. Receive side only, for the listener;
 * never applied to anyone's microphone.
 *
 * Pure parameters and decisions; the Web Audio nodes live in
 * audio/callAudioGraph.
 */

/** One peaking EQ band (BiquadFilterNode type "peaking"). */
export interface VocalCutBand {
    /** Centre frequency, Hz. */
    frequency: number;
    /** Bandwidth as Q. */
    q: number;
    /** Gain at full depth, dB (negative: a cut). */
    gainDb: number;
}

/** Three overlapping cuts across roughly 300 Hz to 3.4 kHz (the telephone
 *  band, where speech intelligibility lives), deepest around 1 to 2.5 kHz
 *  where consonants and formants sit. Bass and treble pass untouched, so the
 *  share still sounds like itself, only "behind" the voices. */
export const VOCAL_CUT_BANDS: readonly VocalCutBand[] = [
    { frequency: 450, q: 1.1, gainDb: -8 },
    { frequency: 1100, q: 1.1, gainDb: -10 },
    { frequency: 2500, q: 1.1, gainDb: -10 },
];

/** How fast the cut comes in when someone starts talking, and goes away
 *  after they stop (setTargetAtTime time constants, seconds). Quick in so
 *  the first syllable is clear; slow out so it doesn't pump between words. */
export const VOCAL_CUT_ATTACK_S = 0.04;
export const VOCAL_CUT_RELEASE_S = 0.3;

/** Remote voice louder than this (RMS, dBFS) counts as someone talking. */
export const VOCAL_CUT_SPEECH_DB = -42;
/** Keep the cut this long after the last loud moment (gaps between words). */
export const VOCAL_CUT_HOLD_MS = 600;
/** How often the speech detector looks at the voices, ms. */
export const VOCAL_CUT_TICK_MS = 50;

export type VocalCutMode = "off" | "always" | "speaking";

/** The settings' two switches as one mode. */
export function vocalCutMode(
    enabled: boolean,
    onlyWhileTalking: boolean,
): VocalCutMode {
    if (!enabled) return "off";
    return onlyWhileTalking ? "speaking" : "always";
}

/** The depth (0 = no cut, 1 = full cut) the share audio should head for. */
export function vocalCutDepth(mode: VocalCutMode, speaking: boolean): number {
    if (mode === "always") return 1;
    if (mode === "speaking" && speaking) return 1;
    return 0;
}

/** A band's gain at a depth, dB. Depth 0 is exactly 0 dB, where a peaking
 *  biquad is an exact pass-through. */
export function bandGainDb(band: VocalCutBand, depth: number): number {
    const d = Math.min(1, Math.max(0, depth));
    return d === 0 ? 0 : band.gainDb * d;
}

/** Ramp time constant for moving from `current` to `target` depth. */
export function vocalCutTimeConstant(current: number, target: number): number {
    return target > current ? VOCAL_CUT_ATTACK_S : VOCAL_CUT_RELEASE_S;
}

/** Speech detector with hold: no allocation per step. */
export interface SpeechHold {
    /** ms timestamp of the last loud moment; -Infinity before any. */
    lastLoud: number;
}

export function createSpeechHold(): SpeechHold {
    return { lastLoud: -Infinity };
}

/** Feed the loudest voice level now (dBFS); returns whether someone counts
 *  as talking, holding through short gaps. */
export function speechHoldStep(
    state: SpeechHold,
    loudestDb: number,
    nowMs: number,
): boolean {
    if (loudestDb > VOCAL_CUT_SPEECH_DB) state.lastLoud = nowMs;
    return nowMs - state.lastLoud < VOCAL_CUT_HOLD_MS;
}

/** Magnitude response, dB, of one RBJ-cookbook peaking biquad (what
 *  BiquadFilterNode "peaking" implements) at `f` Hz, sample rate `fs`. */
export function peakingResponseDb(
    band: VocalCutBand,
    gainDb: number,
    f: number,
    fs = 48000,
): number {
    const a = Math.pow(10, gainDb / 40);
    const w0 = (2 * Math.PI * band.frequency) / fs;
    const alpha = Math.sin(w0) / (2 * band.q);
    const cos = Math.cos(w0);
    const b0 = 1 + alpha * a;
    const b1 = -2 * cos;
    const b2 = 1 - alpha * a;
    const a0 = 1 + alpha / a;
    const a1 = -2 * cos;
    const a2 = 1 - alpha / a;
    const w = (2 * Math.PI * f) / fs;
    const mag = (c0: number, c1: number, c2: number) => {
        const re = c0 + c1 * Math.cos(w) + c2 * Math.cos(2 * w);
        const im = -(c1 * Math.sin(w) + c2 * Math.sin(2 * w));
        return Math.hypot(re, im);
    };
    return 20 * Math.log10(mag(b0, b1, b2) / mag(a0, a1, a2));
}

/** The whole chain's response at `f` Hz and `depth`, dB. */
export function vocalCutResponseDb(
    f: number,
    depth: number,
    fs = 48000,
): number {
    let db = 0;
    for (const band of VOCAL_CUT_BANDS)
        db += peakingResponseDb(band, bandGainDb(band, depth), f, fs);
    return db;
}
